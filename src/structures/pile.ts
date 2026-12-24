import {type V,type Debris,type Bounds,plus,minus,turn,undo} from './model'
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
