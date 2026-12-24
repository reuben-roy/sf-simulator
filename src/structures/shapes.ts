import {type Bounds,type Site,type State,type GroundTile,type V,type Q,extent,center,world,whole,scale,yawQ,norm,isPole} from './model'
import {damageCells} from './lattice'
import type {Cuboid} from './rigid'

export function cuboid(s:Site,b:Bounds):Cuboid{
  const m=center(b),size=extent(b)
  const yaw=yawQ(s.yaw),g=s.grade
  if(g){
    if(s.clearance&&b.hi[1]<=s.clearance){
      size[1]=Math.max(.05,size[1]+g*m[2])
      m[1]=b.lo[1]+size[1]/2
    }else{
      // Incline only the deck. Piers reach its underside vertically.
      m[1]+=g*m[2]
      const pitch=-Math.atan(g)/2,c=Math.cos(pitch),t=Math.sin(pitch)
      const q:Q=[yaw[3]*t,yaw[1]*c,-yaw[1]*t,yaw[3]*c]
      size[2]*=Math.hypot(1,g)
      return {p:world(s,m),q,size}
    }
  }
  return {p:world(s,m),q:yaw,size,...(isPole(s)?{round:true}:{})}
}
export function pavement(t:GroundTile):Cuboid{
  const [x,y,z]=norm([-t.slopeX,1,-t.slopeZ])
  const f=Math.sqrt(2*(1+y)),q:Q=[z/f,0,-x/f,f*.5]
  const h=2.5
  const size:V=[t.side*Math.hypot(1,t.slopeX)+.15,h,t.side*Math.hypot(1,t.slopeZ)+.15]
  return {p:[t.x-x*h/2,t.height-y*h/2,t.z-z*h/2],q,size}
}
// Subtract a rectangular opening without overlapping colliders. All six
// remainders remain in the original local frame for picking and traversal.
export function subtract(body:Bounds,gap:Bounds){
  for(let i=0;i<3;i++)if(body.hi[i]<=gap.lo[i]+.001||body.lo[i]>=gap.hi[i]-.001)return [body]
  let lo:V=[...body.lo],hi:V=[...body.hi]
  const fragments:Bounds[]=[]
  for(const i of [1,0,2]){
    if(gap.lo[i]>lo[i]+.025){
      const end:V=[...hi];end[i]=gap.lo[i]
      fragments.push({lo:[...lo],hi:end})
      lo[i]=gap.lo[i]
    }
    if(gap.hi[i]<hi[i]-.025){
      const start:V=[...lo];start[i]=gap.hi[i]
      fragments.push({lo:start,hi:[...hi]})
      hi[i]=gap.hi[i]
    }
  }
  return fragments
}
export function openings(s:Site,state?:State){
  return state?.damage.length?damageCells(s,state).filter(c=>c.loss>=1).map(c=>c.bounds):[]
}
export function standing(s:Site,state?:State,holes?:Bounds[]):Bounds[]{
  const top=state?.top??s.size[1]
  if(top<=.01)return []
  if(s.clearance&&s.piers){
    const gone=new Map(state?.damage)
    const posts:Bounds[]=[]
    const r=s.kind==='tank'?.16:s.kind==='fuel'?.28:.72
    s.piers.forEach(([x,z],index)=>{
      if((gone.get(index)??0)<1)posts.push({lo:[x-r,0,z-r],hi:[x+r,s.clearance!,z+r]})
    })
    return [...posts,whole(s,s.clearance,top)]
  }
  let boxes=[whole(s,0,top)]
  if(s.portal){
    const w=s.portal/2
    boxes=subtract(boxes[0],{lo:[-w,0,-s.size[2]],hi:[w,top-4,s.size[2]]})
  }
  for(const gap of holes??openings(s,state))boxes=boxes.flatMap(b=>subtract(b,gap))
  return boxes
}
export function postBounds(state:State):Bounds[]{
  const support=state.bearings
  if(!support)return []
  const {points,width,bottom,top}=support,r=width*.5
  return points.map(([x,z])=>({lo:[x-r,bottom,z-r],hi:[x+r,top,z+r]}))
}
export function ledges(s:Site,state:State){
  const seat=state.bearings
  return seat?seat.points.map(([x,z]):Cuboid=>({
    p:world(s,[x,(seat.bottom+seat.top)*.5,z]),q:yawQ(s.yaw),size:[seat.width,seat.top-seat.bottom,seat.width],
  })):[]
}
export const collisionSize=(bounds:Bounds)=>scale(extent(bounds),.976)
