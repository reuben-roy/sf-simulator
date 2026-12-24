import * as T from 'three'
import type {Stage} from './stage'
import type {Pilot} from './pilot'
import {clamp} from './space'

// A camera-facing strip with feathered edges. Vertices stay in world space
// so a banked turn leaves two distinct, fading paths through the air.
function strip(n:number,tint:T.Color){
  const mesh=new T.BufferGeometry()
  const positions=new T.BufferAttribute(new Float32Array(n*9),3).setUsage(T.DynamicDrawUsage)
  const colors=new T.BufferAttribute(new Float32Array(n*12),4).setUsage(T.DynamicDrawUsage)
  const index:number[]=[]
  for(let i=0;i<n*3;i++){
    colors.setXYZW(i,tint.r,tint.g,tint.b,0)
    if(i%3!==2&&i>=3)index.push(i-3,i-2,i,i,i-2,i+1)
  }
  mesh.setIndex(index)
  mesh.setAttribute('position',positions);mesh.setAttribute('color',colors)
  const ribbon=new T.Mesh(mesh,new T.MeshBasicMaterial({
    vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true
  }))
  ribbon.frustumCulled=false;ribbon.visible=false
  const tangent=new T.Vector3(),side=new T.Vector3()
  return {
    ribbon,
    at(i:number,p:T.Vector3,prev:T.Vector3,eye:T.Vector3,width:number,alpha:number){
      tangent.subVectors(p,prev)
      side.subVectors(eye,p).cross(tangent).normalize().multiplyScalar(width)
      positions.setXYZ(i*3,p.x-side.x,p.y-side.y,p.z-side.z)
      positions.setXYZ(i*3+1,p.x,p.y,p.z)
      positions.setXYZ(i*3+2,p.x+side.x,p.y+side.y,p.z+side.z)
      colors.setW(i*3+1,alpha)
    },
    finish(count:number){
      ribbon.visible=count>1
      if(!ribbon.visible)return
      mesh.setDrawRange(0,(count-1)*12)
      positions.needsUpdate=colors.needsUpdate=true
    },
    dispose(){ribbon.removeFromParent();mesh.dispose();ribbon.material.dispose()},
  }
}

export function slipstream(stage:Stage){
  const {scene,camera,avatar}=stage
  const cable=strip(30,new T.Color(1.64,.61,.119))
  const glints=strip(30,new T.Color(2.89,1.99,1.03))
  scene.add(cable.ribbon,glints.ribbon)
  const past=new T.Vector3(),now=new T.Vector3(),start=new T.Vector3(),end=new T.Vector3()
  type Point={p:T.Vector3;time:number;strength:number}
  const trails=[-1,1].map(sign=>{
    const wake=strip(42,new T.Color(.85,1,1.21))
    scene.add(wake.ribbon)
    return {sign,wake,line:[] as Point[]}
  })
  let clock=0
  function update(dt:number,p:Pilot){
    const eye=camera.position,hook=p.tether
    clock+=dt
    const span=.43
    for(const {sign,wake,line} of trails){
      while(line.length&&(clock-line[0].time>span||line.length>=42))line.shift()
      const last=line.at(-1)
      if(!stage.reduce.matches&&p.mode==='suit'&&p.pace>14&&(!last||clock-last.time>.009)){
        const point=avatar.tip(sign)
        if(last&&(point.distanceToSquared(last.p)>49||clock-last.time>.087))line.length=0
        line.push({p:point,time:clock,strength:clamp((p.pace-14)*.027+Math.abs(p.bank)*.51,0,1)})
      }
      for(let i=0;i<line.length;i++){
        const item=line[i],age=(clock-item.time)/span
        now.copy(item.p)
        now.y+=age**2*.42
        now.x+=Math.sin(item.time*25)*age*.041
        now.z+=Math.cos(item.time*19)*age*.046
        if(i===0&&line[1])past.copy(item.p).multiplyScalar(2).sub(line[1].p)
        const strength=.43*item.strength*(1-age)**1.65*clamp(age*13,0,1)
        wake.at(i,now,past,eye,.021+.107*age,strength)
        past.copy(now)
      }
      wake.finish(line.length)
    }
    if(hook){
      avatar.wrist(start)
      end.copy(start).lerp(hook.point,clamp(hook.age*310/Math.max(1,hook.distance),.09,1))
      past.copy(start).multiplyScalar(2).sub(end)
      for(let i=0;i<30;i++){
        const k=i/29
        now.copy(start).lerp(end,k)
        now.y-=Math.sin(Math.PI*k)*Math.min(1.61,hook.distance*.043)*Math.exp(-hook.age*5)
        const f=now.distanceTo(eye)
        cable.at(i,now,past,eye,Math.max(.021,f*.0022),.99)
        const pulse=Math.max(0,1-9*Math.abs(k-(hook.age*1.83)%1))
        glints.at(i,now,past,eye,Math.max(.018,f*.0045),pulse)
        past.copy(now)
      }
    }
    cable.finish(hook?30:0)
    glints.finish(hook?30:0)
  }
  return {
    update,end,
    clear(){
      for(const {line,wake} of trails){line.length=0;wake.finish(0)}
      cable.finish(0);glints.finish(0)
    },
    dispose(){for(const {wake} of trails)wake.dispose();cable.dispose();glints.dispose()},
  }
}
