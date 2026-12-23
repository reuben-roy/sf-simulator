import type {XY} from './terrain'
import type {Parked} from './lanes'
import type {CarState} from './handling'
import type {Body} from './lineup'
import {mass} from './impact'
import {parkedModel} from './lineup'

// Store settled poses and visible damage. Resuming never replays a collision
// impulse, revives moving traffic, or trusts arbitrary geometry from a save.
type Moved={seed:number;p:XY;angle:number;local?:XY;energy:number}
type Damage={dents:CarState['dents'];strength:number;point:XY;body:Body;windshield:number}
export type Bodywork={damage?:Damage;moved?:Moved[]}

export function snapshotCars(q:CarState|undefined,parked:Parked[],old:Map<number,Parked>):Bodywork|undefined{
  const moved=new Map(old)
  for(const slot of parked)if(slot.motion)moved.set(slot.seed,slot)
  if(!q?.impact.id&&!moved.size)return
  const data:Bodywork={}
  if(q?.impact.id)data.damage={body:q.body,dents:[...q.dents],point:[...q.impact.local],strength:q.impact.strength,windshield:q.windshield}
  if(moved.size)data.moved=Array.from(moved.values()).slice(-32).map(o=>({
    seed:o.seed,p:[...o.p],angle:o.angle,local:o.motion?.local,energy:o.motion?.energy??0
  }))
  return data
}
const point=(p:XY,max:number)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&Math.abs(n)<max)
const unit=(a:number)=>Number.isFinite(a)&&a>=0&&a<=1

export function recoverBody(q:CarState,record?:Bodywork){
  const d=record?.damage
  if(!d||q.body!==d.body||!unit(d.strength)||!point(d.point,6)||
    !Array.isArray(d.dents)||d.dents.length!==4||!d.dents.every(unit))return
  q.dents=[...d.dents]
  q.windshield=unit(d.windshield)?d.windshield:0
  q.impact={...q.impact,id:1,local:[...d.point],strength:d.strength}
}
export function movedCars(record:Bodywork|undefined,slots:Parked[]){
  const rows=record?.moved
  const changes=new Map<number,Parked>()
  if(!Array.isArray(rows)||rows.length>32)return changes
  for(const row of rows){
    if(!row||!point(row.p,10000)||!unit(row.energy)||!unit(row.seed)||!Number.isFinite(row.angle)||Math.abs(row.angle)>500)continue
    const original=slots.find(o=>o.seed===row.seed)
    if(!original||Math.hypot(row.p[0]-original.p[0],row.p[1]-original.p[1])>52)continue
    const motion={mass:mass[parkedModel(original)],vx:0,vz:0,omega:0,
      local:row.local&&point(row.local,8)?row.local:undefined,energy:row.energy}
    changes.set(row.seed,{...original,p:[...row.p],angle:row.angle,motion})
  }
  return changes
}
