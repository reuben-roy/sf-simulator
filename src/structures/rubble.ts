import type {Collider} from '../buildings'
import {ground,type XY} from '../terrain'
import {type V,type Debris,turn,minus,undo} from './model'
import {hull} from './lattice'
import type {Cuboid} from './rigid'
import {collisionSize} from './shapes'

export const oriented=(p:Debris):Cuboid=>({p:p.p,q:p.q,size:collisionSize(p.bounds)})
export function rayBox({p,q,size}:Cuboid,origin:V,dir:V,max:number,pad=0){
  const o=undo(minus(origin,p),q),d=undo(dir,q)
  let lo=0,hi=max
  for(let k=0;k<3;k++){
    const half=size[k]/2+pad
    if(Math.abs(d[k])<1e-8){
      if(Math.abs(o[k])>half)return Infinity
      continue
    }
    const a=(-half-o[k])/d[k],b=(half-o[k])/d[k]
    lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))
    if(hi<lo)return Infinity
  }
  return lo
}
export function corners({p,q,size}:Cuboid){
  const axes:V[]=[turn([size[0]*.5,0,0],q),turn([0,size[1]*.5,0],q),turn([0,0,size[2]*.5],q)]
  const vs:V[]=[]
  for(let i=0;i<8;i++){
    const point:V=[...p]
    for(let k=0;k<3;k++){
      const sign=i&(1<<k)?1:-1
      for(let j=0;j<3;j++)point[j]+=sign*axes[k][j]
    }
    vs.push(point)
  }
  return vs
}
// Project only material in the requested height interval. A toppling roof
// high over the street must not become an invisible barrier for a car.
export function slice(vs:V[],floor:number,ceiling:number){
  const points:XY[]=[]
  for(let i=0;i<8;i++){
    const a=vs[i]
    if(a[1]>=floor&&a[1]<=ceiling)points.push([a[0],a[2]])
    for(let k=1;k<=4;k<<=1){
      if(i&k)continue
      const b=vs[i|k]
      for(const y of [floor,ceiling]){
        if((a[1]>=y)===(b[1]>=y))continue
        const f=(y-a[1])/(b[1]-a[1])
        points.push([a[0]+(b[0]-a[0])*f,a[2]+(b[2]-a[2])*f])
      }
    }
  }
  return hull(points)
}
export function streetCollider(vs:V[],base?:number):Collider|undefined{
  const x=vs.reduce((v,p)=>v+p[0]/8,0),z=vs.reduce((v,p)=>v+p[2]/8,0)
  const h=base??ground(x,z)
  const points=slice(vs,h+.16,h+2.18)
  if(points.length<3)return
  return {x,z,r:Math.max(...points.map(p=>Math.hypot(p[0]-x,p[1]-z))),points}
}
