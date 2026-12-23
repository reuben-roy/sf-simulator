import * as T from 'three'
import {makeFigure} from './figures'
import {onTheBeach,type Pastime} from './pastimes'
import {person} from './people'
import {company,type World} from './world'
import type {RoomKit} from './room-kit'
import type {V} from './geometry'

export interface Seat {
  at:V
  yaw:number
  sitting?:boolean
  prop?:Pastime
  footprint?:[number,number]
  occupant?:number
  reserve?:number[]
  range?:number
  job?:'floor'|'counter'
}

// Named residents use their existing schedules and reroute when the player
// changes the hour. Extra patrons never stand in for a named resident.
export function guests(k:RoomKit,seats:Seat[],present?:(w:World,people:number[])=>number[]){
  const pool=new Map<number,ReturnType<typeof makeFigure>>()
  const seated=new Set<number>()
  const items=new Map<number,{item:Pastime;action:ReturnType<typeof onTheBeach>}>()
  k.disposal.push(()=>{for(const prop of items.values())prop.action.dispose()})
  const shadows:T.Mesh[]=[]
  const prior=k.arrange
  for(const s of seats)shadows.push(k.shade([s.at[0],s.at[1]+.003,s.at[2]],.925,.704,.736))
  const barriers=new Set<(typeof k.walls)[number]>()
  let version=''
  k.arrange=w=>{
    prior?.(w)
    const here=company(w).map(p=>p.id)
    const list=present?present(w,here):here
    const stamp=list.join()+'-'+[...seats.map(s=>s.occupant||0)].join()
    if(stamp===version)return
    version=stamp
    const choices=new Map<Seat,number>()
    const available=new Set(list)
    for(const s of seats){
      const id=s.reserve?.find(n=>available.has(n))
      if(id){choices.set(s,id);available.delete(id)}
    }
    for(const s of seats){
      if(choices.has(s)||s.reserve?.length||s.job)continue
      const next=available.values().next()
      if(!next.done){choices.set(s,next.value);available.delete(next.value)}
    }
    for(const [id,f] of pool){
      f.root.visible=false
      k.hot.delete('actor-'+id)
    }
    seated.clear()
    if(barriers.size){
      k.walls=k.walls.filter(w=>!barriers.has(w))
      barriers.clear()
    }
    for(const [i,s] of seats.entries()){
      const id=choices.get(s)??s.occupant
      shadows[i].visible=!!id
      if(!id)continue
      if(s.footprint){k.block(s.at[0],s.at[2],...s.footprint);barriers.add(k.walls.at(-1)!)}
      let guest=pool.get(id)
      if(!guest){
        guest=makeFigure(id,s.job==='counter',k.kind==='parish')
        pool.set(id,guest)
        k.static.add(guest.root)
        k.setups.push(guest.ready)
        k.disposal.push(guest.dispose)
      }
      if(s.prop){
        const existing=items.get(id)
        if(!existing||existing.item!==s.prop){
          existing?.action.dispose()
          items.set(id,{item:s.prop,action:onTheBeach(guest,id,s.yaw,s.prop)})
        }
      }else if(items.has(id)){
        items.get(id)!.action.dispose()
        items.delete(id)
      }
      guest.root.visible=true
      guest.root.position.set(...s.at)
      guest.root.rotation.y=s.yaw
      if(s.sitting)seated.add(id)
      if(id>0){
        const pos:V=[s.at[0]+Math.sin(s.yaw)*.1,s.at[1]+(s.sitting?1.1:1.396),s.at[2]+Math.cos(s.yaw)*.1]
        const distance=s.sitting?1.21:1.703
        const eye:V=[s.at[0]+Math.sin(s.yaw)*distance,s.at[1]+(s.sitting?1.367:1.57),s.at[2]+Math.cos(s.yaw)*distance]
        k.mark('actor-'+id,pos,person(id).name,['@actor'],eye,s.range??3.45)
      }
    }
    k.sun.shadow.needsUpdate=true
  }
  k.arrange(k.world)
  let at=0
  k.animation.push(t=>{
    const dt=Math.min(.23,t-at)
    at=t
    for(const [id,f] of pool){
      if(!f.root.visible)continue
      const prop=items.get(id)
      if(prop){
        const dx=k.viewpoint.x-f.root.position.x,dz=k.viewpoint.z-f.root.position.z
        prop.action.update(t,dt,Math.atan2(dx,dz),k.listening===id?0:Math.hypot(dx,dz)+1.572)
      }else if(seated.has(id))f.dine(t,k.task?.speaker===id||k.listening===id,k.listening===id)
      else f.step(t,false)
    }
  })
}

// A round table and seats share an angular convention. At angle zero a guest
// sits on the near edge, looking down the negative Z axis.
export function seat(x:number,z:number,theta:number,r=.802):Seat{
  return {at:[x+r*Math.sin(theta),0,z+r*Math.cos(theta)],yaw:theta+Math.PI,sitting:true}
}
