import seams from './seams.json'
import {type Bounds,type Pose,type V,type Block,type Site,center,extent,plus,minus,scale,cross,turn,undo,volume,clamp,norm,materials,isPost} from './model'

export type Part={bounds:Bounds;pose:Pose}
function slice(b:Bounds,axis:number,fractions:number[]):Bounds[]{
  let last=b.lo[axis]
  return [...fractions,1].map(t=>{
    const lo:V=[...b.lo],hi:V=[...b.hi]
    lo[axis]=last
    last=hi[axis]=b.lo[axis]+t*(b.hi[axis]-b.lo[axis])
    return {lo,hi}
  })
}

// Subdivide in the rest frame, then transform centres and inherit the
// rigid field v + omega x r. Fracture releases only a fraction of the impact
// energy. Its radial expansion is balanced about the parent centre of mass.
export function split(site:Site,block:Block,pose:Pose,impact:V,speed:number,slots:number):Part[]{
  const {bounds:b,generation}=block
  const size=extent(b),mid=center(b)
  const [a,c,d]=[0,1,2].sort((u,v)=>size[v]-size[u])
  if(slots<2||generation>=3||size[a]<3.3||isPost(site)||site.kind==='car'||site.kind==='generator'||site.kind==='turret')return []
  const hit=undo(minus(impact,pose.p),pose.q)
  const w=hit[a]/size[a]+.5
  const n=Math.min(slots,clamp(Math.round(size[a]/Math.max(3.4,size[c]*.88)),2,5))
  const hash=(Math.round(Math.abs(impact[0]*11+impact[2]*17+mid[a]))%8)*4
  const strips=size[c]>4.6&&slots>=n*2?slice(b,c,seams[hash]):[b]
  const fragments:Bounds[]=[]
  for(const [i,strip] of strips.entries()){
    const bays=size[d]>7.5&&slots>=n*4?slice(strip,d,seams[(hash+4*(1+i))%32]):[strip]
    for(const [j,bay] of bays.entries()){
      // Different bracing lines fail on different floors, so a broken
      // section never separates into four identical horizontal rings.
      const seam=seams[(hash+4*(i+2*j))%32+n-2]
      fragments.push(...slice(bay,a,w<.5?seam:seam.map(x=>1-x).reverse()))
    }
  }
  const impulse=Math.min(7,speed*(.32-.11*materials[site.material].ductility))
  let drift:V=[0,0,0]
  const shifts=fragments.map(bounds=>{
    const separation=turn(minus(center(bounds),mid),pose.q)
    const outward=norm([separation[0],separation[1]*.38,separation[2]])
    const toContact=minus(impact,pose.p)
    const proximity=1/(1+Math.hypot(...minus(toContact,separation))/Math.max(...size))
    const v=scale(outward,impulse*(.44+.89*proximity))
    drift=plus(drift,scale(v,volume(bounds)/volume(b)))
    const axis=cross(norm(separation),norm(toContact))
    const spin=scale(axis,impulse*proximity*1.53/Math.max(1.5,...extent(bounds)))
    return {bounds,v,separation,spin}
  })
  return shifts.map(({bounds,v,separation,spin})=>({
    bounds,pose:{
      p:plus(pose.p,separation),q:pose.q,
      v:plus(plus(pose.v,cross(pose.w,separation)),minus(v,drift)),w:plus(pose.w,spin),
    },
  }))
}

// Axial failure leaves unevenly compacted bays. The part of the footprint
// nearest the impact crushes further and receives the sharpest upward kick.
// Keep mass fractions by occupied plan area, not by the new compressed depth.
export function crush(site:Site,b:Bounds,pose:Pose,at:V,speed:number,slots:number){
  const [w,h,d]=extent(b),mid=center(b)
  const pivot=plus(mid,undo(minus(at,pose.p),pose.q))
  const zones=[b]
  const goal=clamp(Math.ceil(w*d/31),2,slots)
  let seed=(Math.abs(at[0]*581+at[2]*337+at[1]*53)*419)|0
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  while(zones.length<goal){
    zones.sort((a,b)=>volume(b)-volume(a))
    const patch=zones[0],[x,,z]=extent(patch)
    const axis=x>z*(.85+random()*.32)?0:2
    if(Math.max(x,z)<3.34)break
    zones.splice(0,1,...slice(patch,axis,[.33+random()*.34]))
  }
  const shards=zones.map(bounds=>{
    const dx=center(bounds)[0]-pivot[0],dz=center(bounds)[2]-pivot[2]
    const share=volume(bounds)/volume(b)
    const locality=1-clamp(Math.hypot(dx,dz)/Math.hypot(w,d),0,1)
    const depth=h*clamp(.56+random()*.89-locality*.41,.28,1.26)
    const hi:V=[...bounds.hi]
    hi[1]=bounds.lo[1]+depth
    const region={lo:bounds.lo,hi}
    const offset=turn(minus(center(region),mid),pose.q)
    const axis=turn(norm([dx,0,dz]),pose.q)
    const impulse=Math.min(12,speed*(.26+random()*.6)/Math.sqrt(materials[site.material].absorb))*(.62+.61*locality)
    const kick=plus(scale(axis,impulse),[0,impulse*(.24+.76*random()),0])
    const spin=scale(cross([0,1,0],axis),impulse*(1.3+random()*2.7)/Math.max(2,...extent(region)))
    return {bounds:region,share,offset,kick,spin}
  })
  let drift:V=[0,0,0]
  for(const shard of shards)drift=plus(drift,scale(shard.kick,shard.share))
  drift[1]=0
  return shards.map(({bounds,share,offset,kick,spin})=>({
    bounds,share,pose:{p:plus(pose.p,offset),q:pose.q,w:plus(pose.w,spin),
      v:plus(plus(pose.v,cross(pose.w,offset)),minus(kick,drift))},
  }))
}
