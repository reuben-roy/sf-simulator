import type {Incident,Incidents} from './city'
import {collides,type Collider} from '../buildings'
import {type District,offset} from '../driving'
import {type Box,overlaps} from '../clearance'
import {carBox,deepest,obstacles} from '../bumpers'
import {nearest,onLand,distance,type XY} from '../terrain'
import {direction,lane,type Link} from '../lanes'
import {obstacle} from '../locomotion'

export type ResponsePlan={call:Incident;road:Link;start:number;stop:number;side:number;walk:number}

// Stop short of the debris. Reserve enough clear space for the entire van,
// a short approach, and a responder getting out on the protected side.
export function dispatchTo(call:Incident,city:Incidents,area:District,player:XY,avoid:Box[]):ResponsePlan|undefined{
  const anchor=distance(player,call.at)>call.radius+36?call.at:player
  const roads=area.roads.filter(r=>r.len>=18&&r.width>3.15)
    .map(r=>nearest(...anchor,[r])).filter(s=>s.dist<62).sort((a,b)=>a.dist-b.dist)
  for(const {road:r,t,dist} of roads.slice(0,7)){
    const walls=obstacles(area,anchor,dist+59)
    for(const gap of [8.8,-8.8,15,-15,2.5])for(const sign of [1,-1]){
      const road=direction(r,sign)
      if(road.width<1.09)continue
      const stop=sign===1?t+gap:r.len-t-gap
      if(stop<7.5||stop>r.len-5)continue
      const yaw=road.yaw
      const blocked=(at:number)=>{
        const p=lane(road,at),box=carBox(p,yaw,'van')
        return !onLand(...p)||city.unsafe(p,.7)||collides(area.houses,...p)||
          city.routes.blocks(road,at-box.length,at+box.length)||deepest(box,walls,false)||
          avoid.some(o=>overlaps(p,yaw,box.length+.85,box.width+.25,o))
      }
      if(blocked(stop))continue
      let start=stop
      while(start>6.5&&stop-start<21&&!blocked(start-1.5))start-=1.5
      if(start===stop)continue
      const p=lane(road,stop)
      for(const side of [1,-1]){
        let walk=0
        for(let j=0;j<=8;j++){
          const to=offset(p,yaw,-.77+j*.48,side*1.51)
          if(obstacle(to,area)||city.unsafe(to,.4)||avoid.some(o=>overlaps(to,yaw,.41,.38,o)))break
          walk++
        }
        if(walk>=4)return {call,road,start,stop,side,walk:(walk-1)*.48}
      }
    }
  }
}

// Look past a low pile before walking into it. Seek a traversable shoulder
// and return to the original line. If the whole sidewalk is lost, retreat.
export function bypass(p:XY,yaw:number,walls:Collider[],area:District):XY[]|undefined{
  if(!walls.length)return
  const near=walls.filter(w=>(p[0]-w.x)**2+(p[1]-w.z)**2<(w.r+8)**2)
  if(!near.length)return
  let ahead=0
  for(let k=1;k<=10;k++){
    const t=.42*k
    if([0,-.26,.26].some(side=>collides(near,...offset(p,yaw,t,side)))){ahead=t;break}
  }
  if(!ahead)return
  const safe=(a:XY)=>{
    const snap=nearest(...a,area.roads)
    return snap.dist>snap.road.width+.44&&!obstacle(a,area)
  }
  const pathOpen=(a:XY,b:XY)=>{
    const n=Math.ceil(distance(a,b)/.31)
    for(let j=1;j<=n;j++)if(!safe([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]))return false
    return true
  }
  for(const across of [1.05,-1.05,1.87,-1.87,2.65,-2.65]){
    const a=offset(p,yaw,Math.max(0,ahead-1.19),across)
    if(!pathOpen(p,a))continue
    for(const length of [ahead+2.6,ahead+5.1,ahead+9]){
      const b=offset(p,yaw,length-.85,across),c=offset(p,yaw,length,0)
      if(!pathOpen(a,b))break
      if(pathOpen(b,c))return [a,b,c]
    }
  }
  return []
}
