import * as T from 'three'
import {type Incidents} from './city'
import {type ResponsePlan,dispatchTo} from './response-paths'
import {rescueKit} from './rescue-van'
import {makeFigure} from '../figures'
import {ground,distance,type XY} from '../terrain'
import {offset,type District} from '../driving'
import {lane,forward} from '../lanes'
import {overlaps,type Box} from '../clearance'
import {carBox} from '../bumpers'
import {poseRoad} from '../traffic'
import {type motorWorks,wheelPose} from '../vehicles'
import {struckCar} from '../motorpool'
import {driverOffset} from '../lineup'
import {respond} from '../stumble'
import {obstacle} from '../locomotion'

type Motors=ReturnType<typeof motorWorks>
type Shadow=(root:T.Object3D,w:number,l:number)=>void

function crew(route:ResponsePlan,scene:T.Scene,motors:Motors,shadow:Shadow){
  const {start,stop,side,road,call}=route
  const root=new T.Group()
  root.name='Rescue 07'
  const van=motors.make('van',0xbc1718,true,true,5)
  const kit=rescueKit(van)
  const driver=makeFigure(-20),worker=makeFigure(-20)
  driver.root.position.set(...driverOffset('van'))
  van.add(driver.root)
  shadow(van,3.67,8.15);shadow(worker.root,.81,.54)
  worker.root.visible=false
  for(const cone of kit.cones)cone.visible=false
  root.add(van,worker.root,...kit.cones);scene.add(root)
  const truck=carBox(lane(road,start),road.yaw,'van')
  truck.reason='Traffic'
  const officer:Box={p:lane(road,stop),width:.285,length:.26,reason:'Pedestrian',angle:road.yaw}
  const boxes=[truck]
  let t=start,wait=0,walk=0,arrived=false,deployed=false
  function tick(dt:number,time:number,area:District,avoid:Box[],reduce:boolean){
    kit.flash(time,reduce)
    if(!arrived&&!truck.motion){
      const speed=Math.min(7.86,Math.sqrt(2*3.92*(stop-t)))
      const next=lane(road,Math.min(stop,t+speed*dt+Math.max(.66,speed*.39)))
      truck.speed=avoid.some(o=>overlaps(next,truck.angle,truck.length+.41,truck.width+.11,o))?0:speed
      t=Math.min(stop,t+dt*truck.speed)
      truck.p=lane(road,t)
      if(t>=stop-.012){arrived=true;truck.speed=0}
    }
    poseRoad(van,...truck.p,truck.angle)
    wheelPose(van,0,t-start+(truck.motion?.travel??0),!truck.speed,false,time)
    if(truck.motion)struckCar(van,truck.motion,time)
    driver.sit(false,0,0,time)
    if(!arrived)return
    wait+=dt
    if(!deployed&&wait>.36&&!truck.motion){
      const p=offset(truck.p,truck.angle,-.77,1.51*side)
      if(obstacle(p,area)||avoid.some(o=>overlaps(p,truck.angle,.36,.36,o)))return
      officer.p=p;boxes.push(officer);deployed=true
      worker.root.visible=true
    }
    if(!deployed)return
    if(officer.yielded){
      if(respond(worker,officer.p,officer.angle,officer.yielded,dt,time,area,avoid[0],(x,z)=>ground(x,z)+.081)){
        officer.yielded=undefined;walk=route.walk
      }
      return
    }
    const next=offset(officer.p,road.yaw,dt*1.43,0)
    const moving=walk<route.walk&&!obstacle(next,area)&&!overlaps(next,road.yaw,.33,.29,truck)&&
      !avoid.some(o=>overlaps(next,road.yaw,.34,.32,o))
    if(moving){walk+=dt*1.43;officer.p=next}
    const goal=moving?road.yaw:forward(officer.p,call.at)
    const d=goal-officer.angle
    officer.angle+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-dt*5.1))
    const {road:r,dir}=road
    const atEdge=Math.abs((officer.p[0]-r.a[0])*r.dz-(officer.p[1]-r.a[1])*r.dx)>r.width
    worker.root.position.set(officer.p[0],ground(...officer.p)+(atEdge?.178:.081),officer.p[1])
    worker.root.rotation.y=officer.angle
    if(!moving&&Math.sin(time*.95)>.1)worker.hail(time,Math.max(0,Math.sin(time*.95)-.1))
    else worker.step(moving?walk*4.11:time,moving)
    for(let i=0;i<kit.cones.length;i++){
      const cone=kit.cones[i]
      if(truck.motion||cone.visible||walk<.42+i*1.08)continue
      const p=offset(lane(road,stop),road.yaw,i*1.08-.48,side*1.24)
      if(obstacle(p,area)||avoid.some(o=>overlaps(p,road.yaw,.3,.3,o)))continue
      cone.position.set(p[0],ground(...p)+(road.width+1.24*side>r.width?.18:.08),p[1])
      cone.rotation.y=road.yaw+.03*dir*i
      cone.visible=true
    }
  }
  return {tick,boxes,call,truck,get phase(){return deployed?'on scene':arrived?'arriving':'en route'},dispose(){
    root.removeFromParent();driver.dispose();worker.dispose();kit.dispose();motors.release(van)
  }}
}

// Only the nearest incident gets a simulated crew. It uses the same road
// and collision data as traffic, with no timers running across the city.
export function responders(city:Incidents,scene:T.Scene,motors:Motors,shadow:Shadow){
  let team:ReturnType<typeof crew>|undefined
  let review=0
  const empty:Box[]=[]
  function reset(){team?.dispose();team=undefined;review=0}
  return {reset,get boxes(){return team?.boxes??empty},get phase(){return team?.phase??''},
    tick(dt:number,time:number,area:District,avoid:Box[],reduced:boolean){
      const at=avoid[0].p
      if(team&&distance(team.truck.p,at)>149)reset()
      if(!team&&time>=review){
        review=time+2.45
        const call=city.nearest(at,109)
        if(!call)return
        const plan=dispatchTo(call,city,area,at,avoid)
        if(plan)team=crew(plan,scene,motors,shadow)
      }
      team?.tick(dt,time,area,avoid,reduced)
    }}
}
