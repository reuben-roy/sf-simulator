import {bank,wheelBase} from './balance'
import {parkedModel,bodies,type Body} from './lineup'
import {steerCar,type CarState} from './handling'
import {plazaObstacle} from './plaza'
import {inCrossing} from './zebra'
import { collides, type Collider } from './buildings'
import { insideLandmark } from './landmarks'
import { obstacle } from './locomotion'
import { along,ground,nearest,onLand,type Road,type XY } from './terrain'
import {laneWidth, angleBetween} from './lanes'
import {overlaps,type Box} from './clearance'
import type { Parked } from './streetscape'

export type Transport='car'|'bike'
export type District={houses:Collider[];parked:Parked[];roads:Road[];dynamic?:Box[];trunks?:XY[];posts?:Box[]}
export type VehicleState={
  mode:Transport
  body?:Body
  guided?:boolean
  gearbox?:CarState
  rental?:Parked
  p:XY
  yaw:number
  speed:number
  steer:number
  metres:number
  roll:number
  pitch:number
  spin:number
  hit:string
  blocked:number
}
export type DriveInput={gas:number;turn:number;brake:boolean;wet:boolean;handbrake?:boolean}
export type StoredPosition={
  bodywork?:import('./bodywork').Bodywork
  lead:number
  place:string
  step:number
  x:number
  z:number
  yaw:number
  eyes:boolean
  route:string
  mode:'foot'|Transport
  rental?:Parked
  metre:number
  parked?:{p:XY;yaw:number;mode:Transport}
}
export const bound=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n))
export const angleDiff=angleBetween
export function riding(mode:Transport,p:XY,yaw:number):VehicleState{
  return {mode,p,yaw,speed:0,steer:0,metres:0,roll:0,pitch:0,spin:0,hit:'',blocked:0}
}
export function offset([x,z]:XY,heading:number,forward:number,right:number):XY {
  return [x+Math.sin(heading)*forward-Math.cos(heading)*right,z+Math.cos(heading)*forward+Math.sin(heading)*right]
}
// An intersection includes both road surfaces. In particular, a point can be
// closest to the centreline of an alley while well inside the crossing street.
function coveredByRoad(x: number, z: number, roads: Road[], inset: number) {
  return roads.some(r => {
    const dx = x - r.a[0], dz = z - r.a[1], half = r.width - inset
    if (Math.abs(dx) > r.len + half || Math.abs(dz) > r.len + half) return false
    const along = bound(dx * r.dx + dz * r.dz, 0, r.len)
    return (dx - along * r.dx) ** 2 + (dz - along * r.dz) ** 2 <= half * half
  })
}
export function legalRoadPosition(point:XY,angle:number,mode:Transport,area:District) {
  const car=mode==='car'
  const {road,dist}=nearest(...point,area.roads)
  if(!road||!onLand(...point))return 'Waterfront'
  if(car && dist>road.width-.44 && !coveredByRoad(...point, area.roads, .44))return 'Curb'
  if(insideLandmark(...point))return 'Landmark'
  const len=car?2.18:.82,w=car?.88:.265
  const x=point[0],z=point[1]
  const sx=Math.sin(angle),sz=Math.cos(angle)
  for(const car of area.parked) {
    if((car.p[0]-x)**2+(car.p[1]-z)**2>52)continue
    const size=bodies[parkedModel(car)]
    if(overlaps(point,angle,len,w,{...car,width:size.width*.5,length:size.length*.5,reason:'Parked vehicle'}))return 'Parked vehicle'
  }
  if(area.dynamic)for(const item of area.dynamic)if(overlaps(point,angle,car?2.33:.92,car?.943:.33,item))return item.reason
  for(const a of [-len,0,len]){
    const px=x+sx*a,pz=z+sz*a
    if(!onLand(px,pz))return 'Waterfront'
    if(insideLandmark(px,pz)||plazaObstacle(px,pz))return 'Landmark'
    for(const b of [-w,w]) {
      const bx=px-sz*b,bz=pz+sx*b
      if(collides(area.houses,bx,bz))return 'Building'
      if(car && a && dist>road.width-2.75){
        const edge=nearest(bx,bz,area.roads)
        if(edge.dist>edge.road.width+.38 && !coveredByRoad(bx, bz, area.roads, -.38))return 'Curb'
      }
    }
  }
  return ''
}

export function pickup(point:XY,heading:number,mode:Transport,area:District) {
  if(mode==='bike'&&!legalRoadPosition(point,heading,mode,area))return riding(mode,[...point],heading)
  const roads=area.roads.map(r=>nearest(...point,[r])).filter(({road})=>road.len>4.7).sort((a,b)=>a.dist-b.dist)
  for(const {road:r,t} of roads.slice(0,25)){
    const dir=(Math.sin(heading)*r.dx+Math.cos(heading)*r.dz)>=0?1:-1
    const yaw=Math.atan2(r.dx*dir,r.dz*dir)
    for(const extend of [0,3,-3,6,-6,11,-11,18,-18]){
      const pos=bound(t+extend*dir,2.3,r.len-2.3)
      const lane=laneWidth(r)
      for(const lateral of [lane,.09,-lane]){
        const p=along(r,pos,lateral*dir)
        if((mode==='car'&&inCrossing(p))||legalRoadPosition(p,yaw,mode,area))continue
        return riding(mode,p,yaw)
      }
    }
  }
}

export function exitVehicle(vehicle:VehicleState,area:District,coffee?:XY,curbside=false) {
  const {p,yaw,mode}=vehicle
  const pad=mode==='car'?1.58:.81
  for(const r of [pad,pad+.49,pad+.94,pad+1.61,pad+2.18,4.45,5.2])
    for(const f of [.06,-.93,1.15,-2.49,2.48])
      for(const side of curbside?[1,-1]:[-1,1]){
        const to=offset(p,yaw,f,side*r)
        if(!obstacle(to,area,coffee))return to
      }
}

// A bike leans directly into the turn. Cars use independent tires and
// an inertial body so they can coast, slide, mount curbs and rebound.
export function drive(v:VehicleState,input:DriveInput,area:District,elapsed:number){
  if(elapsed<=0)return
  if(v.mode==='car')return steerCar(v,input,area,elapsed)
  const n=Math.max(1,Math.ceil(Math.min(elapsed,.24)*120))
  const dt=Math.max(0,Math.min(elapsed,.24))/n
  let hit=''
  for(let i=0;i<n;i++){
    const abs=Math.abs(v.speed)
    const maxAngle=Math.atan(wheelBase/(1.32+abs*abs/(input.wet?3.9:5.04)))
    const steer=bound(input.turn,-1,1)*maxAngle
    v.steer+=(steer-v.steer)*(1-Math.exp(-dt*(input.turn?7.6:10.5)))
    const brake=input.brake||input.gas*v.speed<-.04
    const slope=(ground(...offset(v.p,v.yaw,1.6,0))-ground(...offset(v.p,v.yaw,-1.6,0)))/3.2
    const throttle=input.gas*3.25
    const resistance=.37+.031*abs*abs
    const friction=brake?(input.wet?7.2:10.21):resistance
    const acceleration=brake?0:throttle-9.3*slope*(abs>.1||throttle?1:0)
    const next=v.speed+acceleration*dt
    const speed=bound(Math.sign(next)*Math.max(0,Math.abs(next)-dt*friction),-2.2,11.45)
    const ds=.5*(v.speed+speed)*dt
    const theta=ds*Math.tan(v.steer)/wheelBase
    const yaw=v.yaw+theta
    const p=offset(v.p,v.yaw+theta*.5,ds,0)
    const lateral=theta*speed/dt
    v.pitch+=(bound((speed-v.speed)/dt,-9,7)*.0038-v.pitch)*(1-Math.exp(-dt*6))
    v.roll=bank(v.roll,lateral,dt)
    if(!ds){v.speed=speed;continue}
    const collision=legalRoadPosition(p,yaw,v.mode,area)
    if(collision){
      v.speed=0
      hit=collision
      break
    }
    v.p=p
    v.yaw=angleDiff(yaw,0)
    v.speed=speed
    v.metres+=Math.abs(ds)
    v.spin+=ds
  }
  if(hit){v.hit=hit;v.blocked=1.35}
  else{
    v.blocked=Math.max(0,v.blocked-elapsed)
    if(v.blocked===0||Math.abs(v.speed)>1)v.hit=''
  }
}
