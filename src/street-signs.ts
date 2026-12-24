import * as T from 'three'
import {Batch,type V} from './geometry'
import {ground,type XY} from './terrain'
import {signFace} from './paving'
import {postKey} from './claims'
import type {Box} from './clearance'

type Sign=Box&{bus:boolean;key:string}
export function streetPost(p:XY,angle:number,bus:boolean):Sign {
  return {p,angle,bus,key:postKey(p),width:.053,length:.053,reason:'Signpost'}
}

function hardware(paint:T.Material,bus:boolean){
  const m=new Batch()
  m.rod([0,.008,0],[0,2.54,0],.043,0x767773,9)
  m.rod([0,0,0],[0,.169,0],.061,0x515659,8,.056)
  if(bus)m.box(0,2.372,.052,.578,.818,.034,0xac3c2c)
  else{
    const point=(i:number,z:number):V=>{
      const a=i*Math.PI/4+Math.PI/8
      return [Math.cos(a)*.428,2.401+Math.sin(a)*.428,z]
    }
    for(let i=0;i<8;i++){
      m.tri([0,2.401,.041],point(i+1,.041),point(i,.041),0x9c9f9c)
      m.tri([0,2.401,.065],point(i,.065),point(i+1,.065),0xece7de)
      m.quad(point(i,.041),point(i+1,.041),point(i+1,.065),point(i,.065),0xbcb4a8)
    }
  }
  for(const y of [2.12,2.48])m.box(0,y,.012,.124,.036,.086,0x646a72)
  return m.mesh(paint)
}

// A light pole buckles at its base, swings in the direction of the impulse
// and rebounds off the sloping sidewalk. The far corner of the plate rests
// above ground even when a car strikes the sign broadside.
export function signTilt(p:XY,face:number,direction:number,time:number,speed:number){
  const [x,z]=p,reach=2.42
  const rise=ground(x+Math.sin(direction)*reach,z+Math.cos(direction)*reach)-ground(x,z)
  const edge=.092+.399*Math.abs(Math.sin(direction-face))
  const stop=Math.acos(Math.min(.95,Math.max(-.78,(rise+edge)/reach)))
  const duration=Math.max(.22,.578-.017*speed)
  if(time<duration){
    const t=time/duration
    return stop*t*(.59+t*.41)
  }
  const after=time-duration
  return after>.72?stop:stop-.167*Math.abs(Math.sin(after*16.3))*Math.exp(-6.5*after)
}

export function signField(posts:Box[],area:T.Group,paint:T.Material){
  const matrix=new T.Matrix4(),turn=new T.Matrix4(),axis=new T.Vector3()
  const pieces=posts.filter((b):b is Sign=>b.reason==='Signpost')
  const active=new Set<Sign>()
  const frames=new Map<Sign,()=>void>()
  const slots=new Map<Box,{index:number;meshes:T.InstancedMesh[]}>()
  for(const bus of [false,true]){
    const batch=pieces.filter(s=>s.bus===bus)
    if(!batch.length)continue
    const meshes=[hardware(paint,bus),signFace(paint,bus)].map(source=>{
      const mesh=new T.InstancedMesh(source.geometry,source.material,batch.length)
      mesh.name=bus?'Muni stops':'Stop signs'
      mesh.castShadow=source.castShadow
      mesh.receiveShadow=true
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      area.add(mesh)
      return mesh
    })
    batch.forEach((b,index)=>{
      const [x,z]=b.p,base=ground(x,z)+.184
      function apply(){
        matrix.makeRotationY(b.angle)
        if(b.yielded){
          const {direction,elapsed,speed}=b.yielded
          const tilt=signTilt(b.p,b.angle,direction,elapsed,speed)
          axis.set(Math.cos(direction),0,-Math.sin(direction))
          matrix.premultiply(turn.makeRotationAxis(axis,tilt))
        }
        matrix.setPosition(x,base,z)
        for(const mesh of meshes){
          mesh.setMatrixAt(index,matrix)
          mesh.instanceMatrix.needsUpdate=true
        }
      }
      slots.set(b,{index,meshes})
      frames.set(b,apply)
      b.onYield=()=>active.add(b)
      apply()
    })
    for(const m of meshes){
      m.computeBoundingSphere()
      m.boundingSphere!.radius+=3
    }
  }
  return {
    detach(post:Box){
      const ref=slots.get(post)
      if(!ref)return
      const root=new T.Group()
      root.position.set(post.p[0],ground(...post.p)+.184,post.p[1])
      root.rotation.y=post.angle
      for(const mesh of ref.meshes){
        const m=new T.Mesh(mesh.geometry,mesh.material)
        m.castShadow=true;root.add(m)
        mesh.setMatrixAt(ref.index,matrix.makeScale(0,0,0));mesh.instanceMatrix.needsUpdate=true
      }
      slots.delete(post);frames.delete(post as Sign);active.delete(post as Sign)
      return root
    },
    restore(saved?:Record<string,number>){
      for(const [b,apply] of frames){
        const direction=saved?.[b.key]
        if(direction===undefined||b.yielded)continue
        b.yielded={direction,speed:0,side:0,elapsed:2}
        apply()
      }
    },
    tick(dt:number){
      if(!active.size)return false
      for(const b of active){
        const impact=b.yielded!
        impact.elapsed+=dt
        frames.get(b)!()
        if(impact.elapsed>1.32)active.delete(b)
      }
      return true
    }
  }
}
