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
