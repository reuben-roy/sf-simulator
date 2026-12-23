import sharp from 'sharp'
import {join} from 'node:path'
const [,,src,out='art']=process.argv
const size=768
const layers=[]
for(const [i,name] of ['sapling','maple','spray','jacaranda','canopy','crown'].entries()){
  const raw=await sharp(join(src,name+'.png')).resize(size,size).ensureAlpha().raw().toBuffer()
  // Convert fractional coverage to cutouts. Dilate colour along transparent
  // edges so the trees retain colour in minified mip levels.
  for(let p=3;p<raw.length;p+=4)raw[p]=Math.min(255,Math.round(raw[p]*1.32))
  for(let round=0;round<3;round++){
    const copy=Buffer.from(raw)
    for(let p=4*size+4;p<raw.length-4*size-4;p+=4){
      if(copy[p+3]>(round?0:18))continue
      let n=0,r=0,g=0,b=0
      for (const t of [p-4,p+4,p+4*size,p-4*size]){
        if(copy[t+3]||copy[t+1]){r+=copy[t];g+=copy[t+1];b+=copy[t+2];n++}
      }
      if(n>0){raw[p]=r/n;raw[p+1]=g/n;raw[p+2]=b/n}
    }
  }
  layers.push({left:(i%3)*size,top:Math.floor(i/3)*size,input:raw,raw:{width:size,height:size,channels:4}})
}
await sharp({create:{width:size*3,height:size*2,channels:4,background:'#00000000'}}).composite(layers).webp({quality:83,alphaQuality:79,effort:6}).toFile(join(out,'canopy.webp'))
