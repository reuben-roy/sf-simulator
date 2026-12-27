import type {StreetImpact} from './claims'
import {bodies,type Body} from './lineup'
import type {VehicleState,DriveInput,District} from './driving'
import {carBox,deepest,obstacles,driftAfterContact,type Boundary} from './bumpers'
import {freshImpact,type Impact,resolveContact,adjustVelocity,mass} from './impact'
import {underfoot,suspension,springs,mix,clamp,toward,type Pavement,type Suspension} from './suspension'

type Four=[number,number,number,number]
export type CarState={
  contacts:StreetImpact[]
  body:Body;elapsed:number;time:number;side:number;omega:number;pressure:number;gas:number;braking:number
  straightYaw?:number
  hand:number;rpm:number;gear:number;shift:number;cut:number;ax:number;ay:number
  spring:Suspension;impact:Impact;shake:number;scuff:number;skid:number;cool:number
  windshield:number;bumpId:number;bumpCooldown:number;bumpStrength:number;dents:Four
}
type Setup={
  power:number;limit:number;layout:number;tires:number
}
// power is peak tractive acceleration in m/s². Layout is the front
// fraction of the driving torque. All dimensions for the tire centres
// come from the corresponding body, including axle overhang.
const setup:Record<Body,Setup>={
  sedan:{power:4.16,limit:33,layout:0,tires:.924},
  fit:{power:4.79,limit:32,layout:1,tires:.944},
  hatch:{power:5.43,limit:36,layout:1,tires:.995},
  cuv:{power:5.1,limit:36,layout:.63,tires:.96},
  hybrid:{power:5.54,limit:36,layout:1,tires:.986},
  wagon:{power:4.32,limit:34,layout:0,tires:.91},
  electric:{power:8.42,limit:41,layout:.43,tires:1.087},
  suv:{power:5.21,limit:35,layout:.4,tires:.927},
  pickup:{power:5.56,limit:35,layout:.22,tires:.931},
  taxi:{power:5.17,limit:35,layout:0,tires:.961},
  minivan:{power:4.49,limit:32,layout:1,tires:.935},
  van:{power:4.03,limit:31,layout:0,tires:.896},
  camper:{power:3.74,limit:29,layout:0,tires:.872},
  truck:{power:3.12,limit:26,layout:0,tires:.846}
}
export function runningGear(v:VehicleState,road:Pavement[]):CarState{
  const body=v.body??'hybrid'
  const spring=suspension(v,body,road)
  for(const w of spring.wheels)w.roll=v.spin
  return {body,contacts:[],elapsed:0,time:0,side:0,omega:0,pressure:0,gas:0,braking:0,
    hand:0,rpm:850,gear:1,shift:0,cut:0,ax:0,ay:0,spring,
    impact:freshImpact(),shake:0,scuff:0,skid:0,cool:0,windshield:0,bumpId:0,bumpCooldown:0,bumpStrength:0,dents:[0,0,0,0]}
}
export const speedOf=(v:VehicleState)=>Math.hypot(v.speed,v.gearbox?.side||0)
export const parkedSafe=(v:VehicleState)=>speedOf(v)<.4&&Math.abs(v.gearbox?.omega||0)<.27
export function setOnRoad(v:VehicleState,area:District){
  if(v.mode!=='car')return
  const had=v.gearbox
  const q=runningGear(v,underfoot(area,v.p))
  if(had){q.contacts=had.contacts;q.dents=had.dents;q.windshield=had.windshield;q.impact=had.impact;q.bumpId=had.bumpId}
  v.gearbox=q
}
function control(v:VehicleState,q:CarState,input:DriveInput,near:Boundary[],dt:number){
  const speed=Math.abs(v.speed)
  const spec=bodies[q.body]
  const wheelbase=spec.front-spec.rear
  const turn=clamp(input.turn,-1,1)
  const keyDown=Math.abs(turn)>.045
  const recenter=!keyDown||turn*q.pressure<0
  // Take up the first part of the rack quickly at road speed, then
  // ease into lock. Releasing must unwind faster than a held turn.
  const rolling=clamp((v.speed-6)/10,0,1)*(1-q.hand)
  const rate=recenter?14+8*rolling:4.36+rolling*(3.1-4*Math.abs(q.pressure))
  q.pressure=toward(q.pressure,turn,dt*rate)
  // A tap makes a lane correction. Full lock is available in a car
  // park, with the requested lateral force taking over at road speed.
  const gain=clamp((speed-3.5)/11,0,1)
  const manual=q.pressure*mix(.78+.22*Math.abs(q.pressure),1,gain*.5)
  // A fixed minimum steering angle overdrives the front tires on fast
  // bends, especially with short wheelbases. Ease it out above city speed.
  const highSpeed=clamp((speed-14)/15,0,1)
  const street=clamp((v.speed-3.5)/4,0,1)*(1-q.hand)
  const steering=mix(8.7,16.5,street*(1-.74*highSpeed))
  const command=.618/(1+speed*speed/(wheelbase*steering))+.059*(1-(input.wet?.48:.39)*highSpeed)
  const drift=Math.atan2(q.side,Math.max(speed,3.5))
  const aligning=recenter?.055*street:0
  const rescue=v.speed>3?clamp(drift*.42-q.omega*(.027+aligning),-.24,.24)*(1-.66*q.hand):0
  let desired=clamp(command*manual+rescue,-.654,.654)
  // Limit the angle between a front tire and its direction of travel.
  // Once the tire is saturated, adding steering mostly scrubs rubber.
  // As the axle follows the curve, the driver gets more steering lock.
  if(street>0&&!recenter&&desired*manual>0){
    const direction=Math.sign(desired)
    const frontSide=direction*(q.side+spec.front*q.omega)
    const limit=Math.atan2(Math.max(0,frontSide),speed)+.091
    desired=direction*mix(Math.abs(desired),Math.min(Math.abs(desired),limit),street)
  }
  // On a crowned street a small sideways force can keep yawing the
  // car downhill. Trim the wheel by up to 2.6° to hold the driver's
  // heading. Let go immediately on a turn, skid, curb or collision.
  if(!turn&&!q.pressure&&!v.guided&&v.speed>=0&&!input.handbrake&&q.hand<.01&&
    !q.spring.curb&&!q.spring.inAir&&q.cool<=0&&Math.abs(q.omega)<.1&&Math.abs(q.side)<.28){
    q.straightYaw??=v.yaw
    desired+=clamp(Math.sin(q.straightYaw-v.yaw)-q.omega*.18,-.045,.045)
  }else q.straightYaw=undefined
  v.steer=toward(v.steer,desired,dt*(recenter?6.1:2.56))
  let requested=clamp(input.gas,-1,1)
  const stopping=requested*v.speed<-.16
  let brake=input.brake||stopping
  // Assist can brake while coasting, in reverse or forward. Applying power
  // manually overrides it, so the driver can still control the vehicle.
  if(speed>.16&&(v.guided||Math.abs(requested)<.06)){
    const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
    for(const o of near)if(o.reason==='Pedestrian'&&!o.yielded){
      const dx=o.p[0]-v.p[0],dz=o.p[1]-v.p[1]
      const f=(dx*s+dz*c)*Math.sign(v.speed)-spec.length*.5-.46
      const l=dx*c-dz*s
      const lateral=q.side*f/Math.max(.6,speed)
      if(f>-.83&&f<.86+speed*speed/(input.wet?11:15.8)&&Math.abs(l-lateral)<spec.width/2+.36){
        brake=true
        requested=0
        break
      }
    }
  }
  // Sustained lock gives the tires priority over engine torque. Ease
  // back onto the gas through the normal throttle ramp on corner exit.
  // Taps, parking, reverse and deliberate handbrake turns keep power.
  if(requested>0&&v.speed>6&&!input.handbrake){
    const hold=clamp((Math.abs(q.pressure)-.45)/.55,0,1)
    const ease=hold*hold*(3-2*hold)*(1-q.hand)*clamp((v.speed-6)/5,0,1)
    requested*=1-ease
  }
  q.gas=toward(q.gas,brake||q.cut>0?0:requested,dt*(brake||!requested?14:5.7))
  q.braking=toward(q.braking,brake?1:0,dt*(brake?15:11))
  q.hand=toward(q.hand,input.handbrake?1:0,dt*11)
  q.shift=Math.max(0,q.shift-dt)
  q.cut=Math.max(0,q.cut-dt)
  const electric=q.body==='electric'
  const limit=setup[q.body].limit
  const up=limit*(.252+.199*(q.gear-1))
  if(v.speed<-.14)q.gear=-1
  else if(q.gear<1)q.gear=1
  else if(electric)q.gear=1
  else if(!q.shift){
    if(speed>up&&q.gear<5){q.gear++;q.shift=.172}
    else if(speed<up-limit*.275&&q.gear>1){q.gear--;q.shift=.13}
  }
  const ratio=electric?157:q.gear===-1?531:Math.min(608,5490/(limit*(.25+.205*(q.gear-1))))
  const rpm=(electric?310:768)+ratio*speed+Math.abs(q.gas)*(q.hand*1785+335)
  q.rpm+= (Math.min(rpm,7240)-q.rpm)*(1-Math.exp(-14*dt))
}

const tick=1/180
export const physicsHz=1/tick

function step(v:VehicleState,q:CarState,input:DriveInput,street:Pavement[],near:Boundary[],dt:number,checkEdge:boolean){
  const spec=bodies[q.body],style=setup[q.body]
  const span=spec.front-spec.rear
  const inertia=(spec.length*spec.length+spec.width*spec.width)*.121
  const m=mass[q.body]
  const speed=Math.abs(v.speed)
  const frontMass=-spec.rear/span
  q.time+=dt
  q.shake*=Math.exp(-dt*5.25)
  q.scuff*=Math.exp(-dt*6.4)
  q.cool-=dt
  q.bumpCooldown-=dt
  v.blocked=Math.max(0,v.blocked-dt)
  if(!v.blocked)v.hit=''
  control(v,q,input,near,dt)
  const spring=q.spring
  const hand=q.hand
  const brake=q.braking
  const grip=style.tires*(input.wet?.748:1.036)
  // Street tires take a set earlier than rally tires on pavement. Blend
  // out at parking speeds and during an intentional handbrake slide.
  const streetBite=clamp((speed-3)/5,0,1)*(1-hand)
  const fast=q.gas>0
  const max=fast?style.limit:7.4
  const tractive=(fast?style.power:3.44)*q.gas*clamp(1.25-.84*speed/max,.19,1)
    *clamp((max-speed)*.39,0,1)*(q.shift>.062?.31:1)*(1-.72*hand)*(1-brake)
  const roll=.18+.215*speed*.001+(.00533*360/m)*v.speed**2
  const engineDrag=(q.body==='electric'?1.45:.6)*(1-Math.abs(q.gas))
  let forward=0,side=0,moment=0,spin=0,slipping=0
  const tangent=Math.tan(v.steer)
  for(const w of spring.wheels){
    const front=w.z>0
    const steer=front?Math.atan(tangent/(1-tangent*w.x/span)):0
    const sn=Math.sin(steer),cs=Math.cos(steer)
    const u=v.speed-q.omega*w.x,l=q.side+q.omega*w.z
    const along=cs*u+sn*l,normal=cs*l-sn*u
    const load=clamp(w.load,0,1.86)
    const pressure=(front?frontMass:1-frontMass)*.5
    const traction=9.81*pressure*grip*load*w.traction
    const power=tractive*(front?style.layout:1-style.layout)*.5
    const howHard=brake*(front?3.76:2.38)+(front?0:hand*4.61)
    const rolling=roll+engineDrag+(1-w.traction)*(speed*.38+.37)
    const resistance=Math.min(pressure*Math.abs(along)/dt,rolling*pressure+howHard)
    const torque=power-Math.sign(along)*resistance
    // At low speed cap slip stiffness to keep static friction stable.
    // The tire builds lateral force over a fraction of a wheel turn.
    const drift=normal/Math.max(2.78,Math.abs(along))
    w.slip+=(drift-w.slip)*(1-Math.exp(-dt*(28+Math.abs(along)*4.78)))
    const wear=Math.abs(w.slip)
    const peak=front?1:1.055-.847*hand
    const bite=streetBite*clamp((w.traction-.7)/.3,0,1)
    const stiffness=front?12.1+9.5*bite:14.1+21*bite
    const corner=-traction*Math.tanh(stiffness*w.slip)*peak*(1-.22*clamp((wear-.169)*2.1,0,1))
    // Combined slip ellipse. More lateral grip must not shorten a
    // straight-line braking distance or unlock a stationary rear tire.
    const circle=Math.sqrt(corner*corner+torque*torque)
    const factor=circle>.0001?Math.min(1,traction/circle):0
    const long=torque*factor
    const across=corner*factor*(1+(input.wet?.43:.28)*bite)
    const a=long*cs-across*sn,b=long*sn+across*cs
    forward+=a;side+=b;moment+=w.z*b-w.x*a
    w.angle=steer
    w.longitudinal=along
    const slide=Math.max(Math.abs(normal)-.087*Math.abs(along),front?0:hand*speed,Math.abs(torque-long)*.77)
    w.slide=clamp(slide/4.54,0,1)*Math.min(1,load)
    slipping=Math.max(slipping,w.slide)
    const ds=along*dt*(front?1:1-hand)
    w.roll+=ds;spin+=ds*.25
  }
  const blend=1-Math.exp(-dt*13)
  q.ax+= (forward-q.ax)*blend
  q.ay+= (side-q.ay)*blend
  q.skid+=(slipping-q.skid)*(1-Math.exp(-dt*13))
  // Gravity acts along the hill. The brake holds the car at rest.
  const slope=-9.81*spring.roadPitch/Math.sqrt(1+spring.roadPitch*spring.roadPitch)
  const hold=clamp(1-speed*2.2,0,1)*(brake>.01||hand>.12||Math.abs(q.gas)<.08?1:0)
  forward+=slope*(1-hold)
  side-=spring.roadRoll*9.81*(1-hold)
  const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
  let f=v.speed+forward*dt,l=q.side+side*dt
  if(brake>.06&&f*v.speed<=0&&Math.abs(q.gas)<.5)f=0
  const drag=1+Math.min(speed,24)*.006
  q.omega=clamp((q.omega+moment*dt/inertia)*Math.exp(-dt*(drag*.317+brake*.69)),-5.28,5.28)
  if(speed<.19&&(brake>.16||Math.abs(q.gas)<.01)&&!q.cut){
    const rate=brake>.1?11:2.21
    f=toward(f,0,rate*dt);l=toward(l,0,rate*dt)
    q.omega=toward(q.omega,0,dt*4.75)
  }
  const dx=(v.speed+f)*.5,dl=(q.side+l)*.5
  const dist=Math.hypot(dx,dl)*dt
  const change=q.omega*dt
  const yaw=v.yaw+change
  v.yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw))
  adjustVelocity(v,q,v.yaw,s*f+c*l,c*f-s*l)
  if(dist>.0000001||Math.abs(change)>.000001){
    const [px,pz]=v.p
    v.p=[px+(s*dx+c*dl)*dt,pz+(c*dx-s*dl)*dt]
    v.spin+=spin
    const box=carBox(v.p,v.yaw,q.body)
    for(let i=0;i<3;i++){
      const impact=deepest(box,near,checkEdge&&i===0)
      if(!impact)break
      resolveContact(v,q,impact)
    }
    const moved=Math.hypot(v.p[0]-px,v.p[1]-pz)
    // Do not bill sub-millimetre solver motion while pushing a wall.
    if(dist>dt*.09&&moved>dt*.09)v.metres+=Math.min(dist,moved)
  }
  const bump=springs(v,spring,q.body,dt,street,q.ax,q.ay)
  if(bump>.62&&q.bumpCooldown<=0){
    q.bumpStrength=Math.min(1,bump*.27)
    q.bumpId++
    q.bumpCooldown=.112
  }
}

// Smaller steps than a tire's contact patch at top speed. Retain partial
// steps so control, spring and impulse dynamics are independent of refresh.
export function steerCar(v:VehicleState,input:DriveInput,area:District,elapsed:number){
  const reach=Math.max(15,speedOf(v)*.33+5)
  const road=underfoot(area,v.p,reach)
  const local=obstacles(area,v.p,reach,Math.max(reach,1+v.speed*v.speed/(input.wet?11:15.8)+6))
  const q=v.gearbox??=runningGear(v,road)
  q.elapsed+=clamp(elapsed,0,.25)
  while(q.elapsed+1e-10>=tick){
    q.elapsed-=tick
    const edge=q.spring.wheels.some(w=>w.rubber>0||w.traction<1)||!road.length
    driftAfterContact(local,tick)
    step(v,q,input,road,local,tick,edge||Math.trunc(q.time*physicsHz)%5===0)
  }
}
