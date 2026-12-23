import {readFile,writeFile,readdir} from 'node:fs/promises'
import sharp from 'sharp'
import {join} from 'node:path'
const [sources, props, target='art']=process.argv.slice(2)
const ledger={}
const only=new Set(process.argv.slice(5))
async function encode(source,rough,side){
 const n=await sharp(source).removeAlpha().resize(side,side,{fit:'fill'}).toColourspace('srgb').raw().toBuffer()
 const r=rough?await sharp(rough).removeAlpha().resize(side,side,{fit:'fill'}).toColourspace('srgb').raw().toBuffer():null
 let metal=0
 for(let i=0;i<n.length;i+=3){
   n[i+2]=r?r[i+1]:178
   if(r)metal+=r[i+2]
 }
 return [await sharp(n,{raw:{width:side,height:side,channels:3}}).webp({quality:80,effort:5}).toBuffer(),Math.round(metal/(side**2*255)*1000)/1000]
}
for (const file of (await readdir(props)).filter(f=>f.endsWith('.json')).sort()){
 const tag=file.slice(0,-5)
 if(only.size&&!only.has(tag))continue
 const {name,width,size,parts}=JSON.parse(await readFile(join(props,file),'utf8'))
 ledger[tag]=name
 const loc=x=>join(sources,'rooms',name,x)
 const payload=[await readFile(join(props,tag+'.mesh'))]
 const layers=new Map(),groups=[]
 for(const spec of parts){
   let {base,normal,arm,alpha,metal,n,l,rough,tint}=spec
   if(base&&!layers.has(base)){
     const index=payload.length
     const pixels=await sharp(loc(base)).resize(width,width,{fit:'fill'}).webp({quality:86,effort:5,alphaQuality:89}).toBuffer()
     const [bump,mean]=normal?await encode(loc(normal),arm?loc(arm):null,Math.min(448,Math.round(width*.75))):[Buffer.alloc(0),0]
     payload.push(pixels,bump)
     layers.set(base,[index,mean])
   }
   const [map,mean]=layers.get(base)||[0,0]
   groups.push({n,l,map,alpha,metal:Math.min(.66,mean*metal),tint,rough})
 }
 const summary=Buffer.from(JSON.stringify({size,groups,bytes:payload.map(s=>s.length)}))
 const prefix=Buffer.alloc(4)
 prefix.writeUInt32LE(summary.length)
 const out=Buffer.concat([prefix,summary,...payload])
 await writeFile(join(target,'room-'+tag+'.bin'),out)
 console.log(tag,Math.round(out.length/1000))
}
if(only.size)process.exit(0)
const surfaces={
 floor:'wood_floor',luxury:'herringbone_parquet',shabby:'old_wooden_floor_03',splash:'long_white_tiles',oak:'kitchen_wood',ash:'white_oak_veneer',tile:'terrazzo_tiles',cloth:'velour_velvet',rug:'fabric_pattern_07',stone:'marble_01',twill:'denim_fabric_06',bath:'square_tiled_wall'
}
for(const [tag,name] of Object.entries(surfaces)){
 const stem=join(sources,'surfaces',name+'_')
 const width=['floor','luxury','shabby','rug','splash'].includes(tag)?1024:768
 const base=await sharp(stem+(tag==='rug'?'col_1.jpg':'Diffuse.jpg')).resize(width,width,{fit:'fill'}).webp({quality:86}).toBuffer()
 const [normal]=await encode(stem+'nor_gl.jpg',stem+'Rough.jpg',Math.min(width,768))
 await writeFile(join(target,'flat-'+tag+'.webp'),base)
 await writeFile(join(target,'flat-'+tag+'-surface.webp'),normal)
}
await writeFile('assets/furnishings.json',JSON.stringify({ledger,surfaces},null,2)+'\n')
