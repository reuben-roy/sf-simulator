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
  const seam=seams[hash+n-2]
  const pieces=slice(b,a,w<.5?seam:seam.map(x=>1-x).reverse())
  const fragments:Bounds[]=[]
  const splitAcross=size[c]>4.6&&slots>=n*2
  for(const [i,cut] of pieces.entries()){
    const pieces2=splitAcross?slice(cut,c,seams[(hash+4*i)%32]):[cut]
    for(const p of pieces2){
      if(size[d]>7.5&&slots>=n*4)fragments.push(...slice(p,d,seams[(hash+4*(1+i))%32]))
      else fragments.push(p)
    }
  }
  const impulse=Math.min(7,speed*(.32-.11*materials[site.material].ductility))
  let drift:V=[0,0,0]
  const shifts=fragments.map(bounds=>{
    const separation=turn(minus(center(bounds),mid),pose.q)
    const outward=norm([separation[0],separation[1]*.38,separation[2]])
    const v=scale(outward,impulse)
    drift=plus(drift,scale(v,volume(bounds)/volume(b)))
    return {bounds,v,separation}
  })
  return shifts.map(({bounds,v,separation})=>({
    bounds,pose:{
      p:plus(pose.p,separation),q:pose.q,
      v:plus(plus(pose.v,cross(pose.w,separation)),minus(v,drift)),w:pose.w,
    },
  }))
}
