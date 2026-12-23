import * as T from 'three'
import {ballroom,type DanceStep} from './dance'
import {headwear,wardrobe} from './wardrobe'
import { brace,hail,seatedPose,railGrip,atTable,flyingKite,observe,playSeated } from './posture'
import { bytes, inflate, textureFromBytes } from './pack'
import type actors from '../assets/actors.json'

type Actor = keyof typeof actors
// Actor, relative stature and optional wardrobe tone. The same casting is
// used for the person you play and people you meet in the city.
const cast: [Actor, number][] = [
  ['m003',1.02], ['f011',1], ['f020',1.01], ['f004',1],
  ['m017',1], ['f015',0.99], ['f110',1], ['m025',1.01],
  ['f017',0.98], ['f009',1], ['m110',1.03], ['f019',1.01],
  ['m013',1.02], ['m001',1.04], ['f003',1.02], ['m022',1.09],
  ['f005',0.98], ['m006',1], ['f007',1], ['m004',1.01],
  ['f012',0.98], ['f018',1], ['f152',0.98], ['m012',1],
  ['m015',1], ['f009',0.96], ['m007',1.04], ['f016',0.98],
  ['m112',1.01], ['f008',0.99], ['f152',1], ['m162',1.01],
  ['f002',1.02], ['m023',1.015], ['f001',1], ['f101',1.01],
  ['f014',1.02], ['m014',1], ['f015',1.01], ['m016',1.04],
  ['m024',1], ['f022',1.03],
]
const crowd: Actor[]=['f006','m002','m009','f013','m011','f202','m010','m019','m027','m018','m026','f101']
const joints = 22
const stride = joints*16
interface Motion { count:number; duration:number; length:number; frames: Float32Array }
let clips: Promise<Motion[]> | undefined
function animations() {
  return clips??=bytes('motion.bin').then(inflate).then(data=>{
    let offset=0
    const view=new DataView(data)
    return Array.from({length:8},()=>{
      const count=view.getUint32(offset,true)
      const duration=view.getFloat32(offset+4,true)
      const length=view.getFloat32(offset+8,true)
      offset+=12
      const frames=new Float32Array(data,offset,count*stride)
      offset+=frames.byteLength
      return {count,duration,length,frames}
    })
  })
}
const models=new Map<Actor,ReturnType<typeof decode>>()
async function decode(tag:Actor) {
  const file=await bytes(tag+'.bin')
  const cut=4+new DataView(file).getUint32(0,true)
  const [data,map,all]=await Promise.all([
    inflate(file.slice(4,cut)),
    textureFromBytes(file.slice(cut)),
    animations()
  ])
  map.anisotropy=4
  const [count,indices,bones]=new Uint32Array(data,0,3)
  if(bones!==joints)throw Error('Invalid rig '+tag)
  const inverse=new Float32Array(data,16,stride)
  const bind=Array.from({length:bones},(_,i)=>new T.Matrix4().fromArray(inverse,16*i))
  const geometry=new T.BufferGeometry()
  let offset=16+inverse.byteLength
  geometry.setIndex(new T.BufferAttribute(new Uint16Array(data,offset,indices),1))
  offset+=indices*2
  const position=Float32Array.from(new Int16Array(data,offset,count*3),n=>n/10000)
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  offset+=count*6
  geometry.setAttribute('uv',new T.BufferAttribute(new Uint16Array(data,offset,count*2),2,true))
  offset+=count*4
  geometry.setAttribute('normal',new T.BufferAttribute(new Int8Array(data,offset,count*3),3,true))
  offset+=count*3
  const skin=new T.InterleavedBuffer(new Uint8Array(data,offset,count*8),8)
  geometry.setAttribute('skinIndex',new T.InterleavedBufferAttribute(skin,4,0))
  geometry.setAttribute('skinWeight',new T.InterleavedBufferAttribute(skin,4,4,true))
  const start=tag[0]==='m'?4:0
  return {geometry,map,bind,clips:all.slice(start,start+4)}
}
function actorFor(id:number):[Actor,number] {
  if(id<0)return [crowd[(-id-1)%crowd.length],1]
  const actor=cast[id-1]
  if(!actor)throw new Error('Unknown person '+id)
  return actor
}
function actor(id:number){
  const [tag]=actorFor(id)
  let load=models.get(tag)
  if(!load) {
    load=decode(tag)
    models.set(tag,load)
    load.catch(()=>models.delete(tag))
  }
  return load
}
export function prepareCast(...ids:number[]) {
  return Promise.all(ids.map(actor))
}

// Bones stay in model space. Detached binding lets one baked motion clip drive
// different characters, independent of their street transforms.
export function makeFigure(id:number,kitchen=false,formal=false) {
  const root=new T.Group()
  const [tag,height]=actorFor(id)
  const hat=headwear(id,tag[0]==='m',kitchen)
  const bones=Array.from({length:joints},()=>new T.Bone())
  const transform=new T.Matrix4()
  let step=(phase:number,walking:boolean,running=false,seated=false)=>{}
  let disposed=false,attention=0
  let body: T.SkinnedMesh<T.BufferGeometry,T.MeshLambertMaterial> | undefined
  const ready=actor(id).then(({geometry,map,bind,clips})=>{
    if(disposed)return
    const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,alphaTest:0.41})
    wardrobe(id,material,tag[0]==='m',kitchen,formal)
    body=new T.SkinnedMesh(geometry,material)
    body.name=tag
    body.scale.setScalar(height)
    body.bindMode=T.DetachedBindMode
    body.bind(new T.Skeleton(bones,bind),new T.Matrix4())
    body.boundingSphere=new T.Sphere(new T.Vector3(0,0.98,0),1.16)
    body.receiveShadow=body.castShadow=true
    root.add(body)
    if(hat)body.add(hat)
    let last=-1,mix=1
    step=(phase,walking,running=false,seated=false)=>{
      const mode=seated?3:walking?(running?2:1):0
      if(mode!==last){mix=last<0||mode===3||last===3?1:0;last=mode}
      mix=Math.min(1,mix+0.18)
      const clip=clips[mode]
      const clock=walking&&!seated?phase/(Math.PI*2):phase/clip.duration+Math.abs(id)*0.113
      const frame=clip.count*(clock-Math.floor(clock))
      const a=Math.floor(frame),b=(a+1)%clip.count
      const t=frame-a, values=clip.frames
      for(let j=0;j<bones.length;j++){
        const m=bones[j].matrixWorld.elements
        const av=a*stride+16*j,bv=b*stride+16*j
        for(let k=0;k<16;k++){
          const v=values[av+k]+(values[bv+k]-values[av+k])*t
          m[k]+=(v-m[k])*mix
        }
      }
      if(id===-19)railGrip(bones)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,bind[5])
    }
    step(0,false)
  })
  ready.catch(e=>console.warn('Unable to load '+tag,e))
  return {root,ready,
    step:(phase:number,walking:boolean,running=false,seated=false)=>step(phase,walking,running,seated),
    sit:(bike:boolean,steer=0,travel=0,time=0)=>{
      if(!body)return
      step(time,false,false,true)
      seatedPose(bones,bike,steer,travel)
      body.scale.setScalar(1)
    },
    brace:(time:number,drop:number,lean:number,spread:number,side:number,lift:number)=>{
      if(!body)return
      step(time,false)
      brace(bones,drop,lean,spread,side,lift)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    observe:(time:number,lift:number,both:boolean,grip:T.Vector3)=>{
      if(!body)return
      step(time,false)
      observe(bones,time,lift,both,grip)
      grip.multiplyScalar(height)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    hail:(time:number,lift:number)=>{
      if(!body)return
      step(time,false)
      if(lift>.002)hail(bones,time,lift)
    },
    fly:(time:number,angle:number,pull:number,grip?:T.Vector3)=>{
      if(!body)return
      step(time,false)
      flyingKite(bones,angle,pull)
      if(grip)grip.setFromMatrixPosition(bones[9].matrixWorld).multiplyScalar(height)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    dance:(time:number,pose:DanceStep)=>{
      if(!body)return
      step(time,false)
      ballroom(bones,pose,height)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    perform:(time:number,keys:boolean,l:T.Vector3,r:T.Vector3)=>{
      if(!body)return
      step(time,false,false,true)
      playSeated(bones,time,keys,l,r)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    dine:(time:number,speaking=false,opposite=false)=>{
      if(!body)return
      step(time,false,false,true)
      attention+=(Number(speaking)-attention)*.14
      atTable(bones,time,id,attention,opposite)
      if(hat)hat.matrix.multiplyMatrices(bones[5].matrixWorld,body.skeleton.boneInverses[5])
    },
    joint:(index:number)=>transform.copy(bones[index].matrixWorld),
    dispose:()=>{disposed=true;if(hat){hat.geometry.dispose();(hat.material as T.Material).dispose()}body?.skeleton.dispose();body?.material.dispose();root.removeFromParent()},
  }
}
