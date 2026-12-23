import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import sharp from 'sharp'

const [,,src,out='art']=process.argv
await mkdir(out,{recursive:true})
const byte=n=>Math.max(0,Math.min(255,Math.round(n)))
async function beach(size=768){
  const [base,normal,ao]=await Promise.all(['Diffuse','nor_gl','AO'].map(name=>
    sharp(join(src,'dense_sand_'+name+'.jpg')).resize(size).toColourspace('srgb').raw().toBuffer()))
  const map=Buffer.alloc(size*size*3)
  for(let i=0;i<map.length;i+=3){
    map[i]=byte(128+(normal[i]-127)*2.83)
    map[i+1]=byte(128+(normal[i+1]-126)*2.83)
    map[i+2]=byte(128+(base[i]-147)*3.95+(ao[i]-238)*1.22)
  }
  await sharp(map,{raw:{width:size,height:size,channels:3}}).webp({quality:80,effort:6,smartSubsample:true}).toFile(join(out,'beach.webp'))
}

// Bake the wind waves in an integer Fourier basis so that both the slope
// and the height match at tile edges. Long swells move in the vertex shader.
async function sea(size=384){
  let state=89043614
  const rand=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296)
  const map=new Float32Array(size*size*3)
  const k=2*Math.PI/size
  for(let j=0;j<192;j++){
    const wavelength=2.2*Math.pow(43,rand()),angle=(rand()+rand()+rand()-1.5)*1.56
    const a=Math.max(1,Math.round(wavelength*Math.cos(angle))),b=Math.round(wavelength*Math.sin(angle))
    const scale=(.37+.63*rand())/Math.pow(wavelength,.144)
    const phase=rand()*Math.PI*2
    const sx=scale*a/wavelength,sy=scale*b/wavelength
    for(let y=0;y<size;y++)for(let x=0,i=y*size*3;x<size;x++,i+=3){
      const f=k*(x*a+y*b)+phase
      const g=Math.cos(f)
      map[i]+=g*sx;map[i+1]+=g*sy;map[i+2]+=Math.sin(f)*scale/Math.pow(wavelength,.35)
    }
  }
  const bytes=Buffer.alloc(map.length)
  for(let i=0;i<3;i++){
    let variance=0
    for(let j=i;j<map.length;j+=3)variance+=map[j]*map[j]
    const mul=43/Math.sqrt(variance/(size*size))
    for(let j=i;j<map.length;j+=3)bytes[j]=byte(128+map[j]*mul)
  }
  await sharp(bytes,{raw:{width:size,height:size,channels:3}}).webp({quality:91,smartSubsample:true,effort:6}).toFile(join(out,'ripples.webp'))
}
await Promise.all([beach(),sea()])
