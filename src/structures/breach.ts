import {type V,type Site,type Blow,type Block,type Pose,type Bounds,type Scar,plus,minus,scale,extent,center,turn,undo,volume,cross,norm,length,clamp,materials,isPost} from './model'
import type {Part} from './split'

const axes=[0,1,2]
const contains=(b:Bounds,p:V)=>axes.every(i=>b.lo[i]<=p[i]&&p[i]<=b.hi[i])
export function inherit(b:Bounds,parent?:Pick<Block,'scars'|'compacted'>){
  const scars=parent?.scars?.filter(mark=>contains(b,mark.at))
  return {...(scars?.length?{scars}:{}),...(parent?.compacted?{compacted:true}:{})}
}

function trim(b:Bounds,i:number,value:number,lower:boolean):Bounds{
  const lo:V=[...b.lo],hi:V=[...b.hi]
  if(lower)lo[i]=value
  else hi[i]=value
  return {lo,hi}
}

// Peel away only the struck face. The back span remains continuous and
// carries the next impact. Even with two slots a large body can lose a bay.
function carve(bounds:Bounds,axis:number,sign:number,at:V,r:number,slots:number){
  const side=axes.filter(a=>a!==axis).sort((a,b)=>extent(bounds)[b]-extent(bounds)[a])
  const rest:Bounds[]=[]
  let core=bounds
  const face=sign>0?bounds.hi[axis]:bounds.lo[axis]
  const depth=face-sign*r*1.47
  const slice=(i:number,d:number,lower:boolean)=>{
    if(rest.length+1>=slots||d<=core.lo[i]+.49||d>=core.hi[i]-.49)return
    rest.push(trim(core,i,d,!lower))
    core=trim(core,i,d,lower)
  }
  if(extent(bounds)[axis]>r*1.47+.76)slice(axis,depth,sign>0)
  for(const i of side){
    const radius=r*(i===1?.83:1)
    slice(i,at[i]-radius,true)
    slice(i,at[i]+radius,false)
  }
  const burst=[core]
  // The punched bay itself breaks along shorter seams. Avoid long bars
  // when only one dimension of a remnant is still building-sized.
  while(burst.length+rest.length<slots&&burst.length<4){
    burst.sort((a,b)=>volume(b)-volume(a))
    const big=burst[0],size=extent(big)
    const i=axes.reduce((a,b)=>size[b]>size[a]?b:a)
    if(size[i]<1.75)break
    const f=.5+.12*Math.sin(at[0]*31+at[2]*59+burst.length)
    const d=big.lo[i]+size[i]*f
    burst.splice(0,1,trim(big,i,d,true),trim(big,i,d,false))
  }
  return {rest,burst}
}

// Surface damage is independent of the collision-speed fracture limit.
// A glancing round only contributes to an existing hole if it is nearby.
export function breach(site:Site,block:Block,pose:Pose,blow:Blow,slots:number):Part[]{
  const {bounds}=block,mid=center(bounds),size=extent(bounds)
  if(blow.power<=0||isPost(site)||site.kind==='car'||site.kind==='generator'||site.kind==='turret'||Math.max(...size)<2.32)return []
  const relative=undo(minus(blow.at,pose.p),pose.q)
  const local=plus(relative,mid)
  const axis=axes.reduce((i,j)=>Math.abs(relative[i])/size[i]>Math.abs(relative[j])/size[j]?i:j)
  const sign=relative[axis]>0?1:-1
  const at=local.map((x,i)=>clamp(x,bounds.lo[i],bounds.hi[i])) as V
  at[axis]=sign>0?bounds.hi[axis]:bounds.lo[axis]
  const mat=materials[site.material]
  const strength=mat.absorb*clamp(.78+Math.min(...size)*.041,.82,1)
  const scars=block.scars??[]
  const radius=clamp(2.04/Math.sqrt(mat.absorb),1.3,2.6)
  let nearest:Scar|undefined,distance=radius
  for(const s of scars){
    const d=length(minus(at,s.at))
    if(d<distance){distance=d;nearest=s}
  }
  const dose=blow.power*(blow.mode==='direct'?1:.66)/strength
  const loss=(nearest?.loss??0)+dose
  block.scars=scars.filter(s=>s!==nearest)
  if(loss<1){
    if(block.scars.length>=24)block.scars.splice(0,1)
    block.scars.push({at,loss})
    return []
  }
  const r=clamp((1.86+blow.power*.87)/Math.sqrt(mat.absorb),1.85,3.6)
  const {rest,burst}=carve(bounds,axis,sign,at,r,Math.max(2,slots))
  if(rest.length+burst.length<2)return []
  const normal:V=[0,0,0];normal[axis]=sign
  const outward=turn(normal,pose.q)
  const ejectCentre=turn(minus(center(burst[0]),mid),pose.q)
  const impulse=clamp(3+blow.power*6.8,3,17)
  const parts:Part[]=[]
  let momentum:V=[0,0,0]
  for(const b of [...rest,...burst]){
    const offset=turn(minus(center(b),mid),pose.q)
    const distance=length(minus(plus(pose.p,offset),blow.at))
    const spread=norm(minus(offset,ejectCentre))
    const shock=burst.includes(b)?impulse:Math.min(1.15,impulse*.54/(1+distance))
    const kick=scale(plus(plus(outward,scale(spread,.48)),[0,.33,0]),shock)
    momentum=plus(momentum,scale(kick,volume(b)/volume(bounds)))
    const spin=scale(cross(norm(minus(blow.at,plus(pose.p,offset))),kick),.9/Math.max(1,...extent(b)))
    parts.push({bounds:b,pose:{p:plus(pose.p,offset),q:pose.q,w:plus(pose.w,spin),
      v:plus(plus(pose.v,cross(pose.w,offset)),kick)}})
  }
  // Balance ejected material against the recoil of the retained section.
  // The launcher impulse itself has already been applied at the impact.
  for(const child of parts)child.pose.v=minus(child.pose.v,momentum)
  return parts
}
