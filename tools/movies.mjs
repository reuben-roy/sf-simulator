// Render a short, original 8 mm reel in the actual city model. The player can
// stop on any frame and send exactly that exposure to another resident.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile,mkdir,writeFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'
import sharp from 'sharp'
const {width=1248,height=936,seed=310888025,out='art',name='geary-film',shots}=JSON.parse(process.argv[2]||'{}')
await mkdir(out,{recursive:true})
const data=gzipSync(await readFile('src/buildings.json'))
const entry=await build({stdin:{contents:`
import {negative} from './tools/geary-scene'
const canvas=document.querySelector('canvas')
let draw
window.ready=async seed=>{draw=await negative(canvas,seed)}
window.capture=([n,settings])=>{draw(n,settings);return canvas.toDataURL('image/jpeg',.97)}`,resolveDir:process.cwd()},bundle:true,write:false,platform:'browser'})
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
try{
  const page=await browser.newPage({viewport:{width,height}})
  await page.route('http://movie.test/**',async route=>{
    const file=new URL(route.request().url()).pathname.slice(1)
    if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><html><body style="margin:0"><script type="application/octet-stream" id="footprints" data-src="city.bin"></script><canvas style="width:100vw;height:100vh;display:block"></canvas><script src="/index.js"></script></body></html>'})
    if(file==='index.js')return route.fulfill({contentType:'text/javascript',body:entry.outputFiles[0].text})
    if(file==='city.bin')return route.fulfill({body:data})
    if(!/^[a-z0-9-]+\.(bin|webp)$/.test(file))return route.abort()
    await route.fulfill({body:await readFile(join('art',file))})
  })
  page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(0,760))})
  page.on('pageerror',e=>console.log(e.stack?.slice(0,470)))
  await page.goto('http://movie.test/')
  await page.evaluate(x=>window.ready(x),seed)
  const frames=[]
  const scenes=shots||Array.from({length:88},(_,n)=>({n:n-8}))
  for(const [i,params] of scenes.entries()){
    const raw=await page.evaluate(a=>window.capture(a),[params.n,params])
    const image=Buffer.from(raw.split(',')[1],'base64')
    if(shots)await writeFile(join(out,name+'-'+i+'.jpg'),params.print?await expose(image,params.n+8):image)
    else frames.push(await expose(image,i))
  }
  if(!shots){
    const head=Buffer.alloc(4*(frames.length+1))
    head.writeUInt32LE(frames.length)
    frames.forEach((f,i)=>head.writeUInt32LE(f.length,(i+1)*4))
    await writeFile(join(out,name+'.bin'),Buffer.concat([head,...frames]))
    console.log('Frames',frames.length,'bytes',frames.reduce((s,f)=>s+f.length,0))
  }
}finally{await browser.close()}

async function expose(im,n){
  const w=576,h=432
  const raw=await sharp(im).resize(w,h,{kernel:'lanczos3'}).removeAlpha().raw().toBuffer()
  let state=621829+n*17333
  function rand(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  const level=.968+rand()*.062+(n===8?.11:0)
  const scratch=Math.floor(rand()*w),wear=rand()<.146
  for(let j=0;j<h;j++){
    const b=1.626*(j/h-.5)
    for(let i=0;i<w;i++){
      const a=1.683*(i/w-.5)
      const amt=(a*a+b*b)
      const idx=3*(w*j+i)
      const r=raw[idx],g=raw[idx+1],blue=raw[idx+2]
      const lum=.274*r+.63*g+.096*blue
      const vignette=level*(1-.171*amt**1.35)
      const dust=wear&&scratch===i?rand()*51-29:0
      const grain=(rand()+rand()+rand()-1.5)*11.056+dust
      const burn=(n>5&&n<11?Math.max(0,1-(n-8)**2*.158):n>85?.248:0)*Math.max(0,1-i/w*1.83)**3
      const tone=(v,bias,c)=>Math.round(Math.min(255,Math.max(0,((v*.94+.06*lum-109)*1.151+104)*vignette+bias+grain+rand()*3+c*burn)))
      raw[idx]=tone(r,12,167);raw[idx+1]=tone(g,-2,77);raw[idx+2]=tone(blue,2-lum*.114,32)
    }
  }
  return sharp(raw,{raw:{width:w,height:h,channels:3}}).webp({quality:74,effort:5}).toBuffer()
}
