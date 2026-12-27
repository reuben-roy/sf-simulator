import * as T from 'three'
import {roadMotion} from './motorpool'
import {chaseFrame,trafficLift} from './car-camera'
import {cockpit,seat} from './cockpit'
import {cycle,saddleEye} from './cycle'
import type {Finishes} from './workshop'
import {type motorWorks,wheelPose} from './vehicles'
import {bikeMount} from './balance'
import {angleDiff,offset,type District,type VehicleState} from './driving'
import {ground} from './terrain'
import {collides} from './buildings'
import {insideLandmark} from './landmarks'
import {makeFigure} from './figures'
import {clock} from './world'
import {activeTint,activeBody,bodies,driverOffset} from './lineup'

export function garage(id:number,works:ReturnType<typeof motorWorks>,palette:Finishes) {
  const root=new T.Group()
  const color=activeTint(id)
  let kind=activeBody(id)
  let car=works.make(kind,color,true,true,id%8)
  const bike=cycle(palette,id)
  let cabin=cockpit(palette,color,id,kind)
  const pilot=makeFigure(id)
  pilot.root.position.set(.379,.025,-.081)
  root.add(car,bike.root,cabin.root,pilot.root)
  function fitCabin(){
    const [x,y,z]=driverOffset(kind)
    cabin.root.position.set(x-.379,y+.034,z+.056)
  }
  fitCabin()
  const head=new T.Object3D()
  const counter=new T.Quaternion(),axle=new T.Vector3(0,0,1)
  root.add(head)
  let chase=0,variant=-1,cameraReach=0,rush=0,lift=0
  function pose(v:VehicleState,occupied:boolean,eyes:boolean,time:number,wet:boolean,street:string,goal:string,now:number,turn:string,radio:boolean,area:District){
    const next=v.rental?.seed??-1
    if(next!==variant&&v.mode==='car'){
      variant=next
      const tint=activeTint(id,v.rental)
      works.release(car)
      car.removeFromParent()
      cabin.destroy()
      kind=activeBody(id,v.rental)
      car=works.make(kind,tint,true,true,variant>0?Math.floor(variant*3447)%8:id%8)
      cabin=cockpit(palette,tint,id,kind)
      fitCabin()
      root.add(car,cabin.root)
    }
    const bicycle=v.mode==='bike'
    const [x,z]=v.p
    const q=v.guided?undefined:v.gearbox
    if(bicycle){
      const pose=bikeMount(v,area)
      root.position.set(x,pose.height,z)
      root.rotation.set(pose.pitch,v.yaw,pose.roll,'YXZ')
    }else if(q){
      const spring=q.spring
      root.position.set(x,spring.level+.007,z)
      root.rotation.set(-Math.atan(spring.pitch),v.yaw,Math.atan(spring.roll),'YXZ')
    }else{
      const front=ground(...offset(v.p,v.yaw,1.34,0))
      const back=ground(...offset(v.p,v.yaw,-1.34,0))
      const left=ground(...offset(v.p,v.yaw,0,-.83))
      const right=ground(...offset(v.p,v.yaw,0,.83))
      root.position.set(x,(front+back)*.5+.082,z)
      root.rotation.set(-Math.atan((front-back)/2.68)-v.pitch,v.yaw,Math.atan((left-right)/1.66)+v.roll,'YXZ')
    }
    car.visible=!bicycle&&(!occupied||!eyes)
    bike.root.visible=bicycle
    cabin.root.visible=!bicycle&&occupied&&eyes
    pilot.root.visible=occupied&&!eyes
    if(pilot.root.visible) {
      if(bicycle)pilot.root.position.set(0,.406,-.249)
      else pilot.root.position.set(...driverOffset(kind))
      pilot.sit(bicycle,v.steer,v.spin,time)
    }
    if(bicycle)bike.animate(v,eyes&&occupied,now)
    else if(car.visible){
      wheelPose(car,v.steer,v.spin,occupied&&((q?.braking??0)>.12||v.pitch<-.004||Math.abs(v.speed)<.05),v.speed<-.1,time)
      roadMotion(car,q)
    }
    if(cabin.root.visible)cabin.animate(v,time,wet,street,goal,clock(now),turn,radio,now)
    root.updateMatrixWorld()
  }
  function view(v:VehicleState,camera:T.PerspectiveCamera,eyes:boolean,pan:number,tilt:number,dt:number,entered:boolean,area:District,zoom=0,reduced=false){
    const bicycle=v.mode==='bike'
    const [x,z]=v.p
    const speed=Math.abs(v.speed)
    if(eyes){
      head.position.set(...(bicycle?saddleEye:seat))
      if(!bicycle)head.position.add(cabin.root.position)
      head.position.x+=v.roll*(bicycle?.28:-.13)
      const q=v.guided?undefined:v.gearbox
      if(q){
        const hit=q.shake
        head.position.x-=q.ay*.0051+Math.sin(q.time*51)*.022*hit
        head.position.z-=q.ax*.0064+Math.sin(q.time*39)*.061*hit
        head.position.y+=Math.sin(q.time*47)*(.034*hit+.013*q.spring.bump)-q.spring.rise*.011
      }
      head.position.y+=Math.sin(v.spin*(bicycle?2.65:4.1))*(bicycle?.012:.002)*Math.min(1,speed*.35)
      head.rotation.set(-(bicycle?.173:.132)-tilt,Math.PI+pan,bicycle?0:v.roll*-.21,'YXZ')
      if(bicycle)head.quaternion.premultiply(counter.setFromAxisAngle(axle,-v.roll*.86))
      head.getWorldPosition(camera.position)
      head.getWorldQuaternion(camera.quaternion)
      cameraReach=rush=lift=0;chase=v.yaw
    }else{
      const slip=v.gearbox?Math.atan2(v.gearbox.side,Math.max(3,v.speed)):0
      if(entered||!cameraReach)chase=v.yaw
      const follow=v.yaw+slip*.499
      chase+=angleDiff(follow,chase)*(1-Math.exp(-dt*6.38))
      const angle=pan+chase
      const size=bodies[kind]
      const high=bicycle?0:Math.max(0,size.height-1.56)
      // Keep the rear axle in frame as the lens opens up. The high view
      // returns for parking, reversing and looking around a blind corner.
      const moving=T.MathUtils.smoothstep(v.speed,3.7,19.5)
      const forward=1-T.MathUtils.smoothstep(Math.abs(pan),.26,1.56)
      if(reduced||bicycle||entered)rush=0
      else rush+=(moving*forward-rush)*(1-Math.exp(-dt*3.9))
      const {back,height:eye,aim,fov:baseFov,low}=chaseFrame(v,kind,camera.aspect,pan,zoom,rush,reduced)
      let reach=back
      for(let d=.62;d<back+.4;d+=.28){
        const q=offset(v.p,angle,-d,0)
        if(insideLandmark(...q)||collides(area.houses,...q)){
          reach=Math.max(.45,d-.51)
          break
        }
      }
      if(!cameraReach||cameraReach>reach||entered)cameraReach=reach
      else cameraReach+=(reach-cameraReach)*(1-Math.exp(-dt*6.1))
      const cover=low>0?trafficLift(v.p,angle,cameraReach,area):0
      lift+= (cover-lift)*(1-Math.exp(-dt*(cover>lift?14:4)))
      const fov=baseFov+low*lift*8
      if(Math.abs(camera.fov-fov)>.015){camera.fov=fov;camera.updateProjectionMatrix()}
      const p=offset(v.p,angle,-cameraReach,0)
      const clear=1-cameraReach/back
      const base=Math.max(root.position.y,ground(...p))
      const raised=bicycle?2.41:2.79+high*1.23
      const height=base+T.MathUtils.lerp(eye+low*lift*1.37+Math.sin(tilt)*3.55,raised+1.48,clear)

      camera.position.set(p[0],Math.max(ground(...p)+.59,height),p[1])
      const k=v.guided?undefined:v.gearbox
      const time=k?.time??0
      const jitter=k?k.shake*.13+k.spring.bump*.028:0
      camera.position.x+=Math.sin(time*59)*jitter
      camera.position.z+=Math.sin(time*48)*jitter
      camera.position.y+=Math.sin(time*35)*jitter
      const a=x+Math.sin(angle)*3.7*(1-clear),b=z+Math.cos(angle)*3.7*(1-clear)
      const target=ground(a,b)+.084
      const ahead=k?Math.min(1,speed*.084):0
      const y=root.position.y+Math.min(.61,Math.max(-.62,target-root.position.y))*.68*ahead
      camera.lookAt(a,y+aim,b)
      if(k)camera.rotateZ(k.spring.roll*.202+Math.sin(time*38)*k.shake*.028)
    }
  }
  return {root,pose,view,get cabin(){return cabin},get car(){return car},destroy(){works.release(car);pilot.dispose();bike.destroy();cabin.destroy();root.removeFromParent()}}
}
