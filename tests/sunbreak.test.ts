import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sunbreakRun} from '../src/morning'
import {replay,here} from '../src/world'
import {riding,drive} from '../src/driving'
import {streets,nearest} from '../src/terrain'
import {poolAt,waterMap} from '../src/road-water'
import {wheelSpray} from '../src/wheel-spray'
import {corners} from '../src/suspension'
import {Shutter} from '../src/drive-shutter'
import {activeBody,bodies,type Body} from '../src/lineup'

test('the waterfront is a regular Imani save with a clear lane on the wet grade',()=>{
  const run=sunbreakRun(),a=run.street!,world=replay(run)
  assert.equal(world.lead,2)
  assert.equal(world.step,a.step)
  assert.equal(here(world).key,a.place)
  assert.equal(a.mode,'car')
  assert.equal(sunbreakRun(true).street?.eyes,true)
  const road=nearest(a.x,a.z,streets()).road
  assert.equal(road.name,'The Embarcadero')
  for(const hz of [20,30,60]){
    const v=riding('car',[a.x,a.z],a.yaw)
    v.body=activeBody(world.lead)
    const area={roads:[road],houses:[],parked:[]}
    for(let frame=0;frame<hz*15&&v.metres<225;frame++){
      drive(v,{gas:1,turn:0,brake:false,wet:true},area,1/hz)
      const offset=(v.p[0]-road.a[0])*road.dz-(v.p[1]-road.a[1])*road.dx
      assert.ok(offset>1.15&&offset<2.42,'Keep the vehicle on its side of the center line')
    }
    assert.ok(v.metres>=225)
  }
})

test('a straight launch across the waterfront grade stays in lane on dry and wet asphalt',()=>{
  const {x,z}=sunbreakRun().street!
  const road=nearest(x,z,streets()).road
  const area={roads:[road],houses:[],parked:[]}
  const yaw=Math.atan2(-road.dx,-road.dz)
  for(const body of Object.keys(bodies) as Body[])for(const wet of [false,true]){
    const v=riding('car',[x,z],yaw)
    v.body=body
    for(let frame=0;frame<900&&v.metres<225;frame++){
      drive(v,{gas:1,turn:0,brake:false,wet},area,1/60)
      const sideways=(v.p[0]-x)*road.dz-(v.p[1]-z)*road.dx
      assert.ok(Math.abs(sideways)<.4,body+' drifted '+sideways+' m on '+(wet?'wet':'dry')+' pavement')
    }
    assert.ok(v.metres>=225,body+' did not complete the straight')
  }
})

test('the tire samples match a repeating, bilinear GPU road texture on both sides of the origin',()=>{
  const texture=waterMap()
  const {width,height}=texture.image
  const data=texture.image.data!
  assert.ok(data instanceof Uint8Array)
  assert.equal(texture.wrapS,T.RepeatWrapping)
  assert.equal(texture.wrapT,T.RepeatWrapping)
  assert.equal(texture.flipY,false)
  function gpu(u:number,v:number){
    const x=(u-Math.floor(u))*width-.5,y=(v-Math.floor(v))*height-.5
    let result=0
    for(const i of [Math.floor(x),Math.floor(x)+1])for(const j of [Math.floor(y),Math.floor(y)+1]){
      result+=data[(i+width)%width+(j+height)%height*width]*(1-Math.abs(i-x))*(1-Math.abs(j-y))
    }
    return result/255
  }
  let dry=0,deep=0
  for(let j=-152;j<=152;j++){
    const x=j*34.061,z=-j*18.768
    const basin=.71*gpu(x/34,z/34)+.29*gpu((x*2.78+z*2.14)/34,(z*2.78-x*2.14)/34)
    const depth=poolAt(x,z)
    assert.ok(Math.abs(T.MathUtils.smoothstep(basin,.491,.628)-depth)<1e-8)
    if(depth===1)deep++
    if(depth===0)dry++
  }
  assert.ok(dry>88&&deep>25)
  texture.dispose()
})

test('spray follows contact, distance and surface, including puddles crossed between frames',()=>{
  const spray=wheelSpray({})
  const w=corners('hatch')[2]
  function run(hz:number,wet:number,speed=20){
    spray.reset()
    let total=0
    for(let i=0;i<=hz;i++){
      spray.move(1/hz,0,speed)
      spray.wheel(2,w,1652.89,4,-3702.21+speed*i/hz,0,speed,wet)
      total+=spray.draw()
    }
    return total/hz
  }
  assert.equal(run(30,0),0)
  assert.equal(run(30,1,0),0)
  w.load=0
  assert.equal(run(30,1),0)
  w.load=1
  const fast=run(60,1),slow=run(20,1)
  assert.ok(fast>90&&Math.abs(fast-slow)<fast*.14)
  w.traction=.55
  assert.ok(run(30,0)>100)
  const shape=spray.mesh.geometry
  assert.ok(shape.instanceCount<=shape.getAttribute('motion').count)
  for(let i=0;i<shape.instanceCount;i++)assert.equal(shape.getAttribute('state').getZ(i),1)
  for(let i=0;i<34;i++)spray.move(1/30,0,0)
  assert.equal(spray.draw(),0)
  assert.equal(spray.mesh.visible,false)
  shape.dispose()
  spray.mesh.material.dispose()
})

test('the chase shutter is invariant to frame rate and drops stale frames on cuts',()=>{
  function displacement(hz:number){
    const lens=new Shutter(),camera=new T.PerspectiveCamera(66,1.6,.09,12000)
    const car=new T.Group()
    const frame=(x:number,dt=1/hz,speed=21)=>{
      camera.position.set(0,2,x)
      camera.updateMatrixWorld()
      car.position.set(0,0,x-6)
      car.updateMatrixWorld()
      lens.expose(camera,car,'hatch',dt,speed)
      return lens.uniforms.exposureTime.value
    }
    assert.equal(frame(0),0)
    const distance=21/hz
    const exposure=frame(-distance)
    assert.ok(exposure>0)
    assert.ok(lens.uniforms.centreOfCar.value.z===-6)
    const prior=new T.Vector4(0,0,-4,1).applyMatrix4(lens.uniforms.previousClip.value)
    assert.ok(Math.abs(prior.w-(4+distance))<1e-7)
    assert.equal(frame(-distance,1/hz,0),0)
    assert.equal(frame(-144),0)
    assert.equal(frame(-145,.2),0)
    lens.reset()
    assert.equal(frame(-145),0)
    return (prior.w-4)*exposure
  }
  assert.ok(Math.abs(displacement(30)-displacement(60))<1e-7)
})
