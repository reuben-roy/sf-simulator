// Render the same licensed, posed meshes used on the street for the roster.
// No downloaded portraits, network server, or runtime WebGL is needed by the menu.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile, mkdir } from 'node:fs/promises'
import sharp from 'sharp'
import { join } from 'node:path'

const out=process.argv[2]||'assets'
const all=process.argv.includes('--extras')
await mkdir(out,{recursive:true})
const bundle=await build({stdin:{contents:`
import { makeFigure } from './src/figures'
import * as T from 'three'
const render=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
render.setSize(576,576)
render.shadowMap.enabled=true
render.shadowMap.type=T.PCFShadowMap
const s=new T.Scene(),c=new T.PerspectiveCamera(20.3,1,.1,3)
const sun=new T.DirectionalLight(0xffe6cb,2.13)
sun.position.set(-1.46,2.43,1.37)
sun.target.position.set(0,1.52,0)
sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-.41,right:.41,bottom:-.41,top:.41,near:.1,far:4.8})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(1024,1024)
sun.shadow.bias=-.00009
sun.shadow.normalBias=.0012
const kicker=new T.DirectionalLight(0xb3d4ff,3.95)
kicker.position.set(.878,.63,-1.6)
const ambient=new T.HemisphereLight(0xdfebff,0xfde0c8,1.59)
s.add(sun,kicker,sun.target,ambient)
window.shot=async id=>{
  const fig=makeFigure(id)
  await fig.ready
  s.add(fig.root)
  const mesh=fig.root.children[0]
  fig.step(0,false)
  fig.root.updateMatrixWorld(true)
  const head=new T.Vector3().setFromMatrixPosition(fig.joint(5)).multiplyScalar(mesh.scale.x)
  const sign=id%2===0?1:-1
  c.position.copy(head).add(new T.Vector3(.21*sign,.099,1.39))
  c.lookAt(head.x,head.y+.018,head.z)
  render.render(s,c)
  const result=render.domElement.toDataURL('image/png')
  fig.dispose()
  return result
}
`,resolveDir:process.cwd()},bundle:true,write:false,minify:true,platform:'browser'})
const source=bundle.outputFiles[0].text
const b=await chromium.launch({channel:process.env.PW_CHANNEL||'chromium'})
try{
const p=await b.newPage()
await p.route('http://portraits.test/**',async route=>{
  const name=new URL(route.request().url()).pathname.slice(1)
  if(!name)return route.fulfill({contentType:'text/html',body:'<html><body><script src="/index.js"></script></body></html>'})
  if(name==='index.js')return route.fulfill({contentType:'text/javascript',body:source})
  if(!/^[a-z0-9]+\.bin$/.test(name))return route.abort()
  await route.fulfill({body:await readFile(join('art',name))})
})
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300))})
await p.goto('http://portraits.test/')
const n=224
const tints=['#7b8a97','#977256','#657c77','#676b7d','#a98973','#756859','#826367']
for(const [index,letter] of ['a','b','c',...(all?['d']:[])].entries()){
 const layers=[]
 for(let i=0;i<15;i++){
  let id=index*15+i+1
  if(id>42)id=all&&id<=54?-(id-42):1
  const data=await p.evaluate(id=>window.shot(id),id)
  const profile=Buffer.from(data.split(',')[1],'base64')
  const studio=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="224" height="224"><defs><radialGradient id="g" cx="0.37" cy="0.42" r="0.75"><stop stop-color="'+tints[(i+index)%tints.length]+'"/><stop offset="1" stop-color="#121d25"/></radialGradient></defs><rect width="224" height="224" fill="url(#g)"/></svg>')
  const pixels=await sharp(profile).resize(n,n).png().toBuffer()
  const input=await sharp(studio).composite([{input:pixels}]).png().toBuffer()
  layers.push({left:i%5*n,top:Math.floor(i/5)*n,input})
 }
 await sharp({create:{width:n*5,height:n*3,channels:3,background:'#313b42'}}).composite(layers).png().toFile(join(out,'portraits-'+letter+'.png'))
}
}finally{await b.close()}
