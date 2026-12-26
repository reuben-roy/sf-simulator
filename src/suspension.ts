import type { District, VehicleState } from './driving'
import {ground, junction, type Road, type XY} from './terrain'
import {forecourtY,fuelAt} from './fuel'
import {apronHeight,backOfWalk} from './pathways'
import {bodies,type Body} from './lineup'

export const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v))
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export const toward=(a:number,b:number,f:number)=>a+clamp(b-a,-f,f)

export type Wheel={
  x:number;z:number;y:number;travel:number;load:number
  rubber:number;traction:number;pitch:number
  longitudinal:number;slide:number;slip:number;angle:number;roll:number
}
export type Suspension={
  wheels:Wheel[]
  level:number;rise:number;pitch:number;roll:number;pitchRate:number;rollRate:number
  roadPitch:number;roadRoll:number;roadHeight:number
  curb:number;bump:number;inAir:number
}
export type Surface={h:number;step:number;grip:number;road:boolean}
export type Pavement={r:Road;start:number;end:number}

// Only scan streets within reach of a wheel during this frame. At a
// junction, the union of paved areas matters more than the nearest road.
export function underfoot(area:District,p:XY,reach=14){
  const pieces:Pavement[]=[]
  for(const r of area.roads){
    const dx=p[0]-r.a[0],dz=p[1]-r.a[1]
    if(Math.abs(dx)>r.len+reach+r.width||Math.abs(dz)>r.len+reach+r.width)continue
    const t=clamp(dx*r.dx+dz*r.dz,0,r.len)
    if((dx-t*r.dx)**2+(dz-t*r.dz)**2>(reach+r.width)**2)continue
    pieces.push({r,start:junction(r.a)?7.2:0,end:r.len-(junction(r.b)?7.2:0)})
  }
  return pieces
}

export function surfaceAt(x:number,z:number,near:Pavement[],radius:number):Surface{
  const filling=fuelAt(x,z,.52)
  if(filling)return {h:forecourtY(x,z,filling)+.012,step:0,grip:.96,road:true}
  const y=ground(x,z)
  let gap=Infinity,walk=-Infinity
  for(const {r,start,end} of near){
    const dx=x-r.a[0],dz=z-r.a[1]
    const t=dx*r.dx+dz*r.dz
    const side=Math.abs(dx*r.dz-dz*r.dx)-r.width
    const edge=Math.max(-t,t-r.len)
    const asphalt=Math.max(side,edge)
    if(asphalt<gap)gap=asphalt
    if(gap<-.33)return {h:y+.071,step:0,grip:1,road:true}
    if(start>=end||side>backOfWalk+1.6)continue
    // A tire meets a step before its centre passes over the edge.
    const d=Math.max(0,-side,start-t,t-end)
    const lip=apronHeight(Math.max(0,side))-.071
    if(d<=radius)walk=Math.max(walk,lip+Math.sqrt(Math.max(0,radius*radius-d*d))-radius)
  }
  const paved=gap<=.043
  if(gap<-.24)walk=Math.min(walk,Math.max(0,(gap+.33)*.75))
  if(paved||walk>=-.007){
    const step=Math.max(0,walk)
    return {h:y+.071+step,step,grip:step>.069?.81:1,road:paved}
  }
  const lift=Number.isFinite(walk)?walk:-.084
  const gravel=.009*Math.sin(x*4.7+z*.11)*Math.cos(z*3.55)
  return {h:y+.071+lift+gravel,step:0,grip:.55,road:false}
}

export function corners(body:Body){
  const {track,front,rear}=bodies[body]
  return [front,rear].flatMap(z=>[track,-track].map(x=>({x,z,y:0,travel:0,load:1,
    rubber:0,traction:1,pitch:0,longitudinal:0,slide:0,slip:0,angle:0,roll:0})))
}

function sample(v:VehicleState,wheels:Wheel[],near:Pavement[],radius:number,dt:number){
  const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
  let maxBump=0,curb=0
  for(const w of wheels){
    const x=v.p[0]+c*w.x+s*w.z,z=v.p[1]-s*w.x+c*w.z
    const t=surfaceAt(x,z,near,radius)
    const rise=t.step-w.rubber
    if(dt)maxBump=Math.max(maxBump,Math.abs(rise)/dt)
    w.pitch=dt?(t.h-w.y)/dt:0
    w.y=t.h
    w.rubber=t.step
    w.traction=t.grip
    if(t.step>.062)curb++
  }
  return {maxBump,curb}
}

// The bump stops can lift the chassis, but must never pull it down over a crest.
function stopCompression(v:VehicleState,q:Suspension){
  const compression=.146
  let lift=Math.max(0,ground(...v.p)-q.level-compression)
  for(const w of q.wheels){
    w.travel=w.y-(q.level+w.z*q.pitch+w.x*q.roll)
    lift=Math.max(lift,w.travel-compression)
  }
  q.level+=lift
  for(const w of q.wheels)w.travel=Math.max(-.139,w.travel-lift)
}

function tilt(value:number,change:number,grade:number,limit:number){
  return clamp(value+change,Math.min(-limit,grade,value),Math.max(limit,grade,value))
}

// Coordinates fixed in the car. Positive pitch raises the nose. Positive
// roll raises the driver's side. Each contact supports its static load,
// with no downwards pull when a wheel loses contact.
export function suspension(v:VehicleState,body:Body,near:Pavement[]):Suspension{
  const spec=bodies[body],wheels=corners(body)
  const {curb}=sample(v,wheels,near,spec.radius,0)
  const [a,b,c,d]=wheels
  const f=(a.y+b.y)*.5,r=(c.y+d.y)*.5
  const pitch=(f-r)/(spec.front-spec.rear)
  const roll=(a.y-b.y+c.y-d.y)/4/spec.track
  const level=f-pitch*spec.front
  const q={wheels,level,rise:v.speed*pitch,roll,pitch,pitchRate:0,rollRate:0,roadPitch:pitch,roadRoll:roll,
    roadHeight:level,curb,bump:0,inAir:0}
  stopCompression(v,q)
  return q
}

export function springs(v:VehicleState,q:Suspension,body:Body,dt:number,near:Pavement[],ax:number,ay:number){
  const spec=bodies[body],span=spec.front-spec.rear,t=spec.track
  const {maxBump,curb}=sample(v,q.wheels,near,spec.radius,dt)
  q.curb=curb
  const [a,b,c,d]=q.wheels
  const f=(a.y+b.y)*.5,r=(c.y+d.y)*.5
  q.roadPitch=(f-r)/span
  q.roadRoll=(a.y-b.y+c.y-d.y)*.25/t
  q.roadHeight=f-q.roadPitch*spec.front
  const high=clamp((spec.height-1.41)/.69,0,1)
  const k=176-42*high
  const damping=17.5-2.2*high
  const frontShare=-spec.rear/span
  q.level+=q.rise*dt
  let vertical=-9.81,fore=0,side=0,support=0
  for(const wheel of q.wheels){
    const {x,z}=wheel
    const weight=.5*(z>0?frontShare:1-frontShare)
    const drop=wheel.y-(q.level+z*q.pitch+x*q.roll)
    // Bound damper speed relative to the chassis. Both can climb faster than the damper.
    const relative=wheel.pitch-(q.rise+z*q.pitchRate+x*q.rollRate)
    const rate=clamp(relative,-1.75,1.48)
    const force=clamp(9.81+drop*k+rate*damping+Math.max(0,drop-.098)*711,0,84)
    wheel.load=force/9.81
    if(force>.65)support++
    vertical+=force*weight
    fore+=force*weight*z
    side+=force*weight*x
  }
  q.inAir=support===0?q.inAir+dt:0
  const leverage=(.425+high*.17)
  q.rise+=vertical*dt
  q.pitchRate+=((fore+leverage*ax)*4.12/(span*span)-1.6*q.pitchRate)*dt
  q.rollRate+=((side+leverage*ay)/(t*t)-2.55*q.rollRate)*dt
  q.pitch=tilt(q.pitch,q.pitchRate*dt,q.roadPitch,.58)
  q.roll=tilt(q.roll,q.rollRate*dt,q.roadRoll,.54)
  stopCompression(v,q)
  q.bump=Math.max(q.bump*Math.exp(-dt*13),Math.min(1,Math.max(0,maxBump-.37)*.28))
  v.pitch=q.pitch-q.roadPitch
  v.roll=q.roll-q.roadRoll
  return maxBump
}
