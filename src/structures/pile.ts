import {type V,type Debris,type Pose,type Bounds,plus,minus,turn,undo} from './model'
import {collisionSize} from './shapes'
import {type Cuboid} from './rigid'

function envelope(b:Cuboid):Bounds{
  const half:V=[0,0,0]
  for(let k=0;k<3;k++){
    const axis:V=[0,0,0];axis[k]=b.size[k]*.5
    const v=turn(axis,b.q)
    for(let j=0;j<3;j++)half[j]+=Math.abs(v[j])
  }
  return {lo:minus(b.p,half),hi:plus(b.p,half)}
}

// A welded sleeping pile is only an optimization. When the material under
// it moves, wake all resting layers above that footprint, including rubble
// from other parcels. Jolt resolves the exact contacts again.
export function supportedBy(changed:Cuboid[],near:Iterable<Debris>){
  const queue=changed.map(envelope)
  const candidates=new Map<Debris,Bounds>()
  for(const p of near)candidates.set(p,envelope({p:p.p,q:p.q,size:collisionSize(p.bounds)}))
  const wake:Debris[]=[]
  for(const {lo,hi} of queue){
    for(const [p,b] of candidates){
      if(b.hi[1]<lo[1]+.05||b.lo[1]>hi[1]+.23||b.hi[1]<hi[1]-.42&&b.lo[1]<lo[1])continue
      if(b.hi[0]+.15<lo[0]||b.lo[0]-.15>hi[0]||b.hi[2]+.15<lo[2]||b.lo[2]-.15>hi[2])continue
      candidates.delete(p)
      queue.push(b);wake.push(p)
    }
  }
  return wake
}

// Jolt reports the contact on a static compound. Resolve it back to its
// actual child, in the rotated local frame, before disturbing the pile.
export function atContact(pile:Debris[],point:V){
  let distance=.36**2
  let found:Debris|undefined
  for(const p of pile){
    const local=undo(minus(point,p.p),p.q)
    const size=collisionSize(p.bounds)
    let d=0
    for(let i=0;i<3;i++)d+=Math.max(0,Math.abs(local[i])-size[i]*.5)**2
    if(d<distance){found=p;distance=d}
  }
  return found
}

type Reference=Pick<Pose,'p'|'q'>
export type Rest={quiet:number;anchor?:Reference;wedged?:{from:Reference;time:number;travel:number}}
function motion(from:Reference,pose:Pose,radius:number){
  const {p,q}=from,b=pose.q
  const sign=q[0]*b[0]+q[1]*b[1]+q[2]*b[2]+q[3]*b[3]<0?-1:1
  const arc=2*radius*Math.hypot(q[0]-b[0]*sign,q[1]-b[1]*sign,q[2]-b[2]*sign,q[3]-b[3]*sign)
  return arc+Math.hypot(p[0]-pose.p[0],p[1]-pose.p[1],p[2]-pose.p[2])
}
// A heavy slab can jitter on dozens of lightweight shards. Test how far
// its outermost point could have travelled since a fixed reference pose.
// Low instantaneous speed alone would also freeze a slow rolling frame.
export function atRest(rest:Rest,pose:Pose,radius:number,speed:number,dt:number){
  if(speed>.42){rest.quiet=0;rest.anchor=undefined;rest.wedged=undefined;return false}
  // Contact correction can rock a broad slab by several centimetres
  // without carrying it anywhere. Over a longer period require both
  // bounded pose changes and negligible integrated rigid movement.
  const w=rest.wedged??={from:pose,time:0,travel:0}
  w.time+=dt;w.travel+=speed*dt
  if(w.travel>.06||motion(w.from,pose,radius)>.21)rest.wedged=undefined
  else if(w.time>5.5)return true
  if(motion(rest.anchor??=pose,pose,radius)>.037){
    rest.anchor=pose;rest.quiet=0
    return false
  }
  rest.quiet+=dt
  return rest.quiet>=1.35
}
