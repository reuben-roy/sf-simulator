import assert from 'node:assert/strict'
import {test} from 'node:test'
import {drive,riding,offset,type DriveInput,type VehicleState,type District} from '../src/driving'
import {speedOf,parkedSafe,setOnRoad} from '../src/handling'
import {carBox,obstacles,readmit,touch,type Boundary} from '../src/bumpers'
import {mass,resolveContact} from '../src/impact'
import {bodies,type Body} from '../src/lineup'
import {movedCars,recoverBody,snapshotCars} from '../src/bodywork'
import {surfaceAt,underfoot} from '../src/suspension'
import {distance,ground,streets,type XY,type Road} from '../src/terrain'
import {impactPcm} from '../src/motor-sound'

const road:Road={a:[2040,2800],b:[2040,3600],dx:0,dz:1,width:200,len:800,major:true,name:'Pier',seed:1}
const street:District={houses:[],parked:[],roads:[road]}
const curb={...street,roads:[{...road,width:5.2}]}
const wall:District={...street,houses:[{x:2040,z:3216,r:64,points:[[1990,3215],[2090,3215],[2090,3218],[1990,3218]]}]}
function car(speed=0,yaw=0,body:Body='hatch',x=0,z=0){
  const v=riding('car',[2040+x,3200+z],yaw)
  v.speed=speed;v.body=body
  return v
}
function run(v:VehicleState,seconds:number,control:Partial<DriveInput>={},area=street,fps=60){
  const input={gas:0,turn:0,brake:false,wet:false,...control}
  const n=Math.round(seconds*fps)
  for(let i=0;i<n;i++)drive(v,input,area,seconds/n)
  return v.gearbox!
}

test('every chassis turns without lateral creep at rest and supports a stable full-stop reversal',()=>{
  for(const body of Object.keys(bodies) as Body[]){
    const v=car(0,0,body)
    const level=run(v,1,{turn:1})
    assert.ok(v.metres<.01&&Math.abs(v.yaw)<.001,body)
    assert.ok(level.spring.wheels.every(w=>Math.abs(w.load-1)<.023))
    run(v,2.5,{gas:1,turn:0})
    assert.ok(v.speed>5&&v.speed<23)
    run(v,4.3,{gas:-1})
    assert.ok(v.speed<-.5&&v.speed>=-8,body+' '+v.speed)
    assert.equal(level.gear,-1)
    run(v,3,{brake:true})
    assert.ok(parkedSafe(v))
  }
})
test('a digital tap is progressive and the same drive plays alike at 24, 60, 90 and 144 Hz',()=>{
  const driveAt=(fps:number)=>{
    const v=car()
    run(v,2,{gas:1},street,fps)
    run(v,.5,{gas:1,turn:1},street,fps)
    run(v,.5,{handbrake:true,turn:1},street,fps)
    run(v,1,{gas:1},street,fps)
    return v
  }
  const base=driveAt(60)
  for(const rate of [24,90,144]){
    const v=driveAt(rate)
    assert.ok(distance(base.p,v.p)<1e-6)
    assert.ok(Math.abs(v.yaw-base.yaw)<1e-6)
  }
  const turn=car(11)
  run(turn,1/60,{turn:1})
  assert.ok(turn.steer>0&&turn.steer<.05)
  run(turn,.72,{})
  assert.ok(Math.abs(turn.steer)<.01)
})
test('wet pavement increases stopping distance and a loaded truck accelerates slower than the electric fastback',()=>{
  const dry=car(16),wet=car(16)
  run(dry,5,{brake:true});run(wet,5,{brake:true,wet:true})
  assert.ok(parkedSafe(dry)&&parkedSafe(wet))
  assert.ok(dry.metres>11&&dry.metres<17)
  assert.ok(wet.metres>dry.metres*1.2)
  const ev=car(0,0,'electric'),truck=car(0,0,'truck')
  run(ev,4,{gas:1});run(truck,4,{gas:1})
  assert.ok(ev.speed>truck.speed*1.45)
  assert.equal(ev.gearbox!.gear,1)
  assert.ok(truck.gearbox!.gear>1)
})
test('street tires limit rear slip through a bend and settle promptly on release',()=>{
  for(const body of Object.keys(bodies) as Body[])for(const wet of [false,true])for(const gas of [.26,1]){
    for(const [speed,driftLimit,minHeading] of [[13.4,.26,18],[21,.37,14],[29.5,.58,12]]){
      const v=car(speed,0,body)
      let worst=0,travel=0
      for(let i=0;i<132;i++){
        const turn=i<72?1:0
        const q=run(v,1/60,{gas:turn?gas:.18,turn,wet})
        // Remove the yaw of the chassis about the rear axle from slip.
        const lateral=Math.abs(q.side+q.omega*bodies[body].rear)
        worst=Math.max(worst,Math.atan2(lateral,Math.max(1,v.speed)))
        if(!turn)travel+=lateral/60
        if(i===71)assert.ok(v.yaw*180/Math.PI>minHeading,body+' lost turn-in')
      }
      const description=body+' '+speed+' m/s '+(wet?'wet':'dry')
      assert.ok(worst<.065,description+' slip '+worst)
      assert.ok(travel<driftLimit,description+' drift '+travel)
    }
  }
})

test('holding gas and steering completes a 25 mph street corner within 20 m in either direction',()=>{
  // Drive to the end of the turn. Measuring rear slip on a short bend
  // alone missed cars that went mostly straight under full power.
  for(const body of Object.keys(bodies) as Body[])for(const wet of [false,true]){
    const reaches=[-1,1].map(turn=>{
      const v=car(11.18,0,body)
      const label=body+' '+(wet?'wet':'dry')+(turn<0?' right':' left')
      let reach=0,frames=0
      while(v.yaw*turn<Math.PI/2&&frames++<180){
        run(v,1/60,{turn,gas:1,wet})
        reach=Math.max(reach,v.p[1]-3200)
      }
      assert.ok(reach<20,label+' ran wide by travelling '+reach+' m forward')
      assert.ok(v.yaw*turn>=Math.PI/2&&turn*(v.p[0]-2040)>7,label+' did not make the turn')
      assert.ok(v.speed>7&&v.speed<12,label+' exit speed '+v.speed)
      const heading=v.yaw
      let slip=0
      for(let i=0;i<60;i++){
        const q=run(v,1/60,{gas:1,wet})
        slip+=Math.abs(q.side+q.omega*bodies[body].rear)/60
      }
      assert.ok(slip<.14,label+' rear tire travel after release '+slip)
      assert.ok(Math.abs(v.yaw-heading)<.14,label+' kept rotating after release')
      assert.ok(v.speed>11,label+' did not pick up speed after straightening')
      return reach
    })
    assert.ok(Math.abs(reaches[0]-reaches[1])<.7,body+' left/right mismatch '+reaches)
  }
})

test('a steering tap leaves power available and a held wet turn stays controllable at speed',()=>{
  for(const body of Object.keys(bodies) as Body[]){
    const v=car(18,0,body),straight=car(18,0,body)
    run(straight,.8,{gas:1,wet:true})
    run(v,.1,{turn:-1,gas:1,wet:true})
    run(v,.7,{gas:1,wet:true})
    assert.ok(v.yaw<-.004&&v.yaw>-.05&&Math.abs(v.speed-straight.speed)<.15,body+' lane correction')
    const fast=car(21,0,body)
    const q=run(fast,1.2,{turn:-1,gas:1,wet:true})
    assert.ok(fast.yaw<-.32&&fast.speed<21&&fast.speed>14,body+' ran wide at speed')
    assert.ok(Math.abs(q.side+q.omega*bodies[body].rear)<1,body+' rear axle lost grip')
  }
})

test('handbrake locks the rear pair and steering recovers when released',()=>{
  const v=car(14)
  const q=run(v,.3,{turn:.6})
  const front=q.spring.wheels[0],rear=q.spring.wheels[2]
  run(v,.16,{turn:.72,handbrake:true})
  const a=front.roll,b=rear.roll
  run(v,.66,{turn:.72,handbrake:true})
  assert.ok(Math.abs(q.side)>2.3&&q.skid>.82)
  assert.ok(front.roll>a+2&&Math.abs(rear.roll-b)<.1)
  run(v,1.6,{gas:.34})
  assert.ok(Math.abs(q.side)<.38&&q.skid<.11)
})
test('all four contacts pass up and back down a raised curb without an invisible stop or crash',()=>{
  for(const speed of [4,10,20,32]){
    const v=car(speed,Math.PI/2)
    const counts=new Set<number>()
    let loadChange=0
    for(let i=0;i<500&&v.p[0]<2047.4;i++){
      const q=run(v,1/90,{gas:speed<7?.34:0},curb,90)
      counts.add(q.spring.curb)
      loadChange=Math.max(loadChange,Math.abs(q.spring.wheels[0].load-q.spring.wheels[2].load))
      assert.equal(q.impact.id,0)
      assert.ok(speedOf(v)>speed*.68)
    }
    assert.ok(counts.has(2)&&counts.has(4))
    assert.ok(loadChange>.37)
    assert.ok(readmit(v.p,v.yaw,'hatch',curb))
    v.speed=-5.5
    const q=run(v,.95,{gas:-.2},curb)
    assert.equal(q.spring.curb,0)
    assert.equal(q.impact.id,0)
    assert.ok(Math.abs(q.spring.level-ground(...v.p)-.071)<.035)
    assert.ok(q.bumpId>=2)
  }
})
function hill(start:XY,end:XY,speed:number,dirt=false){
  const length=distance(start,end)
  const roads=dirt?[]:streets().filter(r=>distance(r.a,start)<length+r.len+16)
  const area:District={roads,houses:[],parked:[]}
  const v=riding('car',start,Math.atan2(end[0]-start[0],end[1]-start[1]))
  v.body='hatch'
  v.speed=speed
  let air=0,height=0
  for(let frame=0;frame<360&&v.metres<length;frame++){
    const {spring:q}=run(v,1/60,{gas:1},area)
    const near=underfoot(area,v.p)
    for(const w of q.wheels){
      const [x,z]=offset(v.p,v.yaw,w.z,-w.x)
      const contact=surfaceAt(x,z,near,bodies.hatch.radius).h
      const tire=q.level+w.z*q.pitch+w.x*q.roll+w.travel
      assert.ok(tire>=contact-1e-6,'tire buried by '+(contact-tire)+' m at '+v.p)
      assert.ok(w.travel<=.146001&&w.travel>=-.139)
    }
    assert.ok(q.level>=ground(...v.p)-.146001)
    air=Math.max(air,q.inAir)
    height=Math.max(height,q.level-q.roadHeight)
  }
  assert.ok(v.metres>=length)
  return {air,height,spring:v.gearbox!.spring}
}

test('Green Street climb keeps all tires above pavement and dirt at full compression',()=>{
  for(const dirt of [true,false])hill([1505,-3360],[1432,-3349],30,dirt)
})

test('Oakhurst Lane holds a steady descent and Duncan Street still launches and lands over a crest',()=>{
  const steady=hill([-3507,1407],[-3570,1434],27)
  assert.ok(steady.height<.1&&steady.air===0)
  const jump=hill([-1072,2690],[-995,2683],27)
  assert.ok(jump.air>.3&&jump.height>.4)
  assert.equal(jump.spring.inAir,0)
  assert.ok(Math.abs(jump.spring.level-jump.spring.roadHeight)<.05)
})

test('a head-on crash rebounds, a sideswipe keeps tangential speed and neither tunnels at low frame rates',()=>{
  const direct=car(31)
  const q=run(direct,.72,{},wall,15)
  assert.equal(q.impact.kind,'Building')
  assert.equal(q.impact.id,1)
  assert.ok(direct.speed<-3&&direct.p[1]<3213)
  assert.ok(q.dents[0]+q.dents[1]>1.18&&q.windshield>.5)
  const side=car(18,1.24,'hatch',0,10)
  const rub=run(side,1.55,{},wall,30)
  assert.ok(side.speed>10&&side.p[0]>2059&&side.p[1]<3215)
  assert.ok(rub.impact.id>=1&&rub.impact.scrape>9)
  assert.ok(!readmit([2040,3216.5],0,'hatch',wall))
})
test('holding the throttle against a building cannot run up a fare',()=>{
  const v=car(11)
  run(v,4,{gas:1},wall)
  const d=v.metres
  run(v,6,{gas:1},wall)
  assert.ok(v.p[1]<3214)
  assert.ok(v.metres-d<.1,'charged '+(v.metres-d)+' metres')
})
test('off-centre vehicle impacts transfer momentum, rotate the other car and lose kinetic energy',()=>{
  const v=car(16,0,'hatch',.89)
  setOnRoad(v,street)
  const q=v.gearbox!
  const other:Boundary={reason:'Traffic',p:[2040,3204],angle:0,length:2.18,width:.92,speed:0}
  const contact=touch(carBox(v.p,v.yaw,q.body),other)
  assert.ok(contact)
  resolveContact(v,q,contact)
  const b=other.motion!
  const m=mass[q.body]
  assert.ok(b.vz>2&&Math.abs(b.omega)>.11&&Math.abs(q.omega)>.11)
  assert.ok(Math.abs(v.speed*m+b.vz*b.mass-16*m)<.0001)
  assert.ok(Math.abs(q.side*m+b.vx*b.mass)<.0001)
  const inertiaA=.121*(bodies.hatch.width**2+bodies.hatch.length**2)
  const inertiaB=.489*(other.width**2+other.length**2)
  const after=m*(speedOf(v)**2+q.omega**2*inertiaA)+b.mass*(b.vx**2+b.vz**2+b.omega**2*inertiaB)
  assert.ok(after<m*16**2)
})
test('a shunted parked car rolls to rest and the resume record keeps its new pose without reapplying the impact',()=>{
  const v=car(15,0,'hybrid',.73)
  const area:District={...street,parked:[{p:[2040,3214],angle:0,seed:.67,series:'sedan'}]}
  const original=structuredClone(area.parked)
  const q=run(v,3,{},area)
  const other=area.parked[0]
  assert.ok(other.p[1]>3214.76&&Math.abs(other.angle)>.04)
  assert.equal(other.motion?.vx,0)
  assert.ok(q.dents.some(n=>n>.13))
  const data=JSON.parse(JSON.stringify(snapshotCars(q,area.parked,new Map())))
  const next=car(0,0,'hybrid')
  setOnRoad(next,area)
  recoverBody(next.gearbox!,data)
  assert.deepEqual(next.gearbox!.dents,q.dents)
  assert.equal(next.gearbox!.shake,0)
  assert.equal(movedCars(data,original).get(.67)!.motion!.vz,0)
  assert.deepEqual(movedCars(data,original).get(.67)!.p,other.p)
  data.moved[0].p=[-2400,5222]
  assert.equal(movedCars(data,original).size,0)
  assert.equal(obstacles(area,[2040,3206]).length,1)
})
test('coasting applies emergency braking in the travel direction and lets the car back away',()=>{
  const v=car(11)
  const area:District={...street,dynamic:[{reason:'Pedestrian',p:[2040,3217],angle:0,length:.26,width:.28}]}
  const q=run(v,3.4,{gas:0},area)
  assert.ok(v.p[1]<3214.75&&parkedSafe(v),'z '+v.p[1]+' speed '+v.speed)
  assert.equal(q.impact.id,0)
  run(v,1,{gas:-1},area)
  assert.ok(v.speed<-1)
})
test('each impact and tire sound has finite amplitude, headroom, and a clean end',()=>{
  for(const kind of ['tire','scrape','spring','frame','glass','plate','thud'] as const){
    const signal=impactPcm(kind)
    assert.ok(signal.every(a=>Math.abs(a)<=1))
    assert.ok(signal.some(a=>Math.abs(a)>.15))
    assert.ok(Math.abs(signal.at(-1)!)<.02)
  }
})

test('manual power transfers momentum to a person or breakaway sign without pinning the car',()=>{
  for(const reason of ['Pedestrian','Signpost'])for(const fps of [24,30,60,90,120,144]){
    for(const way of [1,-1]){
      const v=car(way>0?14:-5)
      const half=reason==='Signpost'?.053:.26
      const subject:Boundary={reason,p:[2040.51,3200+way*5],angle:.15,length:half,width:half}
      const area:District={...street,dynamic:[subject]}
      let notices=0
      subject.onYield=()=>notices++
      const q=run(v,2,{gas:way},area,fps)
      assert.equal(notices,1)
      assert.equal(q.contacts.length,1)
      assert.equal(q.impact.kind,reason)
      assert.equal(q.contacts[0].kind,reason==='Signpost'?'sign':'person')
      assert.ok(q.contacts[0].speed>2)
      assert.ok(Math.cos(q.contacts[0].direction)*way>.77)
      assert.ok((v.p[1]-3200)*way>7&&v.speed*way>1)
      assert.ok(!touch(carBox(subject.p,0,'hatch'),subject))
    }
  }
})

test('no charge for a near miss, an idle car, or a person walking toward one',()=>{
  const stationary=car()
  const person:Boundary={reason:'Pedestrian',p:[2040,3202],angle:Math.PI,length:.27,width:.26,speed:1.38}
  const q=run(stationary,1,{brake:true},{...street,dynamic:[person]})
  resolveContact(stationary,q,{target:person,depth:.001,normal:[0,-1],contact:[.01,2]})
  assert.equal(q.contacts.length,0)
  assert.ok(!person.yielded)
  person.p=[2042.07,3205]
  const pass=run(car(12),1,{gas:1},{...street,dynamic:[person]})
  assert.equal(pass.impact.id,0)
  assert.equal(pass.contacts.length,0)
})

test('thin posts are detected at motorway speeds and a glancing hit costs less than a direct one',()=>{
  function hit(x:number){
    const post:Boundary={reason:'Signpost',p:[2040+x,3206],angle:0,width:.053,length:.053}
    const v=car(31)
    const q=run(v,.5,{gas:1},{...street,posts:[post]},24)
    assert.equal(q.contacts.length,1)
    return q.contacts[0]
  }
  assert.ok(hit(0).speed>hit(.879).speed)
})

test('a short highway correction turns in progressively and unwinds before a change of lane',()=>{
  for(const turn of [-1,1])for(const wet of [false,true]){
    const v=car(18)
    run(v,.1,{gas:1,turn,wet})
    const heading=v.yaw*turn
    assert.ok(heading>.0045&&heading<.01)
    const q=run(v,1/30,{gas:1,wet})
    assert.equal(q.pressure,0)
    run(v,.75-1/30,{gas:1,wet})
    const sideways=(v.p[0]-2040)*turn
    assert.ok(sideways>.18&&sideways<.4)
    assert.ok(Math.abs(q.omega)<.01)
  }
})
