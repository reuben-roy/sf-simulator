import * as T from 'three'
import {overlaps,type Box} from './clearance'
import {angleBetween,blend,direction,forward,lane,type Link,type Parked} from './lanes'
import {type Road,type XY,distance,ground,nearest,onLand,seeded} from './terrain'
import {carBox} from './bumpers'
import {bodies,driverOffset,streetModel,parkedModel,streetColor} from './lineup'
import {struckCar} from './motorpool'
import {type motorWorks,wheelPose} from './vehicles'
import {makeFigure} from './figures'
import {isPierFront} from './pier-front'
import {type VehicleState,offset} from './driving'

type Car=Box&{
  road:Link; after?:Link; turn:number; t:number
  priority:number; backUntil:number; holdUntil:number; speed:number; target:number; spin:number; waiting:number; stoppedFor?:string
  mesh:T.Group; person:ReturnType<typeof makeFigure>
}
export function poseRoad(group:T.Group,x:number,z:number,angle:number){
  const dx=1.6*Math.sin(angle),dz=1.6*Math.cos(angle)
  const front=ground(x+dx,z+dz),back=ground(x-dx,z-dz)
  group.position.set(x,(front+back)*.5+.076,z)
  group.rotation.set(-Math.atan((front-back)/3.2),angle,
    Math.atan((ground(x+dz*.5,z-dx*.5)-ground(x-dz*.5,z+dx*.5))/1.6),'YXZ')
}
import {closures} from './structures/detours'
let routing:typeof closures
const successors=[new Map<Link,Link|undefined>(),new Map<Link,Link|undefined>()]
function chooseNext(road:Link,bus:boolean){
  if(routing!==closures){
    routing=closures
    for(const cache of [...successors,...range])cache.clear()
  }
  const selected=successors[Number(bus)]
  if(selected.has(road))return selected.get(road)
  let best:Link|undefined,weight=Infinity
  for(const e of road.end){
    if(closures?.blocks(e)||e.width<1||e.road===road.road||e.road.width<4||bus&&!e.road.major)continue
    const angle=Math.abs(angleBetween(e.yaw,road.yaw))
    if(angle>(bus?.74:1.27))continue
    const cost=angle+(e.road.name===road.road.name?0:.43)
    if(cost<weight){best=e;weight=cost}
  }
  selected.set(road,best)
  return best
}
// Keep through traffic on roads with a real exit. Short segments are
// common around intersections, so measure the onward route in metres.
const range=[new Map<Link,boolean>(),new Map<Link,boolean>()]
function through(road:Link,bus:boolean){
  const known=range[Number(bus)]
  if(known.has(road))return known.get(road)!
  let e:Link|undefined=road,span=0
  const horizon=2100
  for(let i=0;i<180&&e&&span<horizon;i++){
    e=chooseNext(e,bus)
    if(e)span+=e.road.len
  }
  known.set(road,span>=horizon)
  return span>=horizon
}
function curveWidth(a:Link,b?:Link){
  return b?Math.min(7.1,a.road.len*.41,b.road.len*.41):0
}
function sample(a:Car,t:number){
  let e=a.road,h=a.turn,other=a.after
  while(other&&t>=e.road.len+h){
    t-=e.road.len
    e=other
    other=chooseNext(e,a.mesh.name==='bus')
    h=curveWidth(e,other)
  }
  const rem=e.road.len-t
  if(!other||!h||rem>=h)return {p:lane(e,t),yaw:e.yaw}
  const begin=lane(e,e.road.len-h),end=lane(other,h)
  const apex=blend(lane(e,e.road.len),lane(other,0),.5)
  const k=(h-rem)/(h*2)
  const p=blend(begin,apex,k),q=blend(apex,end,k)
  return {p:blend(p,q,k),yaw:forward(p,q)}
}

function parkedBox(slot:Parked):Box{
  const s=bodies[parkedModel(slot)]
  return {...slot,length:s.length*.5+.06,width:s.width*.5+.013,reason:'Parked vehicle'}
}
export function chassis(v:VehicleState):Box {
  if(v.mode==='car'&&v.body)return {...carBox(v.p,v.yaw,v.body),speed:v.speed}
  return {p:v.p,angle:v.yaw,speed:v.speed,width:v.mode==='car'?.943:.33,length:v.mode==='car'?2.33:.92,reason:v.mode==='car'?'Car':'Bicycle'}
}

export function traffic(motors:ReturnType<typeof motorWorks>,id:number,shadow:(root:T.Group,width:number,length:number)=>void,figure=makeFigure){
  const root=new T.Group()
  const list:Car[]=[]
  const rand=seeded(id*11233+402)
  let serial=0,spawnAt=-1
  const remove=(v:Car)=>{
    motors.release(v.mesh)
    v.person.dispose()
    v.mesh.removeFromParent()
    list.splice(list.indexOf(v),1)
  }
  // Only admit another vehicle when it has a clear approach. A single
  // intersection can be split over a dozen short links on divided streets.
  function approach(start:Link,byBus:boolean,links:Set<Link>){
    let edge:Link|undefined=start,remaining=193
    while(edge&&remaining>0){
      links.add(edge)
      edge=chooseNext(edge,byBus)
      if(edge)remaining-=edge.road.len
    }
  }
  function spawn(at:XY,roads:Road[],parked:Parked[],observers:Box[],initial:boolean){
    if(list.length>=13)return
    const candidates=roads.filter(r=>r.len>35&&r.width>4.4)
      .map(r=>nearest(...at,[r])).filter(s=>s.dist<129)
      .sort((a,b)=>a.dist-b.dist)
    const close=initial?36:80
    const used=new Set<Link>()
    for(const other of list)approach(other.road,other.mesh.name==='bus',used)
    for(let k=0;k<candidates.length*2;k++){
      if(list.length>=13)break
      const snap=candidates[Math.floor(k/2)]
      const dir=k%2===0?1:-1
      const r=snap.road,link=direction(r,dir)
      if(closures?.blocks(link))continue
      if(link.width<1||used.has(link))continue
      const transit=r.major&&serial%4===0&&through(link,true)
      const seed=((id*17+serial*73)%1811)/1811
      const pier=isPierFront(r)
      const model=pier&&dir===1&&serial%3===0?'taxi':streetModel(seed,r.width>=6.1)
      const spec=bodies[model]
      const length=transit?5.52:spec.length*.5
      const width=transit?1.24:spec.width*.5
      if(!through(link,transit))continue
      const after=chooseNext(link,transit)
      if(!after)continue
      const intent=new Set<Link>()
      approach(link,transit,intent)
      if(Array.from(intent).some(trace=>used.has(trace)))continue
      const pos=dir===1?snap.t:r.len-snap.t
      let found=-1
      for(const off of [-(close+6+rand()*31),close+14+rand()*22,0,42,-42,-103,107]){
        const t=Math.max(9,Math.min(r.len-12,pos+off))
        const p=lane(link,t),d=distance(at,p)
        if(d<close||d>135||!onLand(...p))continue
        if(parked.some(q=>overlaps(p,link.yaw,length+.08,width+.018,parkedBox(q))))continue
        if(list.some(a=>distance(a.p,p)<(a.road.road.name===r.name?36:21)))continue
        // Pedestrians along the pier can be close to a lane without occupying it.
        if(observers.some(q=>distance(q.p,p)<11&&(!pier||q.reason!=='Pedestrian'||
          overlaps(p,link.yaw,length+11,width+1.5,q))))continue
        found=t;break
      }
      if(found<0)continue
      const speed=transit?6.1:7.05+rand()*3.6
      const mesh=motors.make(transit?'bus':model,streetColor(model,seed),true,true,(serial+id)%8)
      shadow(mesh,transit?4.04:spec.width*1.81,transit?14.8:spec.length*1.51)
      mesh.getObjectByName('coachwork')!.castShadow=true
      const driver=figure(-1-serial%7)
      if(transit)driver.root.position.set(.536,.727,4.59)
      else driver.root.position.set(...driverOffset(model))
      mesh.add(driver.root)
      const p=lane(link,found)
      poseRoad(mesh,...p,link.yaw)
      root.add(mesh)
      list.push({priority:serial,backUntil:0,holdUntil:0,road:link,t:found,p,angle:link.yaw,mesh,speed,target:speed,width,length,after,turn:curveWidth(link,after),person:driver,reason:'Traffic',spin:0,waiting:0})
      for(const trace of intent)used.add(trace)
      serial++
    }
  }
  let nextReview=0
  const holds=new Map<Car,number>()
  // Allocate the next stretch of pavement in one consistent order. A car
  // already crossing the player's lane goes first. Cars waiting for the
  // crossing must not simultaneously reserve the very same intersection.
  function reserve(time:number,player:Box[]){
    if(time<nextReview)return
    nextReview=time+.15
    holds.clear()
    const queue=list.map(car=>{
      const path:Box[]=[car]
      for(let m=1.6;m<=20;m+=1.6){
        const s=sample(car,car.t+m)
        path.push({p:s.p,angle:s.yaw,width:car.width+.062,length:car.length+.14,reason:car.reason})
      }
      const occupy=player.some(q=>overlaps(car.p,car.angle,car.length+.4,car.width+.15,q))
      return {car,path,occupy,order:car.priority}
    })
    queue.sort((a,b)=>Number(b.occupy)-Number(a.occupy)||a.order-b.order)
    const reserved:{path:Box[];owner?:Car}[]=[]
    if(player.length)reserved.push({path:player})
    for(const {car,path,occupy} of queue){
      if(car.waiting>.8&&car.stoppedFor!=='Merge'){
        reserved.push({owner:car,path:[car]})
        continue
      }
      let free=path.length
      for(const other of reserved){
        const owner=other.owner
        if(owner){
          if(distance(owner.p,car.p)>39)continue
          if(Math.cos(car.angle-owner.angle)>.917&&Math.cos(path[6].angle-other.path[Math.min(6,other.path.length-1)].angle)>.91)continue
          if(overlaps(car.p,car.angle,car.length+.17,car.width+.06,owner))continue
        }else if(occupy||distance(car.p,player[0].p)>59)continue
        let shared=false
        for(const b of other.path)if(overlaps(car.p,car.angle,car.length+.23,car.width+.125,b)){
          shared=true;break
        }
        if(shared)continue
        outer: for(let m=1;m<free;m++){
          const a=path[m]
          for(const b of other.path){
            if(overlaps(a.p,a.angle,a.length+.3,a.width+.1,b)){
              free=m
              break outer
            }
          }
        }
      }
      if(free<path.length){
        const meters=free*1.6-5.15
        const speed=Math.sqrt(Math.max(0,meters)*9.48)
        holds.set(car,speed)
        reserved.push({owner:car,path:path.slice(0,Math.max(1,free-2))})
      }else reserved.push({owner:car,path})
    }
  }
  function tick(dt:number,time:number,at:XY,roads:Road[],parked:Parked[],others:Box[],rightOfWay:Box[]=[]){
    if(time>=spawnAt){
      spawn(at,roads,parked,others,spawnAt<0)
      spawnAt=time+.52
    }
    reserve(time,rightOfWay)
    for(let i=list.length-1;i>=0;i--){
      const v=list[i],d=distance(v.p,at)
      if(d>164||v.waiting>7&&d>61){
        remove(v);continue
      }
      if(v.motion){
        v.waiting+=dt
        v.stoppedFor='Collision'
        v.speed=Math.hypot(v.motion.vx,v.motion.vz)
        poseRoad(v.mesh,...v.p,v.angle)
        wheelPose(v.mesh,0,v.spin+(v.motion.travel??0),true,false,time)
        struckCar(v.mesh,v.motion,time)
        continue
      }
      if(closures&&v.after&&closures.blocks(v.after)){
        v.after=chooseNext(v.road,v.mesh.name==='bus')
        v.turn=curveWidth(v.road,v.after)
      }
      const left=v.road.road.len-v.t
      const bend=v.after?Math.abs(angleBetween(v.road.yaw,v.after.yaw)):0
      let desired=v.after?bend>.54&&left<14?4.89:v.target:Math.min(v.target,Math.max(0,(left-5)*.66))
      v.stoppedFor=desired<.3?"end":""
      if(closures){
        const gap=closures.ahead(v.road,v.t)-v.length-1.35
        if(gap<19){desired=Math.min(desired,Math.sqrt(6.4*Math.max(0,gap)));v.stoppedFor='Debris'}
      }
      if(holds.has(v)){desired=Math.min(desired,holds.get(v)!);v.stoppedFor="Merge"}
      const test=sample(v,v.t+Math.min(v.speed*dt+.13,1.42))
      // Keep a braking gap. The close comparison uses the next heading too,
      // so a turning car will wait for people already in a crosswalk.
      const ahead=offset(v.p,v.angle,2.2+.32*v.speed,0)
      let blocked:Box|undefined
      const response=(o:Box)=>{
        if(o===v||Math.abs(v.p[0]-o.p[0])>25||Math.abs(v.p[1]-o.p[1])>25)return
        const clearing=(test.p[0]-o.p[0])**2+(test.p[1]-o.p[1])**2>(v.p[0]-o.p[0])**2+(v.p[1]-o.p[1])**2
        if(clearing&&!overlaps(test.p,test.yaw,v.length,v.width,o))return
        const gap=clearing?0:v.waiting>.5?.03:.29
        if(overlaps(test.p,test.yaw,v.length+gap,v.width+.046,o)){desired=0;v.speed=0;blocked=o;v.stoppedFor=o.reason}
        else if(!clearing&&overlaps(ahead,v.angle,v.length+1+v.speed*.31,v.width+.18,o))desired=Math.min(desired,1.95)
      }
      for(const o of list)response(o)
      for(const o of others)response(o)
      for(const o of parked)if(Math.abs(o.p[0]-v.p[0])<12&&Math.abs(o.p[1]-v.p[1])<12&&overlaps(test.p,test.yaw,v.length,v.width,parkedBox(o))){
        desired=v.speed=0;v.stoppedFor="parked"
      }
      // When two vehicles meet obliquely, the one approaching the
      // crossing can give the other room. Back along the previous track
      // only with a clear rear bumper, then yield until the turn finishes.
      if(blocked&&v.waiting>1.07&&time>=v.holdUntil&&v.t>.37){
        const angle=Math.cos(blocked.angle-v.angle)
        const onPath=rightOfWay.slice(0,5).some(q=>overlaps(v.p,v.angle,v.length+.14,v.width+.19,q))
        const other=list.find(obj=>obj===blocked)
        const yieldBy=(car:Car)=>{
          if(time<car.holdUntil||car.t<.4)return
          car.backUntil=time+1.98
          car.holdUntil=time+4.66
        }
        if(blocked===others[0]&&onPath&&angle<.943)yieldBy(v)
        if(other&&angle<.85&&other.waiting>.68){
          // Back the waiting vehicle out of a crossing if the driver
          // who has to go first is trapped in the middle of the turn.
          if(other.stoppedFor==='Merge'||other.priority>v.priority)yieldBy(other)
          else yieldBy(v)
        }
      }
      if(time<v.holdUntil)desired=v.speed=0
      v.speed+=Math.max(-7*dt,Math.min(2.4*dt,desired-v.speed))
      v.waiting=v.speed<.3?v.waiting+dt:0
      let moved=v.speed*dt
      if(time<v.backUntil&&v.t>.31){
        const delta=Math.min(1.86*dt,v.t-.27)
        const back=sample(v,v.t-delta)
        const unsafe=(o:Box)=>v!==o&&overlaps(back.p,back.yaw,v.length,v.width,o)
        if(!list.some(unsafe)&&!others.some(unsafe)&&!parked.some(o=>unsafe(parkedBox(o))))
          moved=-delta
        else v.backUntil=0
      }
      v.spin+=moved
      v.t+=moved
      if(v.after&&v.t>=v.road.road.len+v.turn){
        v.t-=v.road.road.len
        v.road=v.after
        v.after=chooseNext(v.road,v.mesh.name==='bus')
        v.turn=curveWidth(v.road,v.after)
      }
      const next=sample(v,v.t)
      if(d<66){
        wheelPose(v.mesh,Math.atan(angleBetween(next.yaw,v.angle)*2.65/Math.max(.06,moved)),v.spin,desired<v.speed-.2||v.speed<.3,moved<0,time)
        v.person.root.visible=true
        if(d<32||v.spin<2||v.person.root.userData.posed!==true) {
          v.person.sit(false,0,0,time)
          if(v.person.root.children.length)v.person.root.userData.posed=true
        }
      }else v.person.root.visible=false
      v.p=next.p;v.angle=next.yaw
      poseRoad(v.mesh,...v.p,v.angle)
    }
  }
  function reset(){for(const v of [...list])remove(v);spawnAt=-1}
  return {root,list,tick,reset}
}
