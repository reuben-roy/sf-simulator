// Rebuild the adaptations listed in assets/VEHICLES.md, using two files
// downloaded from public/cars at the pinned upstream revision.
import {createHash} from 'node:crypto'
import {readFile,writeFile} from 'node:fs/promises'
import {gunzipSync,gzipSync} from 'node:zlib'
import {MeshoptSimplifier as simplifier} from 'meshoptimizer'
import sharp from 'sharp'
import assert from 'node:assert/strict'

const revision='7c9682525e0cf140d1d4955fc070ad3854512b82'
async function source(name,hash,local){
  let b
  if(local)b=await readFile(local)
  else{
    const r=await fetch('https://raw.githubusercontent.com/asadbekdev/ride-around-sf/'+revision+'/public/cars/'+name)
    if(!r.ok)throw Error('Could not fetch '+name+' '+r.status)
    b=Buffer.from(await r.arrayBuffer())
  }
  const sha=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')
  assert.equal(sha,hash,name)
  return b
}
const data=gunzipSync(await source('cars.bin','e45fe5c1ebe9eeb37515e8167d8e523a7392e32b',process.argv[2]))
const texture=await source('atlas.webp','95e6921c83a154dc52ba1c95786c1b385d611996',process.argv[3])
const base=data.readUint32LE(0)+4
const header=JSON.parse(data.subarray(4,base).toString())
const array=which=>{
 const [type,offset,n]=header.arrays[which]
 const Type={int16:Int16Array,int8:Int8Array,uint8:Uint8Array,uint16:Uint16Array}[type]
 return new Type(data.buffer,data.byteOffset+base+offset,n)
}
const coords=array('pos'),uv=array('uv'),normal=array('nrm'),facets=array('mat'),ix=array('idx')

const models='hatch hybrid electric cuv suv wagon pickup minivan van truck taxi sedan fit'.split(' ')
const vehicles={}
const planes=[]
await simplifier.ready
function add(a){
  planes.push(Buffer.from(a.buffer,a.byteOffset,a.byteLength))
  const pad=(4-a.byteLength%4)%4
  if(pad)planes.push(Buffer.alloc(pad))
}

for(const name of models){
  const car=header.meta.cars.find(c=>c.id===name)
  const [base,n,begin,count,windows]=car.lods[0]
  const [length,width,height]=car.size
  const hubs=car.hubs.map(c=>c.slice(0,4))
  assert.equal(hubs.length,4)
  const [a,,b]=hubs
  vehicles[name]={length,width,height,front:a[2],rear:b[2],track:(a[0]+b[0])*.5,radius:a[3]}
  const p=new Float32Array(n*3),attrs=new Float32Array(n*7)
  const coordinate=coords.slice(base*3,(base+n)*3)
  const norm=normal.slice(base*4,(base+n)*4)
  const st=uv.slice(base*2,(base+n)*2)
  const meta=facets.slice(base*4,(base+n)*4)
  // Each axle has its own steering and suspension centre.
  const pivot=new Int16Array(4*4)
  hubs.forEach((hub,i)=>hub.forEach((x,j)=>pivot[i*4+j]=Math.round(x*4000)))
  const lock=new Uint8Array(n)
  for(let i=0;i<n;i++){
    const part=meta[i*4]&15,hub=meta[i*4]>>4
    assert.ok(hub<=4)
    if(part===7){
      // Remap onto our own registration artwork. Winding changes end to end.
      st[i*2]=coordinate[i*3]*coordinate[i*3+2]>0?65535:0
      st[i*2+1]=uv[(base+i)*2+1]===28672?0:65535
      lock[i]=1
    }
    for(let k=0;k<3;k++){
      p[i*3+k]=coordinate[i*3+k]/4000
      attrs[i*7+k]=norm[i*4+k]/127
    }
    attrs[i*7+3]=st[i*2]/65535
    attrs[i*7+4]=st[i*2+1]/65535
    attrs[i*7+5]=part
    attrs[i*7+6]=hub
  }
  // Keep thin glass and lamps intact at street distance. Simplify the rest
  // using the surface normals, texture seams and wheel boundaries.
  const hard=ix.slice(begin,begin+count),transparent=ix.slice(begin+count,begin+count+windows)
  const near=new Uint16Array([...hard,...transparent])
  const [reduced]=simplifier.simplifyWithAttributes(Uint32Array.from(hard),p,3,attrs,7,[.045,.045,.045,.37,.37,.023,.25],lock,Math.min(6450,Math.floor(count*.43/3)*3),.016,['Prune','Permissive'])
  const far=new Uint16Array([...reduced,...transparent])
  assert.ok(Math.max(...near)<n)
  const head=new Uint32Array([n,count,windows,far.length])
  add(head);add(pivot);add(coordinate);add(norm);add(st);add(meta);add(near);add(far)
  console.log(name,n,near.length/3,far.length/3)
}
const packed=gzipSync(Buffer.concat(planes),{level:9})
await writeFile('art/motorpool.bin',packed)
await writeFile('src/motorpool.json',JSON.stringify(vehicles,null,2)+'\n')

// Only stock car surfaces are included. Clear the unrelated bus livery,
// sign alphabet and unused cells before making the game's texture.
const {data:pixels,info}=await sharp(texture).ensureAlpha().raw().toBuffer({resolveWithObject:true})
assert.equal(info.width,4096)
assert.equal(info.height,2048)
function clear(x,y,w,h){
  for(let v=y;v<y+h;v++)pixels.fill(64,(4096*v+x)*4,(4096*v+x+w)*4)
}
clear(768,768,768,768)
clear(3840,0,256,1536)
clear(3584,1280,256,256)
await sharp(pixels,{raw:{width:4096,height:2048,channels:4}}).webp({quality:93,alphaQuality:97,effort:5}).toFile('art/motorpool.webp')
console.log(packed.length+' bytes of vehicle data')
