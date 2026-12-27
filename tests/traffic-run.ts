import { Group,Matrix4 } from 'three'
import { followLane,reservePath } from '../src/assist'
import { collides } from '../src/buildings'
import { type Box } from '../src/clearance'
import { type District,legalRoadPosition,offset,pickup } from '../src/driving'
import { meeting,meetingPoint } from '../src/encounters'
import { address } from '../src/explore'
import { parkingFor } from '../src/lanes'
import { staticDistrict } from '../src/locomotion'
import { directions } from '../src/navigation'
import { neighborhoodLife } from '../src/neighbors'
import { home,work } from '../src/places'
import { along,distance,ground,nearest,streets,type XY } from '../src/terrain'
import { traffic,chassis } from '../src/traffic'
import { type Kind } from '../src/vehicles'
import { views } from '../src/vistas'
import { company,fresh } from '../src/world'

// These stand-ins only replace WebGL mesh creation. Road routing, acceleration,
// steering, population, crossing rules and collision checks run unmodified.
export const motors={
  make(kind:Kind){
    const mesh=new Group(),body=new Group()
    body.name='coachwork'
    mesh.name=kind
    mesh.add(body)
    return mesh
  },
  release(){},destroy(){}
}
export const figure=()=>({
  root:new Group(),ready:Promise.resolve(),step(){},brace(){},sit(){},observe(){},hail(){},fly(){},perform(){},dance(){},dine(){},dispose(){this.root.removeFromParent()},joint:()=>new Matrix4()
})
export function vicinity([x,z]:XY):District {
  const roads=streets().filter(r=>Math.abs(r.a[0]-x)<r.len+210&&Math.abs(r.a[1]-z)<r.len+210&&nearest(x,z,[r]).dist<210)
  const {houses}=staticDistrict([x,z])
  const parked=parkingFor([x,z],roads).filter(({p,angle})=>{
    const u=Math.sin(angle),v=Math.cos(angle)
    for(const a of [-2.5,0,2.5])for(const b of [-1.17,0,1.17])
      if(collides(houses,p[0]+a*u-b*v,p[1]+a*v+b*u))return false
    return true
  })
  return {roads,parked,houses}
}
export function depart(id:number) {
  const key=home(id).key
  const {at,road:r,pos,side}=address(key)
  const area=vicinity(at)
  const dir=ground(...along(r,pos+38))>ground(...along(r,pos-38))?-1:1
  const yaw=views[key]?.[2]??Math.atan2(r.dx*dir,r.dz*dir)
  const w=fresh(id)
  const event=meeting(w),friends:Box[]=[]
  let view=yaw
  if(event){
    const p=meetingPoint(at,yaw,side*dir,area)
    view=Math.atan2(p[0]-at[0],p[1]-at[1])
    friends.push({p,angle:view+Math.PI,width:.29,length:.26,reason:'Pedestrian'})
  }
  for(const [i] of company(w).filter(c=>c.id!==event?.other).slice(0,3).entries()){
    const p=offset(at,yaw,(event?16:4.8)+i*1.65,(i%2?-.47:.45)*(views[key]?6:1))
    friends.push({p,angle:yaw+Math.PI-.3,width:.29,length:.26,reason:'Pedestrian'})
  }
  const pad=offset(at,view,4.88,0)
  const parked=pickup(pad,view,'car',area)
  const car=parked&&distance(at,parked.p)<18?parked:pickup(at,view,'car',area)
  if(!car)throw Error('Could not board for '+key)
  return {at,car,friends,area}
}

export function commute(id:number,wet=false,dt=.08,start=1.2,goal=work(id).key) {
  const {at,car,friends,area}=depart(id)
  let district=area
  const route=directions(car.p,address(goal).at,car.yaw)
  if(!route)throw Error('Missing route for '+id+' to '+goal)
  const cars=traffic(motors,id,()=>{},figure)
  const crowd=neighborhoodLife(id,()=>{},figure)
  let center=at,stopped=0,t=0,worst=0,reached=false
  let violation=''
  function snapshot(){
    const n=(v:number)=>Math.round(v*100)/100
    const pos=(p:XY)=>p.map(n)
    return {id,goal,t:n(t),reached,distance:n(route!.progress),length:n(route!.length),worst:n(worst),violation,...(reached?{}:{
      hit:car.hit,p:pos(car.p),yaw:n(car.yaw),
      near:[...cars.list.filter(o=>distance(o.p,car.p)<23).map(o=>[o.mesh.name,pos(o.p),n(o.angle),o.road.road.name,o.after?.road.name,n(o.road.road.len-o.t),n(o.speed),n(o.waiting),o.stoppedFor]),
      ...[...crowd.people,...friends].filter(o=>distance(o.p,car.p)<6).map(o=>[o.reason,pos(o.p),n(o.angle)])]
    })}
  }
  for(;t<start+route.length*.83+56;t+=dt){
    const street=friends.filter(o=>distance(o.p,car.p)<38)
    if(t>=start){
      const scene={...district,dynamic:[...street,...cars.list,...crowd.people]}
      reached=followLane(car,route,scene,dt,wet)
      stopped=car.hit?stopped+dt:0
      worst=Math.max(worst,stopped)
      if(reached||stopped>5.5)break
    }
    if(distance(car.p,center)>45){
      center=car.p
      district=vicinity(center)
    }
    const box=chassis(car)
    crowd.tick(dt,t,car.p,district,[box,...street,...cars.list],wet)
    cars.tick(dt,t,car.p,district.roads,district.parked,[box,...street,...crowd.people],t>=start?reservePath(car,route,box):[])
    if(!violation&&t>=start){
      const why=legalRoadPosition(car.p,car.yaw,car.mode,{...district,dynamic:[...cars.list,...crowd.people,...street]})
      if(why)violation=why+' at '+Math.round(car.metres)+' m'
    }
  }
  return snapshot()
}
