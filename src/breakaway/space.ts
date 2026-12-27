import {Vector3 as Vec,Raycaster,type Object3D,type Intersection} from 'three'
import {contains,ground,type XY} from '../terrain'
import type {Gable} from '../buildings'
import type {Parked} from '../lanes'

import {rayBox,slice} from '../structures/rubble'
import type {Cuboid} from '../structures/rigid'
import type {V,Site,StructureKind} from '../structures/model'
export type Kind=StructureKind|'rubble'
export type Target={
  key:object
  kind:Kind
  x:number
  z:number
  bottom:number
  top:number
  points:XY[]
  radius:number
  site?:Site
  piece?:number
  bearing?:boolean
  box?:Cuboid
  mesh?:Object3D
  corners?:V[]
  gables?:Gable[]
  parent?:object
  deck?:number
  yaw:number
  cargo?:'power'|'case'|'drum'|'blue'
  car?:Parked
}
export type Hit={target?:Target;point:Vec;distance:number}
export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
export const smooth=(value:number,end:number,speed:number,dt:number)=>value+(end-value)*(1-Math.exp(-speed*dt))
export const angle=(v:number)=>Math.atan2(Math.sin(v),Math.cos(v))
export function heading(yaw:number,pitch=0){
  const c=Math.cos(pitch)
  return new Vec(Math.sin(yaw)*c,Math.sin(pitch),Math.cos(yaw)*c)
}
export function rectangle(x:number,z:number,w:number,d:number,yaw=0):XY[]{
  const s=Math.sin(yaw),c=Math.cos(yaw)
  return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[x+.5*(a*w*c+b*d*s),z+.5*(b*d*c-a*w*s)])
}
export function prism(kind:Kind,key:object,x:number,z:number,bottom:number,top:number,points:XY[],yaw=0):Target{
  let radius=0
  for(const [u,v] of points)radius=Math.max(radius,Math.hypot(u-x,v-z))
  return {key,kind,x,z,bottom,top,points,radius,yaw}
}
export const covers=(b:Target,x:number,z:number)=>(b.x-x)**2+(b.z-z)**2<=b.radius*b.radius&&contains(b.points,x,z)
export const middle=(t:Target)=>new Vec(t.x,(t.top+t.bottom)*.5,t.z)

// Feet and sight lines use the very same gables as the rendered facade.
export function surface(t:Target,x:number,z:number){
  if(t.box)return t.top+.1-rayBox(t.box,[x,t.top+.1,z],[0,-1,0],t.top-t.bottom+.2)
  let top=t.top
  if(t.gables)for(const g of t.gables){
    const dx=x-g.ax,dz=z-g.az
    const back=dz*g.dx-dx*g.dz
    if(back<0||back>g.depth)continue
    const u=dx*g.dx+dz*g.dz
    top=Math.max(top,t.top+g.rise*(1-Math.abs(2*u/g.w-1)))
  }
  return top
}
function ridge(t:Target,g:Gable,o:Vec,d:Vec,max:number){
  // Clip against the triangular prism at the front of the house.
  const x=o.x-g.ax,z=o.z-g.az
  const u=x*g.dx+z*g.dz,w=d.x*g.dx+d.z*g.dz
  const v=z*g.dx-x*g.dz,h=d.z*g.dx-d.x*g.dz
  const slope=g.rise*2/g.w
  let enter=0,leave=max
  function clip(at:number,delta:number){
    if(Math.abs(delta)<1e-9)return at>=0
    if(delta>0)enter=Math.max(enter,-at/delta)
    else leave=Math.min(leave,-at/delta)
    return enter<=leave
  }
  return clip(v,h)&&clip(g.depth-v,-h)&&clip(o.y-t.top,d.y)&&
    clip(t.top+u*slope-o.y,w*slope-d.y)&&clip(t.top+(g.w-u)*slope-o.y,-w*slope-d.y)?enter:Infinity
}

// A rotated box is a cheap broad phase. Rockets, turret rounds and the
// reticle share the same last test against the torn face, including holes.
const ray=new Raycaster()
const contacts:Intersection[]=[]
function surfaceHit(mesh:Object3D,o:Vec,d:Vec,limit:number){
  mesh.updateMatrixWorld()
  ray.set(o,d);ray.far=limit
  ray.intersectObject(mesh,true,contacts)
  const distance=contacts[0]?.distance??Infinity
  contacts.length=0
  return distance
}
// Intersect the sloping sight line with the roof, underside and individual
// edges of the actual footprint, including concave lots. Directions are unit vectors.
export function crossing(b:Target,o:Vec,d:Vec,limit:number){
  const dx=b.x-o.x,dz=b.z-o.z,n=d.x*d.x+d.z*d.z
  const t=n>1e-8?clamp((dx*d.x+dz*d.z)/n,0,limit):0
  const pad=b.mesh?1.4:0
  if((dx-t*d.x)**2+(dz-t*d.z)**2>(b.radius+pad)**2+.0001)return Infinity
  if(b.box){
    const hit=rayBox(b.box,[o.x,o.y,o.z],[d.x,d.y,d.z],limit,pad)
    return b.mesh&&hit<limit?surfaceHit(b.mesh,o,d,limit):hit
  }
  let nearest=Infinity
  if(b.gables&&Math.max(o.y,o.y+d.y*limit)>b.top){
    for(const g of b.gables)nearest=Math.min(nearest,ridge(b,g,o,d,limit))
  }
  if((o.y>b.top&&o.y+d.y*limit>b.top)||(o.y<b.bottom&&o.y+d.y*limit<b.bottom))return nearest
  if(Math.abs(d.y)>1e-7){
    const u=((d.y<0?b.top:b.bottom)-o.y)/d.y
    if(u>=0&&u<=limit&&u<nearest&&contains(b.points,o.x+d.x*u,o.z+d.z*u))nearest=u
  }
  if(o.y>=b.bottom&&o.y<=b.top&&contains(b.points,o.x,o.z))return 0
  for(let j=b.points.length-1,i=0;i<b.points.length;j=i++){
    const a=b.points[j],e=b.points[i],ex=e[0]-a[0],ez=e[1]-a[1]
    const den=d.x*ez-d.z*ex
    if(Math.abs(den)<1e-8)continue
    const ux=a[0]-o.x,uz=a[1]-o.z
    const hit=(ux*ez-uz*ex)/den
    if(hit<0||hit>=nearest||hit>limit)continue
    const v=(ux*d.z-uz*d.x)/den
    if(v>=0&&v<=1&&o.y+d.y*hit<=b.top&&o.y+d.y*hit>=b.bottom)nearest=hit
  }
  return nearest
}

export class Space{
  readonly targets=new Map<object,Target>()
  readonly broken=new Set<object>()
  floor=(x:number,z:number)=>ground(x,z)+.1
  add(t:Target){
    if(!this.broken.has(t.key))this.targets.set(t.key,t)
    return t
  }
  remove(key:object){
    this.targets.delete(key)
    this.broken.add(key)
  }
  // Find the highest surface the feet just crossed, never the top of an
  // unrelated building high above the player.
  height(x:number,z:number,ceiling:number,ignore?:object){
    let y=this.floor(x,z)
    for(const t of this.targets.values()){
      if(t.key===ignore||t.top>ceiling&&!t.box||t.top<=y&&!t.gables)continue
      if(covers(t,x,z)){
        const h=surface(t,x,z)
        if(h<=ceiling||!t.box)y=Math.max(y,h)
      }
    }
    return y
  }
  cast(o:Vec,d:Vec,max:number,ignore?:object,terrain=true):Hit{
    let distance=max,target:Target|undefined
    for(const t of this.targets.values()){
      if(t.key===ignore)continue
      const h=crossing(t,o,d,distance)
      if(h<distance){distance=h;target=t}
    }
    if(terrain){
      const above=(u:number)=>o.y+u*d.y-this.floor(o.x+u*d.x,o.z+u*d.z)
      for(let t=0;t<distance;){
        const end=Math.min(t+Math.min(6,1.5+t*.09),distance)
        if(above(end)<0){
          let a=t,b=end
          for(let i=0;i<8;i++){
            const m=(a+b)/2
            if(above(m)<0)b=m
            else a=m
          }
          distance=b;target=undefined;break
        }
        t=end
      }
    }
    return {distance,target,point:o.clone().addScaledVector(d,distance)}
  }
  // Project a capsule out of each wall, retaining motion along the edge.
  // The simulation subdivides travel into steps smaller than its radius.
  slide(p:Vec,v:Vec,r:number,height:number,ignore?:object){
    for(const t of this.targets.values()){
      if(t.key===ignore||t.bottom>=p.y+height||t.top<=p.y+.08||
        (p.x-t.x)**2+(p.z-t.z)**2>(t.radius+r)**2)continue
      const points=t.corners?slice(t.corners,p.y+.08,p.y+height):t.points
      if(points.length<3)continue
      let near=Infinity,dx=0,dz=0
      for(let i=0,j=points.length-1;i<points.length;j=i++){
        const a=points[j],b=points[i],u=b[0]-a[0],w=b[1]-a[1]
        const s=clamp(((p.x-a[0])*u+(p.z-a[1])*w)/Math.max(.000001,u*u+w*w),0,1)
        const x=p.x-a[0]-u*s,z=p.z-a[1]-w*s,dist=x*x+z*z
        if(dist<near){near=dist;dx=x;dz=z}
      }
      const inside=contains(points,p.x,p.z)
      if(near>=r*r&&!inside)continue
      const d=Math.max(.000001,Math.sqrt(near)),sign=inside?-1:1
      dx*=sign/d;dz*=sign/d
      const push=r-d*sign+.002
      p.x+=dx*push;p.z+=dz*push
      const into=Math.min(0,v.x*dx+v.z*dz)
      v.x-=dx*into;v.z-=dz*into
    }
  }
}
