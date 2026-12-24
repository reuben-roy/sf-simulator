import {type V,type Site,type Seats,type Blow,type Block,type Pose,type XZ,materials,volume,whole,world,local,minus,undo,extent,length,clamp} from './model'
import {bearing,buildLayout} from './lattice'
import {equilibrium} from './support'
import {collisionSize} from './shapes'

export type LoadBody=Block&Pose

// The old save format only has the points. Restore their capacities from
// the same tributary areas that carried the floor before it detached.
export function capacities(site:Site,s:Seats){
  const layout=buildLayout(site)
  const load=volume(whole(site,s.bottom))*materials[site.material].density
  return s.points.map(([x,z])=>{
    const column=layout.columns.find(c=>Math.abs(c.x-x)+Math.abs(c.z-z)<.02)
    return load*(column?.share??1/layout.columns.length)*materials[site.material].capacity
  })
}
export function hitPosts(site:Site,s:Seats,hit:Blow){
  const [x,y,z]=local(site,hit.at)
  const material=materials[site.material]
  const radius=hit.power<.24?.7:clamp(4.9*hit.power/material.absorb,1.75,8)
  const delta=s.points.map(([u,v])=>{
    const dist=Math.hypot(Math.max(0,Math.abs(x-u)-s.width*.5),Math.max(0,Math.abs(z-v)-s.width*.5),
      Math.max(0,s.bottom-y,y-s.top))
    return Math.max(0,1-dist/radius)**1.35*hit.power*1.59/material.absorb
  })
  return delta
}

export function wearPosts(s:Seats,delta:number[]){
  const points:XZ[]=[],loss:number[]=[],gone:XZ[]=[]
  s.points.forEach((p,i)=>{
    const strain=(s.loss?.[i]??0)+delta[i]
    if(strain>=.985)gone.push(p)
    else {points.push(p);loss.push(strain)}
  })
  return {gone,next:points.length?{...s,points,loss}:undefined}
}

// While a structure is rotating, Jolt integrates gravity around the pivot.
// When it comes to rest, project its mass back onto the posts it actually
// touches. A jam between two facades cannot turn a damaged column rigid.
export function pressure(site:Site,s:Seats,support:number[],bodies:LoadBody[],dt:number){
  const {points,width}=s
  const columns=points.map(([x,z])=>({x,z}))
  const corners=points.map(([x,z])=>world(site,[x,s.top,z]))
  const capacities=Float64Array.from(support,(c,i)=>c*(1-(s.loss?.[i]??0))**1.35)
  const mat=materials[site.material],n=points.length
  const loads=new Float64Array(n)
  for(const b of bodies){
    if(b.p[1]<site.base[1]+s.top-.08||length(b.v)+length(b.w)*Math.max(...extent(b.bounds))*.5>.58)continue
    const size=collisionSize(b.bounds)
    const touches=new Set<number>(),patch:XZ[]=[]
    for(let i=0;i<n;i++){
      const rel=undo(minus(corners[i],b.p),b.q)
      const margin=width*.48
      if(Math.abs(rel[0])>size[0]*.5+margin||Math.abs(rel[2])>size[2]*.5+margin||
        Math.abs(rel[1])>size[1]*.5+.12+margin*Math.min(1,Math.abs(b.q[0])+Math.abs(b.q[2])))continue
      touches.add(i);patch.push(points[i])
    }
    if(!patch.length)continue
    const [x,,z]=local(site,b.p)
    const pivot=bearing(patch,[x,z])
    const arm=Math.max(0,Math.hypot(x-pivot[0],z-pivot[1])-width*.54)
    const bending=1+Math.min(1.75,arm/Math.max(1,width*2))
    const reactions=equilibrium(columns,capacities,new Float64Array(n),touches,pivot,b.mass*bending)
    for(let i=0;i<n;i++)loads[i]+=reactions[i]
  }
  return points.map((_,i)=>{
    const excess=loads[i]/Math.max(.0001,capacities[i])-1
    return excess>.01?dt*Math.min(5,.95*Math.sqrt(excess))/mat.ductility:0
  })
}
