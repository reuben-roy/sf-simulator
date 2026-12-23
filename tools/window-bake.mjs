// Run after npm run build. Pass the IDs of any rooms whose contents changed.
import { build } from 'esbuild'
import sharp from 'sharp'
import { mkdir,writeFile,readFile,rm } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const catalog=process.argv[2]==='catalog'
const dir='.test-output/windows'
await mkdir(dir,{recursive:true})
const [html,script]=await Promise.all([
  readFile('dist/index.html','utf8'),
  build({entryPoints:[catalog?'tools/retail-scenes.ts':'tools/window-camera.ts'],bundle:true,write:false,platform:'browser',target:'es2022',minify:true})
])
const body=html.slice(0,html.lastIndexOf('<script>'))+'<script>'+script.outputFiles[0].text+'</script></body></html>'
const path=resolve(dir,'render-'+process.pid+'.html')
await writeFile(path,body)
const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1536,height:896},offline:true})
  page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,702))})
  page.on('pageerror',e=>console.error(e.message.slice(0,185)))
  await page.goto(pathToFileURL(path).href)
  if(catalog){
    const letters=Buffer.from(await page.evaluate(()=>window.shopLettering()),'base64')
    const signs=await sharp(letters).webp({quality:86,effort:5,smartSubsample:true}).toBuffer()
    await writeFile('art/signs.webp',signs)
    await sharp(letters).resize(1536).webp({quality:76,effort:5}).toFile('art/signs-small.webp')
    console.log(Math.round(signs.length/1024)+' KiB lettering')
    const number=process.argv[3]==='signs'?0:await page.evaluate(()=>window.displayCount)
    if(number){
    const W=1024,H=640,images=[]
    for(let i=0;i<number;i++){
      const shot=Buffer.from(await page.evaluate(i=>window.render(i),i),'base64')
      const input=await sharp(shot).resize(W,H).png().toBuffer()
      images.push({input,left:W*(i%3),top:H*Math.floor(i/3)})
      console.log('Rendered',i+1,'of',number)
    }
    const pageImage=sharp({create:{width:W*3,height:H*Math.ceil(number/3),channels:3,background:'#230e08'}}).composite(images)
    const packed=await pageImage.webp({quality:87,effort:5,smartSubsample:true}).toBuffer()
    await sharp(packed).resize(1500).toFile(dir+'/sheet.jpg')
    if(number===12)await writeFile('art/displays.webp',packed)
    console.log(Math.round(packed.length/1024)+' KiB')
    }
    await sharp('art/displays.webp').resize(1152).webp({quality:74,effort:5}).toFile('art/displays-small.webp')
  }else for(const id of process.argv.slice(2).length?process.argv.slice(2):['cafe']){
    const {spec,raw,shots,W,H}=await page.evaluate(id=>window.reveal(id),id)
    const compressed=gzipSync(Buffer.concat([Buffer.from(Float32Array.from(spec).buffer),Buffer.from(raw,'base64')]),{level:9})
    const inputs=shots.map((s,i)=>({input:Buffer.from(s,'base64'),left:0,top:i*H}))
    const data=await sharp({create:{width:W,height:H*shots.length,channels:3,background:'#261c18'}})
      .composite(inputs).webp({quality:84,effort:6,smartSubsample:true}).toBuffer()
    await writeFile('art/through-'+id+'.webp',data)
    await writeFile('art/through-'+id+'.bin',compressed)
    console.log(id,W,H,shots.length,Math.round(compressed.length/1024)+' KiB depth',Math.round(data.length/1024)+' KiB colour')
  }
}finally{await browser.close();await rm(path,{force:true})}
