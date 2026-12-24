import * as T from 'three'
import {type Stage} from '../src/breakaway/stage'
import {type Pilot} from '../src/breakaway/pilot'
import {type weapons} from '../src/breakaway/weapons'
import {heading} from '../src/breakaway/space'
import {siteFor} from '../src/structures/catalog'
import {type Site,world,siteID,volume,extent} from '../src/structures/model'

export const corner=[292,1801] as const
const id=siteID('building',...corner)

// One real parcel on 23rd in the Mission. The first round breaks the lowest
// storey. All subsequent rounds go through the launcher and its swept ray.
export function restrike(stage:Stage,pilot:Pilot,gun:Awaited<ReturnType<typeof weapons>>,initial?:Site){
  const {lot,camera}=stage
  const rig=gun.demolish
  const data=()=>rig.records.get(id)
  const site=data()?.site??initial!
  const point=(u:number,y:number,v:number)=>new T.Vector3(...world(site,[u,y,v]))
  const pos=point(3.36,0,-site.size[2]/2-10.7)
  pos.y=lot.floor(pos.x,pos.z)
  pilot.reset(pos,0,0)
  const trace:object[]=[]
  const shot=rig.shot
  rig.shot=(target,p,d,power,mode)=>{
    if(mode==='direct')trace.push({hit:siteFor(target).id,kind:target.kind,part:target.piece,at:p.toArray(),power})
    shot(target,p,d,power,mode)
  }
  function glance(){
    const record=data(),seat=record?.state.bearings
    let seen=0
    if(seat)for(const [x,z] of seat.points){
      const y=(seat.bottom+seat.top)/2
      const a=point(x,y,z+seat.width)
      const dir=point(x,y,z).sub(a).normalize()
      const target=lot.cast(a,dir,seat.width*1.1).target
      if(target&&target.kind==='building'&&siteFor(lot.resolve(target)).id===id)seen++
    }
    const chunk=record?.pieces.toSorted((a,b)=>b.mass-a.mass)[0]
    return {posts:seat?.points.length??0,seen,parts:record?.pieces.length??0,height:record?.state.top,
      ...(chunk?{largest:chunk.id,dims:extent(chunk.bounds),volume:volume(chunk.bounds),sleep:chunk.sleeping,center:chunk.p.slice()}:{}),
      busy:rig.busy}
  }
  function aim(u:number,h:number,v=-site.size[2]/2){
    const delta=point(u,h,v).sub(pilot.p)
    const distance=Math.hypot(delta.x,delta.z)
    const across=(camera.aspect>=1?.811:.811*.7)
    pilot.yaw=pilot.facing=Math.atan2(delta.x,delta.z)+Math.asin(across/distance)
    pilot.pitch=Math.atan2(delta.y-1.54,Math.sqrt(distance**2-across**2))
  }
  const plan:{time:number;act:()=>void}[]=[]
  const round=(time:number,u:number,y:number)=>{
    plan.push({time:time-.46,act:()=>aim(u,y)})
    plan.push({time,act:()=>{
      const h=lot.cast(camera.position,heading(pilot.yaw,pilot.pitch),280)
      trace.push({time,aim:h.target?.kind,range:h.distance,part:h.target?.piece,...glance()})
      gun.fire(h)
    }})
  }
  const resumed=!!data()
  if(!resumed)round(.73,-3.64,1.48)
  const start=resumed?1:4.86
  for(let n=0;n<4;n++)round(start+n*1.64,-.88,4.91)
  aim(resumed?-.88:-3.64,resumed?4.91:1.48)
  return {plan,result:()=>({trace,final:glance(),shots:gun.shots,resumed})}
}
