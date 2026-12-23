// Build optimized browser actors from the Blender intermediate and source maps.
import sharp from 'sharp'
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js'
import { copyFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [, , images, geometry, out = 'art'] = process.argv
await mkdir(out, { recursive: true })
const reader = new TGALoader()
const names = {}
for (const file of (await readdir(geometry)).filter((f) => f.endsWith('.json'))) {
  const tag = file.slice(0,-5)
  const model = JSON.parse(await readFile(join(geometry,file),'utf8'))
  const layers = []
  for (const [slot, [left,top,size]] of Object.entries(model.sections)) {
    const name = slot.endsWith('_glasses') ? slot+'_opacity' : slot
    const raw = await readFile(join(images,name+'_color.tga'))
    const {data,width,height} = reader.parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
    const input = await sharp(data,{raw:{width,height,channels:4}}).resize(size,size,{fit:'fill'}).toBuffer({ resolveWithObject: true })
    layers.push({left,top,input:input.data,raw:{width:size,height:size,channels:4}})
  }
  const map = await sharp({create:{width:1280,height:1024,channels:4,background:'#00000000'}}).composite(layers).webp({quality:84,alphaQuality:91,effort:5}).toBuffer()
  const mesh = await readFile(join(geometry,tag+'.mesh'))
  const prefix = Buffer.alloc(4)
  prefix.writeUInt32LE(mesh.length)
  await writeFile(join(out,tag+'.bin'),Buffer.concat([prefix,mesh,map]))
  names[tag]=model.source
  console.log(tag,model.source,mesh.length,map.length)
}
await copyFile(join(geometry,'motion.bin'),join(out,'motion.bin'))
await writeFile('assets/actors.json', JSON.stringify(names,null,2)+'\n')
