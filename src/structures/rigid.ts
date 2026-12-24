import initJolt from 'jolt-physics'
import {type V,type Q,type Pose,plus,minus,cross,dot,scale} from './model'

export type Tag={site:string;piece?:number;seat?:boolean;ground?:boolean;settled?:boolean}
export type Body={native:initJolt.Body;tag:Tag;mass:number}
export type Cuboid={p:V;q:Q;size:V;round?:boolean}
type Dynamics={mass:number;v:V;w:V;friction:number;bounce:number}
export type Collision={a:Body;b:Body;point:V;normal:V;speed:number;impulse:number;closingA:number;closingB:number}
const read=(a:initJolt.Vec3|initJolt.RVec3):V=>[a.GetX(),a.GetY(),a.GetZ()]
const rotation=(q:initJolt.Quat):Q=>[q.GetX(),q.GetY(),q.GetZ(),q.GetW()]
const speedAt=(body:Body,p:V):V=>{
  if(!body.mass)return [0,0,0]
  const o=body.native
  return plus(read(o.GetLinearVelocity()),cross(read(o.GetAngularVelocity()),minus(p,read(o.GetCenterOfMassPosition()))))
}

let ready:ReturnType<typeof initJolt>|undefined
export async function rigidWorld(){
  const J=await (ready??=initJolt())
  const settings=new J.JoltSettings()
  settings.mMaxWorkerThreads=0
  settings.mMaxBodies=4096
  settings.mMaxBodyPairs=8192
  settings.mMaxContactConstraints=8192
  const pairs=new J.ObjectLayerPairFilterTable(2)
  pairs.EnableCollision(0,1);pairs.EnableCollision(1,1)
  const broad=new J.BroadPhaseLayerInterfaceTable(2,2)
  for(const i of [0,1]){
    const layer=new J.BroadPhaseLayer(i)
    broad.MapObjectToBroadPhaseLayer(i,layer)
    J.destroy(layer)
  }
  settings.mObjectLayerPairFilter=pairs
  settings.mBroadPhaseLayerInterface=broad
  settings.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(broad,2,pairs,2)
  const engine=new J.JoltInterface(settings)
  J.destroy(settings)
  const system=engine.GetPhysicsSystem(),api=system.GetBodyInterface()
  const bodies=new Map<number,Body>()
  const collisions:Collision[]=[]
  // Reuse the temporary native arguments. Shapes are reference-counted and
  // held by Jolt until the last body that owns them has been destroyed.
  const half=new J.Vec3(),pos=new J.RVec3(),rot=new J.Quat(0,0,0,1),vec=new J.Vec3()
  function shape(size:V,round=false){
    const dims=scale(size,.5).map(n=>Math.max(.03,n)) as V
    // The corners of a long square pole alternately dig into the street
    // as Jolt resolves a resting contact. Keep the real round cross-section.
    if(round)return new J.CylinderShape(dims[1],Math.min(dims[0],dims[2]),Math.min(.024,...dims)*.76)
    half.Set(...dims)
    return new J.BoxShape(half,Math.min(.035,...dims)*.7)
  }
  function add(tag:Tag,at:V,q:Q,solid:initJolt.Shape,motion?:Dynamics):Body{
    pos.Set(...at);rot.Set(...q)
    const cfg=new J.BodyCreationSettings(solid,pos,rot,motion?J.EMotionType_Dynamic:J.EMotionType_Static,motion?1:0)
    cfg.mFriction=motion?.friction??.84
    cfg.mRestitution=motion?.bounce??.035
    if(motion){
      cfg.mMotionQuality=J.EMotionQuality_LinearCast
      cfg.mLinearDamping=.036;cfg.mAngularDamping=.105
      cfg.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia
      cfg.mMassPropertiesOverride.mMass=motion.mass
      cfg.mMaxAngularVelocity=12;cfg.mMaxLinearVelocity=112
    }
    const native=api.CreateBody(cfg)
    J.destroy(cfg)
    if(!native||!J.getPointer(native))throw Error('No spare rigid body slots')
    if(motion){
      vec.Set(...motion.v);native.SetLinearVelocityClamped(vec)
      vec.Set(...motion.w);native.SetAngularVelocityClamped(vec)
    }
    api.AddBody(native.GetID(),motion?J.EActivation_Activate:J.EActivation_DontActivate)
    const body={native,tag,mass:motion?.mass??0}
    bodies.set(J.getPointer(native),body)
    return body
  }
  function box(tag:Tag,b:Cuboid,motion?:Dynamics){
    return add(tag,b.p,b.q,shape(b.size,b.round),motion)
  }
  function compound(tag:Tag,boxes:Cuboid[]){
    if(!boxes.length)return
    if(boxes.length===1)return box(tag,boxes[0])
    const set=new J.StaticCompoundShapeSettings()
    const origin=boxes[0].p
    for(const [i,b] of boxes.entries()){
      vec.Set(...minus(b.p,origin));rot.Set(...b.q)
      set.AddShapeShape(vec,rot,shape(b.size,b.round),i)
    }
    const result=set.Create()
    if(!result.IsValid()){J.destroy(set);throw Error('Invalid pile collider')}
    const body=add(tag,origin,[0,0,0,1],result.Get())
    result.Clear()
    J.destroy(set)
    return body
  }
  function pose({native:o}:Body):Pose{
    return {p:read(o.GetPosition()),q:rotation(o.GetRotation()),v:read(o.GetLinearVelocity()),w:read(o.GetAngularVelocity())}
  }
  function impulse(body:Body,at:V,delta:V){
    pos.Set(...at);vec.Set(...delta)
    api.AddImpulse(body.native.GetID(),vec,pos)
  }
  function remove(body?:Body){
    if(!body||!bodies.delete(J.getPointer(body.native)))return
    const id=body.native.GetID()
    api.RemoveBody(id);api.DestroyBody(id)
  }

  // Contact callbacks happen under the engine lock. Only copy impact data
  // here. Topology changes and new impulses run after Step has returned.
  const listener=new J.ContactListenerJS()
  listener.OnContactValidate=()=>J.ValidateResult_AcceptAllContactsForThisBodyPair
  listener.OnContactRemoved=()=>{}
  listener.OnContactAdded=listener.OnContactPersisted=(ptrA,ptrB,ptrManifold)=>{
    const a=bodies.get(ptrA),b=bodies.get(ptrB)
    if(!a||!b||collisions.length>=512)return
    const manifold=J.wrapPointer(ptrManifold,J.ContactManifold)
    const normal=read(manifold.mWorldSpaceNormal)
    // A tipping beam can already be touching the floor at the pivot.
    // Measure the approaching end too, regardless of manifold ordering.
    let point:V=[0,0,0],speed=0,closingA=0,closingB=0
    const n=manifold.mRelativeContactPointsOn1.size()
    for(let i=0;i<n;i++){
      const p=read(manifold.GetWorldSpaceContactPointOn1(i))
      const va=dot(speedAt(a,p),normal),vb=-dot(speedAt(b,p),normal)
      const s=va+vb
      if(s>speed){speed=s;point=p;closingA=va;closingB=vb}
    }
    if(speed<1.35)return
    const mass=a.mass&&b.mass?a.mass*b.mass/(a.mass+b.mass):a.mass||b.mass
    collisions.push({a,b,point,normal,speed,impulse:speed*mass,closingA,closingB})
  }
  system.SetContactListener(listener)
  function step(dt:number){
    collisions.length=0
    engine.Step(dt,1)
    return collisions
  }
  function reset(){for(const b of bodies.values())remove(b)}
  function dispose(){
    reset()
    J.destroy(engine)
    for(const ref of [listener,half,pos,rot,vec])J.destroy(ref)
  }
  return {box,compound,pose,remove,impulse,step,reset,dispose,
    wake(body:Body){api.ActivateBody(body.native.GetID())},
    get count(){return bodies.size},
    get heap(){return J.HEAPU8.byteLength}}
}
export type Physics=Awaited<ReturnType<typeof rigidWorld>>
