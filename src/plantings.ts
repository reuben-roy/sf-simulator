import * as T from 'three'
import {nearStall} from './food-fronts'
import {fuelAt} from './fuel'
import {islandCanopy} from './island'
import {bytes,inflate} from './pack'
import { type Batch } from './geometry'
import { along, distance, ground, nearAsphalt, nearest, onLand, park, streetsAt, seeded, type XY } from './terrain'
import { type Collider, collides } from './buildings'
import { palm,tree } from './trees'
import { inPlaza } from './concourse'
import { type Outdoors } from './outdoors'

const records=new Map<number,number[]>()
const key=(x:number,z:number)=>Math.floor(x/128)+256*Math.floor(z/128)
let local:Promise<void>|undefined, complete:Promise<void>|undefined
export function baySurvey(x:number,z:number){
  return x>=512 && z< -1536
}
async function readPlots(file:string){
  const data=await inflate(await bytes(file))
  if(data.byteLength%5)throw Error('Incomplete tree survey')
  if(file==='plots.bin')records.clear()
  const view=new DataView(data)
  for(let i=0;i<data.byteLength;i+=5){
    const x=view.getInt16(i,true)*.5,z=view.getInt16(i+2,true)*.5
    const k=key(x,z)
    if(!records.has(k))records.set(k,[])
    records.get(k)!.push(x,z,view.getUint8(i+4))
  }
}
export function treeSurvey(bay=false):Promise<void>{
  if(complete)return complete
  if(bay && !document.getElementById('data-plots.bin')){
    return local??=readPlots('plots-bay.bin').catch(()=>{
      local=undefined
      return readPlots('plots.bin').then(()=>{complete=Promise.resolve()})
    })
  }
  const ready=local
  const rest=()=>readPlots('plots-rest.bin').catch(()=>readPlots('plots.bin'))
  return complete=(ready?ready.then(()=>local?rest():undefined):readPlots('plots.bin'))
    .catch(e=>{complete=undefined;throw e})
}

const canopyHeight=(code:number)=>Math.min(15,3.05+Math.sqrt(code&31)*1.465+(code>>5===5?2:0))
const nearTrees=(x:number,z:number,range:number,visit:(x:number,z:number,code:number,d:number)=>void)=>{
  for(let i=x-range;i<x+range+128;i+=128){
    for(let j=z-range;j<z+range+128;j+=128){
      const list=records.get(key(i,j))
      if(!list)continue
      for(let k=0;k<list.length;k+=3){
        const d=Math.hypot(list[k]-x,list[k+1]-z)
        if(d<=range)visit(list[k],list[k+1],list[k+2],d)
      }
    }
  }
}

// Survey coordinates are snapped to the sidewalk where our street
// cross-section is a little wider or narrower than the physical curb.
export function sidewalkTree(x:number,z:number){
  const local=streetsAt(x,z)
  if(!local.length)return
  const {road:r,t,dist}=nearest(x,z,local)
  if(dist>r.width+7.5||t<5||r.len-t<5||dist<1.25)return
  const side=Math.sign((z-r.a[1])*r.dx-(x-r.a[0])*r.dz)
  const p=along(r,t,(r.width+.69)*side)
  if(nearAsphalt(...p,.38)||fuelAt(...p,2.6)||nearStall(...p))return
  return {p,r}
}

export function parkTree(i:number,j:number){
  const random=seeded(i*6899+j*3589)
  const x=i+random()*16,z=j+random()*16
  if(random()<=.23||!park(x,z)||!onLand(x,z)||nearAsphalt(x,z,.85))return
  if(fuelAt(x,z,2.6)||nearStall(x,z))return
  return {x,z,random}
}

export function plantStreet(m:Batch,x:number,z:number,houses:Collider[]){
  const born:XY[]=[]
  nearTrees(x,z,170,(tx,tz,code,d)=>{
    if(inPlaza(tx,tz))return
    const spot=sidewalkTree(tx,tz)
    if(!spot)return
    const {p:xy,r}=spot,[a,b]=xy
    if(collides(houses,a,b)||born.some(p=>distance(xy,p)<3.33))return
    born.push(xy)
    const random=seeded(tx*83131+tz*33773+1123)
    if((code>>5)===1)palm(m,a,b,4+canopyHeight(code)*.795)
    else tree(m,a,b,random,d<53,r,canopyHeight(code),code>>5)
  })
  return born
}

// Use a camera-facing canopy for the silhouettes beyond the local district.
// One typed array per part of town serves every hilltop and waterfront.
const silhouettes=new Map<number,Float32Array>()
function groves(){
  if(silhouettes.size)return
  const lists=new Map<number,number[]>()
  function put(x:number,z:number,h:number,y=ground(x,z)-.85){
    if(nearAsphalt(x,z,.38))return
    const id=Math.floor(x/1088)+128*Math.floor(z/1088)
    if(!lists.has(id))lists.set(id,[])
    lists.get(id)!.push(x,y,z,h)
  }
  for(const list of records.values())for(let i=0;i<list.length;i+=3){
    const x=list[i],z=list[i+1],h=canopyHeight(list[i+2])*1.22
    const spot=sidewalkTree(x,z)
    if(spot)put(...spot.p,h)
    else put(x,z,h)
  }
  const r=seeded(1237)
  for(let x=-8260;x<3260;x+=21)for(let z=-4680;z<6620;z+=21){
    if(!park(x,z)||!onLand(x,z))continue
    if(x< -7950||z<-3850&&x>-4100)continue
    const h=11+r()*10
    for(let j=0;j<3;j++)put(x+r()*21,z+r()*21,h+r()*4)
  }
  for(let x=-470;x< -53;x+=3.45)for(let z=-6470;z< -6103;z+=3.26){
    const xx=x+r()*3,zz=z+r()*3
    if(!onLand(xx,zz))continue
    const canopy=islandCanopy(xx,zz)
    if(canopy&&r()<.72+.24*Math.sin(xx*.058+zz*.071))put(xx,zz,canopy.h*(.65+r()*.88),canopy.y)
  }
  for(const [k,v] of lists)silhouettes.set(k,new Float32Array(v))
}
export function distantForest(air:Outdoors){
  groves()
  const forest=new T.Group()
  const material=new T.MeshLambertMaterial({map:air.canopy,alphaTest:.18,side:T.DoubleSide})
  material.onBeforeCompile=s=>{
    s.vertexShader='attribute vec4 specimen; varying float shade;\n'+s.vertexShader
    .replace('#include <begin_vertex>',`
      float d=length(specimen.xz-cameraPosition.xz);
      float seed=fract(sin(dot(specimen.xz,vec2(.53,.89)))*147.127);
      vec2 right=normalize(vec2(viewMatrix[0].x,viewMatrix[2].x));
      vec2 trail=right*position.x*specimen.w*1.064;
      vec3 transformed=specimen.xyz+vec3(trail.x,(position.y+.5)*specimen.w,trail.y);
      vMapUv=vec2((min(2.,floor(seed*3.))+.018+uv.x*.965)/3.,.5+(1.-uv.y)*.49);
      shade=(.72+.49*seed)*(.75+uv.y*.3);
      if(d<167.||d>6400.)transformed=vec3(0.,-500.,0.);
    `)
    s.fragmentShader='varying float shade;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal=normalize(mat3(viewMatrix)*vec3(.174,1.,.07));
      diffuseColor.rgb*=shade*vec3(.94,1.06,1.14);
    `)
  }
  const plane=new T.PlaneGeometry()
  for(const [k,contents] of silhouettes){
    const z=Math.round(k/128),x=k-z*128
    const g=new T.InstancedBufferGeometry()
    for(const name of ['position','normal','uv'])g.setAttribute(name,plane.getAttribute(name))
    g.setIndex(plane.index)
    g.setAttribute('specimen',new T.InstancedBufferAttribute(contents,4))
    g.instanceCount=contents.length/4
    g.boundingSphere=new T.Sphere(new T.Vector3((x+.5)*1088,115,(z+.5)*1088),878)
    forest.add(new T.Mesh(g,material))
  }
  return forest
}
