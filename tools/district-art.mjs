import sharp from 'sharp'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { FloatType } from 'three'
import { readFile, mkdir } from 'node:fs/promises'
import { join } from 'node:path'

const [,,src,out='art']=process.argv
await mkdir(out,{recursive:true})
async function sky(name,tag,target,width=2048) {
  const raw=await readFile(join(src,name+'.hdr'))
  const image=new HDRLoader().setDataType(FloatType).parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
  const {data,height}=image
  const n=image.width*height
  let lum=0,hi=0,sun=0
  for(let i=0;i<n/2;i++){
    let l=.22*data[4*i]+.69*data[4*i+1]+.09*data[4*i+2]
    lum+=Math.log(l+.00001)
    if(l>hi){hi=l;sun=i}
  }
  const exposure=target/Math.exp(lum*2/n)
  const buffer=Buffer.alloc(n*3)
  for(let i=0;i<n;i++)for(let c=0;c<3;c++){
    let v=data[4*i+c]*exposure
    v=Math.max(0,(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14))
    buffer[i*3+c]=Math.round(Math.min(1,v**.4545)*255)
  }
  console.log(tag,'sun',((sun%image.width)/image.width).toFixed(3),(Math.floor(sun/image.width)/height).toFixed(3))
  await sharp(buffer,{raw:{width:image.width,height,channels:3}}).resize(width).webp({quality:89,effort:6}).toFile(join(out,tag+'.webp'))
}
for(const [id,file,value,size] of [
 ['kloofendal_48d_partly_cloudy_puresky','clouds',.315,2048],
 ['qwantani_morning_puresky','dawn',.34,2048],
 ['qwantani_dusk_1_puresky','dusk',.26,1536],
 ['kloofendal_overcast_puresky','overcast',.36,1536],
 ['urban_street_04','reflections',.49,1536],
 ['modern_evening_street','lights',.48,1024],
])await sky(id,file,value,size)

for(const [id,file,size,quality] of [
  ['asphalt_02_Diffuse','cracks',1024,82],
  ['asphalt_04_Diffuse','tar',1024,82],
  ['asphalt_02_nor_gl','tar-normal',768,82],
  ['concrete_floor_worn_001_Diffuse','cement',768,85],
  ['white_plaster_02_Diffuse','plaster',768,85],
  ['red_bricks_04_Diffuse','brick',1024,89],
  ['leafy_grass_Diffuse','meadow',768,81],
  ['forest_leaves_02_Diffuse','earth',768,81],
  ['bark_platanus_Diffuse','bark',512,87],
  ['bark_bluegum_Diffuse','wood',512,87]
]){
 const input=sharp(join(src,id+'.jpg'))
 const avgs=(await input.stats()).channels.map(v=>Math.round(v.mean))
 await input.resize(size).webp({quality,effort:5}).toFile(join(out,file+'.webp'))
 console.log(file,avgs)
}
