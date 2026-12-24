import * as T from 'three'
import {type Stage} from '../src/breakaway/stage'
import {type Pilot} from '../src/breakaway/pilot'
import {type weapons} from '../src/breakaway/weapons'
import {heading} from '../src/breakaway/space'
import {siteFor} from '../src/structures/catalog'
import saved from './fixtures/23rd.json'
import {buildLayout} from '../src/structures/lattice'
import {type Snapshot,type Site,world,siteID,volume,extent} from '../src/structures/model'

export const corner=[292,1801] as const
const id=siteID('building',...corner)

// Restore a save from before the fix on an isolated test origin. A
// companion case has the same geometry over a complete row of supports.
export async function oldSave(stable:boolean){
  if(sessionStorage.getItem('primed'))return
  const copy=structuredClone(saved) as unknown as Snapshot
  const seats=copy.state.bearings!
  if(stable){
    seats.points=buildLayout(copy.site).columns.map(({x,z})=>[x,z])
    seats.loss=seats.points.map(()=>0)
  }
  await new Promise<void>((resolve,reject)=>{
    const req=indexedDB.open('meanwhile.structures.1/main',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('districts',{keyPath:'site.id'})
    req.onsuccess=()=>{
      const db=req.result
      const t=db.transaction('districts','readwrite')
      t.objectStore('districts').put(copy)
      t.oncomplete=()=>{db.close();resolve()}
      t.onabort=()=>reject(t.error)
    }
    req.onerror=()=>reject(req.error)
  })
  sessionStorage.setItem('primed','true')
}

// One real parcel on 23rd in the Mission. The first round breaks the lowest
// storey. All subsequent rounds go through the launcher and its swept ray.
export function restrike(stage:Stage,pilot:Pilot,gun:Awaited<ReturnType<typeof weapons>>,name:string,initial?:Site){
  const {lot,camera}=stage
  const rig=gun.demolish
  const data=()=>rig.records.get(id)
  const site=data()?.site??initial!
  const point=(u:number,y:number,v:number)=>new T.Vector3(...world(site,[u,y,v]))
  const pos=point(3.36,0,-site.size[2]/2-10.7)
  pos.y=lot.floor(pos.x,pos.z)
  pilot.reset(pos,0,0)
  const trace:object[]=[]
  const starting=data()?.pieces.map(p=>p.id).sort((a,b)=>a-b)??[]
  const reloaded=!!sessionStorage.getItem('second')
  const shot=rig.shot
  rig.shot=(target,p,d,power,mode)=>{
    if(mode==='direct')trace.push({hit:siteFor(target).id,kind:target.kind,part:target.piece,at:p.toArray(),power})
    shot(target,p,d,power,mode)
  }
  function glance(){
    const record=data(),seat=record?.state.bearings
    let seen=0,visible=0
    const model=stage.scene.children.find(o=>o.userData.supports===id)
    model?.updateMatrixWorld()
    if(seat)for(const [x,z] of seat.points){
      const y=(seat.bottom+seat.top)/2
      const a=point(x,y,z+seat.width)
      const dir=point(x,y,z).sub(a).normalize()
      const target=lot.cast(a,dir,seat.width*1.1).target
      if(target?.bearing&&siteFor(lot.resolve(target)).id===id)seen++
      if(model&&new T.Raycaster(a,dir,0,seat.width*1.1).intersectObject(model,true).length)visible++
    }
    const chunk=record?.pieces.toSorted((a,b)=>b.mass-a.mass)[0]
    return {posts:seat?.points.length??0,seen,visible,parts:record?.pieces.length??0,height:record?.state.top,
      ...(chunk?{largest:chunk.id,dims:extent(chunk.bounds),volume:volume(chunk.bounds),sleep:chunk.sleeping,center:chunk.p.slice()}:{}),
      busy:rig.busy}
  }
  function aim(goal:T.Vector3){
    const delta=goal.clone().sub(pilot.p)
    const distance=Math.hypot(delta.x,delta.z)
    const across=(camera.aspect>=1?.811:.811*.7)
    pilot.yaw=pilot.facing=Math.atan2(delta.x,delta.z)+Math.asin(across/distance)
    pilot.pitch=Math.atan2(delta.y-1.54,Math.sqrt(distance**2-across**2))
  }
  const base=point(-3.64,1.48,-site.size[2]/2)
  const wall=point(-.88,4.91,-site.size[2]/2)
  const aimPart=(posts=false)=>{
    const candidates=[...lot.targets.values()].filter(t=>posts?t.bearing&&siteFor(lot.resolve(t)).id===id:t.piece&&t.site?.id===id&&t.box)
    candidates.sort((a,b)=>b.radius-a.radius)
    const origin=pilot.p.clone();origin.y+=1.54
    for(const t of candidates){
      const goal=new T.Vector3(t.x,(t.top+t.bottom)*.5,t.z)
      const delta=goal.clone().sub(origin)
      if(delta.length()<3)continue
      const found=lot.cast(origin,delta.normalize(),70).target
      if(found===t)return goal
    }
    return base
  }
  const plan:{time:number;act:()=>void}[]=[]
  const round=(time:number,goal:()=>T.Vector3)=>{
    plan.push({time:time-.46,act:()=>aim(goal())})
    plan.push({time,act:()=>{
      const dir=heading(pilot.yaw,pilot.pitch)
      const h=lot.cast(camera.position,dir,280)
      const model=stage.scene.children.find(o=>h.target?.piece&&o.userData.piece===h.target.piece)
      const visible=model?new T.Raycaster(camera.position,dir,0,85).intersectObject(model,true)[0]:undefined
      trace.push({time,aim:h.target?.bearing?'post':h.target?.kind,range:h.distance,part:h.target?.piece,
        visualDepth:visible?.distance,...glance()})
      gun.fire(h)
    }})
  }
  const resumed=!!data()
  if(name==='restrike'){
    round(.73,()=>base)
    // Revisit the reported sight line once, then aim at the actual pile.
    round(4.86,()=>wall)
    for(let n=1;n<4;n++)round(4.86+n*1.64,()=>aimPart())
  }else if(name==='posts'){
    for(let n=0;n<4;n++)round(.95+1.4*n,()=>aimPart(true))
  }else if(name==='saved'){
    round(1,()=>reloaded?aimPart():wall)
    if(reloaded)for(let n=1;n<4;n++)round(1+1.68*n,()=>aimPart())
  }
  aim(resumed?wall:base)
  return {plan,result:()=>({
    trace,final:glance(),shots:gun.shots,resumed,reloaded,starting,
    ending:data()?.pieces.map(p=>p.id).sort((a,b)=>a-b)??[],
  })}
}
