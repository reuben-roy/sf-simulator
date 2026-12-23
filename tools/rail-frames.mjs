// Render the menu still and check angles on the same rails used in the game.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
const {width=2880,height=1728,dir=-1,out='assets',name='overlook',shots}=JSON.parse(process.argv[2]||'{}')
const frames=shots||[{x:927,title:0}]
await mkdir(out,{recursive:true})
const result=await build({stdin:{contents:`
import { railway } from './src/cable-scene'
import { departure } from './src/viewfinder'
const canvas=document.getElementById('rail')
const abort=new AbortController()
let line
window.enter=async ([x,d])=>{line=await railway(canvas,x,d,abort.signal,1)}
window.shot=([settings,i])=>{
 const {x,t=51+i*.23,clock=471,weather=0}=settings
 if(settings.title!==undefined){
   const a=departure(settings.title,canvas.clientWidth/canvas.clientHeight)
   line.draw(a.x,a.time,a.settings,0,a.clock)
 }else line.draw(x,t,{view:'street',pan:0,tilt:0,zoom:48,...settings},weather,clock)
 return canvas.toDataURL('image/png')
}`,resolveDir:process.cwd()},bundle:true,write:false,minify:true,platform:'browser'})
const data=gzipSync(await readFile('src/buildings.json'))
const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
try{
 const p=await b.newPage({viewport:{width,height}})
 await p.route('http://rails.test/**',async route=>{
   const file=new URL(route.request().url()).pathname.slice(1)
   if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"><script type="application/octet-stream" id="footprints" data-src="city.bin"></script><canvas id="rail" style="width:100vw;height:100vh;display:block"></canvas><script src="/index.js"></script></body></html>'})
   if(file==='index.js')return route.fulfill({contentType:'text/javascript',body:result.outputFiles[0].text})
   if(file==='city.bin')return route.fulfill({body:data})
   if(!/^[a-z0-9-]+\.(bin|webp)$/.test(file))return route.abort()
   await route.fulfill({body:await readFile(join('art',file))})
 })
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,500))})
 p.on('pageerror',e=>console.log(e.message.slice(0,300)))
 await p.goto('http://rails.test/')
 await p.evaluate(args=>window.enter(args),[frames[0].x,dir])
 for(const [i,shot] of frames.entries()){
  const data=await p.evaluate(args=>window.shot(args),[shot,i])
  const file=join(out,name+(frames.length>1?'-'+i:'')+'.png')
  await writeFile(file,Buffer.from(data.split(',')[1],'base64'))
  console.log(file)
 }
}finally{await b.close()}
