// Run each compatibility build in a fresh process. This is a fixed-load
// engine comparison, not a substitute for the in-browser gameplay tests.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const name=process.argv[2]
const round=n=>Math.round(n*1000)/1000
const stats=samples=>{
  samples.sort((a,b)=>a-b)
  return {median:round(samples[Math.floor(samples.length/2)]),p95:round(samples[Math.floor(samples.length*.95)]),max:round(samples.at(-1))}
}
if(!name){
  for (const e of ['jolt-physics','@dimforge/rapier3d-compat']){
    const runs=Array.from({length:3},()=>JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),e],{encoding:'utf8'})))
    const module=readFileSync(fileURLToPath(import.meta.resolve(e)))
    console.log(JSON.stringify({engine:e,compatGzip:gzipSync(module,{level:9}).length,
      initMs:stats(runs.map(r=>r.initMs)),stepMs:stats(runs.flatMap(r=>r.times)),rssMB:stats(runs.map(r=>r.rssMB)),
      minY:runs.map(r=>r.minY),travel:runs.map(r=>r.travel)}))
  }
  process.exit(0)
}

const started=performance.now()
const {default:lib}=await import(name)
const objects=[]
let box,step,get,dispose
if(name==='jolt-physics'){
  const J=await lib()
  const config=new J.JoltSettings()
  config.mMaxWorkerThreads=0
  config.mMaxBodies=1024
  const pairs=new J.ObjectLayerPairFilterTable(2)
  pairs.EnableCollision(0,1);pairs.EnableCollision(1,1)
  const broad=new J.BroadPhaseLayerInterfaceTable(2,2)
  for(const i of [0,1]){
    const layer=new J.BroadPhaseLayer(i)
    broad.MapObjectToBroadPhaseLayer(i,layer);J.destroy(layer)
  }
  config.mObjectLayerPairFilter=pairs
  config.mBroadPhaseLayerInterface=broad
  config.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(broad,2,pairs,2)
  const engine=new J.JoltInterface(config)
  J.destroy(config)
  const api=engine.GetPhysicsSystem().GetBodyInterface()
  box=(x,y,z,w,h,d,moving)=>{
    const half=new J.Vec3(w,h,d),pos=new J.RVec3(x,y,z),rot=new J.Quat(0,0,0,1)
    const shape=new J.BoxShape(half,.01)
    const params=new J.BodyCreationSettings(shape,pos,rot,moving?J.EMotionType_Dynamic:J.EMotionType_Static,moving?1:0)
    params.mFriction=.72;params.mRestitution=.09
    params.mLinearDamping=.03;params.mAngularDamping=.09
    const body=api.CreateBody(params)
    for(const ref of [half,pos,rot,params])J.destroy(ref)
    if(moving){
      const vel=new J.Vec3(1.7,0,-.3),spin=new J.Vec3(.36,-.06,.2)
      body.SetLinearVelocity(vel);body.SetAngularVelocity(spin);J.destroy(vel);J.destroy(spin)
      objects.push(body)
    }
    api.AddBody(body.GetID(),moving?J.EActivation_Activate:J.EActivation_DontActivate)
  }
  step=()=>engine.Step(1/60,1)
  get=body=>[body.GetPosition().GetX(),body.GetPosition().GetY()]
  dispose=()=>J.destroy(engine)
}else{
  await lib.init()
  const engine=new lib.World({x:0,y:-9.81,z:0})
  box=(x,y,z,w,h,d,moving)=>{
    const desc=moving?lib.RigidBodyDesc.dynamic().setLinvel(1.7,0,-.3).setAngvel({x:.36,y:-.06,z:.2}).setLinearDamping(.03).setAngularDamping(.09):lib.RigidBodyDesc.fixed()
    const body=engine.createRigidBody(desc.setTranslation(x,y,z))
    engine.createCollider(lib.ColliderDesc.cuboid(w,h,d).setFriction(.72).setRestitution(.09).setDensity(1000),body)
    if(moving)objects.push(body)
  }
  step=()=>engine.step()
  get=body=>{const {x,y}=body.translation();return [x,y]}
  dispose=()=>engine.free()
}
const initMs=performance.now()-started
box(0,-.5,0,56,.5,56,false)
for(let i=0;i<192;i++)box((i%8-3.5)*2.21,2+2.5*Math.floor(i/48),(Math.floor(i/8)%6-2.5)*1.7,1,.58,.75,true)
const times=[]
for(let i=0;i<360;i++){
  const start=performance.now()
  step()
  times.push(performance.now()-start)
}
const final=objects.map(get)
const minY=Math.min(...final.map(p=>p[1]))
const travel=final[0][0]+3.5*2.21
assert.ok(minY>.3&&minY<1.3&&travel>.05)
assert.ok(final.flat().every(Number.isFinite))
console.log(JSON.stringify({initMs,times,rssMB:process.memoryUsage().rss/1e6,minY:round(minY),travel:round(travel)}))
dispose()
