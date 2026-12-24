import {type V,type Site,type Bounds,type Pose,center,extent,volume,materials,turn,undo,plus,minus,scale,norm,cross,dot,clamp} from './model'
import {seeded} from '../seeded'

// When a hollow frame lands on its side, floors rack and connections tear
// out towards the impact face. Keep the original mass of each tributary bay.
// Splitting a solid cuboid without doing this preserves *all* the air space.
export function fold(site:Site,b:Bounds,pose:Pose,at:V,normal:V,speed:number,slots:number,packed=1,underLoad=false){
  const facing=undo(normal,pose.q)
  const axes=[0,1,2].sort((i,j)=>Math.abs(facing[j])-Math.abs(facing[i]))
  const [axis,u,v]=axes,size=extent(b)
  const depth=size[axis],side=Math.sign(facing[axis])
  const projected=speed*Math.abs(facing[axis]),material=materials[site.material]
  if((!underLoad&&projected<material.split*.66)||depth<2.12||volume(b)<19)return []
  // An end-on contact with a long upright column is a shear failure.
  if(axis===1&&depth>1.7*Math.max(size[u],size[v]))return []
  const mid=center(b)
  const contact=plus(mid,undo(minus(at,pose.p),pose.q))
  const random=seeded(Math.floor(at[0]*82+at[2]*1057+mid[1]*988+depth*101))
  const tiles=[b]
  const target=clamp(Math.ceil(size[u]*size[v]/(depth>6?42:28)),1,Math.max(1,slots))
  while(tiles.length<target){
    tiles.sort((a,b)=>volume(b)-volume(a))
    const old=tiles[0],width=extent(old)
    const i=width[u]>width[v]*(.88+.24*random())?u:v
    if(width[i]<3.36)break
    const cut=old.lo[i]+width[i]*(.31+.38*random())
    const lo:V=[...old.lo],hi:V=[...old.hi]
    hi[i]=lo[i]=cut
    tiles.splice(0,1,{lo:old.lo,hi},{lo,hi:old.hi})
  }
  const span=Math.hypot(size[u],size[v])
  const strength=material.split*(1.01+.31*material.ductility)
  // A torn frame lying on its side no longer has columns aligned with
  // gravity. Once the side yields, closing the open bays releases further
  // potential energy. No added impulse, and no failure on mere contact.
  const drop=axis===1?0:Math.max(0,depth-4.6*material.ductility)*Math.max(0,-normal[1])/packed
  const bays=tiles.map(tile=>{
    const c=center(tile)
    const run=Math.hypot(c[u]-contact[u],c[v]-contact[v])
    const load=projected*(1-.57*clamp(run/span,0,1))*(.79+random()*.43)
    const work=load**2+2*9.81*drop*(.37+random()*.56)
    const crush=work/(work+strength**2)
    const residual=clamp(1-crush*(.78+random()*.14),.14*packed,.85)
    const lo:V=[...tile.lo],hi:V=[...tile.hi]
    if(side<0)hi[axis]=lo[axis]+residual*depth
    else lo[axis]=hi[axis]-residual*depth
    const bounds={lo,hi}
    const share=volume(tile)/volume(b)
    const offset=turn(minus(center(bounds),mid),pose.q)
    const away=turn(minus(c,contact),pose.q)
    const slide=norm(minus(away,scale(normal,dot(away,normal))))
    const tangent=cross(normal,slide)
    const kick=Math.min(11,load*(.19+.28*random()))
    const scatter=plus(scale(slide,.55+random()*.38),scale(tangent,(random()-.5)*.88))
    const impulse=scale(plus(scatter,scale(normal,-random()*.68)),kick)
    const spin=scale(cross(normal,scatter),kick*(.75+random())/Math.max(2,...extent(bounds)))
    return {bounds,share,offset,spin,velocity:plus(cross(pose.w,offset),impulse)}
  })
  let drift:V=[0,0,0]
  for(const bay of bays)drift=plus(drift,scale(bay.velocity,bay.share))
  return bays.map(({bounds,share,offset,velocity,spin})=>({bounds,share,pose:{
    p:plus(pose.p,offset),q:pose.q,v:plus(pose.v,minus(velocity,drift)),w:plus(pose.w,spin)
  }}))
}

// The supported side of a toppled hollow building can yield under the
// sustained weight of the frame even after a gentle landing. Compare the
// vertical depth of open bays above that face with the material's capacity.
export function sideLoad(site:Site,b:Bounds,pose:Pick<Pose,'q'>){
  if(site.kind!=='building'||volume(b)<180)return false
  const axis=undo([0,-1,0],pose.q),dims=extent(b)
  if(Math.abs(axis[1])>.43||dims[1]<3)return false
  const i=Math.abs(axis[0])>Math.abs(axis[2])?0:2
  const mat=materials[site.material]
  return dims[i]*axis[i]**2>4.6*mat.ductility+mat.split**2/(2*9.81)
}

type Bay={bounds:Bounds;pose:Pose;share:number;compacted:boolean}
// A neighbouring roof can catch just one part of a falling frame. Separate
// that strip first, passing the original rigid velocity field to both ends.
// A broadside landing on flat ground can engage the full length at once.
export function foldContact(site:Site,b:Bounds,pose:Pose,at:V,normal:V,speed:number,slots:number,packed:number,obstacle:boolean):Bay[]{
  const size=extent(b),mid=center(b),facing=undo(normal,pose.q)
  const [i,j]=[0,1,2].sort((a,b)=>size[b]-size[a])
  const radius=clamp(.51*size[j]+.18*speed,5.8,20)
  const local=slots>=3&&size[i]>2*radius+7&&(obstacle||Math.abs(facing[i])*size[i]>3.5)
  const ends:Bay[]=[]
  const move=(bounds:Bounds)=>{
    const delta=turn(minus(center(bounds),mid),pose.q)
    return {bounds,pose:{...pose,p:plus(pose.p,delta),v:plus(pose.v,cross(pose.w,delta))},
      share:volume(bounds)/volume(b),compacted:false}
  }
  const lo:V=[...b.lo],hi:V=[...b.hi]
  if(local){
    const hit=clamp(mid[i]+undo(minus(at,pose.p),pose.q)[i],lo[i],hi[i])
    if(hit-radius>lo[i]+4.2){
      lo[i]=hit-radius
      const end:V=[...b.hi];end[i]=lo[i]
      ends.push(move({lo:b.lo,hi:end}))
    }
    if(hit+radius<hi[i]-4.2){
      hi[i]=hit+radius
      const end:V=[...b.lo];end[i]=hi[i]
      ends.push(move({lo:end,hi:b.hi}))
    }
  }
  const hit=move({lo,hi})
  const broken=fold(site,hit.bounds,hit.pose,at,normal,speed,slots-ends.length,packed)
  if(!broken.length)return []
  for(const bay of broken)ends.push({...bay,share:hit.share*bay.share,compacted:true})
  return ends
}
