import type {Collider} from './buildings'
import {distance,type XY} from './terrain'
import {obstacle,type staticDistrict} from './locomotion'
import type {Front} from './fronts'
import {meetingLane} from './encounters'

import type {Doorway,Landing} from './pathways'
import {roomPath} from './room-path'

// A tap on a stoop approaches the flight from its foot. A straight line
// through a visitor or the side of the stairs should never be necessary.
export function homeWalk(
  from:XY,door:Doorway,area:ReturnType<typeof staticDistrict>&{trunks?:XY[];stairs?:Landing[]},
  visitors:XY[],coffee?:XY,encounter?:XY,
){
  const yaw=door.yaw,ax=Math.sin(yaw),az=Math.cos(yaw)
  const sx=door.sill[0],sz=door.sill[1],run=.392+door.stairs*.286
  const out=(from[0]-sx)*ax+(from[1]-sz)*az
  const onFlight=door.stairs&&out<run&&Math.abs((from[0]-sx)*az-(from[1]-sz)*ax)<.64
  const foot:XY=!door.stairs||onFlight?door.p:[sx+ax*(run+.405),sz+az*(run+.405)]
  const center:XY=[(from[0]+foot[0])*.5,(from[1]+foot[1])*.5]
  const houses=area.houses.filter(h=>Math.hypot(h.x-center[0],h.z-center[1])<h.r+18)
  const parked=area.parked.filter(h=>distance(h.p,center)<20)
  const district={houses,parked,dynamic:area.dynamic}
  const trees=area.trunks?.filter(p=>distance(p,center)<17)
  const flights=area.stairs?.filter(s=>Math.hypot(s.x-center[0],s.z-center[1])<21&&Math.hypot(s.x-sx,s.z-sz)>.62)
  function onStairs(p:XY,s:Landing){
    const x=p[0]-s.x,z=p[1]-s.z
    const out=x*s.dz-z*s.dx
    return out>=0&&out<s.run+.14&&Math.abs(x*s.dx+z*s.dz)<s.half+.19
  }
  const stairs=flights?.filter(s=>!onStairs(from,s)&&!onStairs(foot,s))
  const l=distance(from,foot),margin=Math.min(4.2,1.9+l*.29)
  const way=roomPath({
    halfWidth:Math.abs(foot[0]-from[0])*.5+margin,
    length:Math.abs(foot[1]-from[1])*.5+margin,cell:.32,
    clear(a,b){
      const p:XY=[a+center[0],b+center[1]]
      if(visitors.some(v=>distance(p,v)<(encounter===v?1.291:.807))||trees?.some(t=>distance(p,t)<.386))return false
      return !stairs?.some(s=>onStairs(p,s))&&!obstacle(p,district,coffee)
    },
  },{x:from[0]-center[0],z:from[1]-center[1]},{x:foot[0]-center[0],z:foot[1]-center[1]})
  const points=way.map(({x,z}):XY=>[x+center[0],z+center[1]])
  if(foot===door.p&&points.length&&distance(points.at(-1)!,door.p)<.11)points.pop()
  return points
}

// Assign each home to a door on its own side of the street. Never send
// someone through a wall to reach a physically closer entrance.
export function findDoorway(at:XY,doors:Doorway[],houses:Collider[],resident?:number){
  let best=Infinity,result:Doorway|undefined
  for(const door of doors){
    const {p,sill,yaw}=door
    const d=distance(sill,at)
    if(d>21.41||d<.37)continue
    const facing=((at[0]-sill[0])*Math.sin(yaw)+(at[1]-sill[1])*Math.cos(yaw))/d
    if(facing<.077)continue
    const score=d+(1-facing)*1.57-(resident&&door.resident===(resident===35?34:resident)?22:0)
    if(score<best&&!acrossWall(p,at,houses)){
      best=score
      result=door
    }
  }
  return result
}

// A visible head in the viewfinder is a poor substitute for a clear path
// between two people. Check every intervening footprint, even a thin corner.
export function acrossWall(a:XY,b:XY,houses:Collider[]){
  const dx=b[0]-a[0],dz=b[1]-a[1]
  const l=dx*dx+dz*dz
  if(l<.001)return false
  for(const h of houses){
    const x=h.x-a[0],z=h.z-a[1]
    const t=Math.min(1,Math.max(0,(x*dx+z*dz)/l))
    if((x-t*dx)**2+(z-t*dz)**2>h.r*h.r)continue
    const pts=h.points
    let p=pts[pts.length-1]
    for(const q of pts){
      const ux=q[0]-p[0],uz=q[1]-p[1],d=dx*uz-dz*ux
      if(Math.abs(d)>.00001){
        const px=p[0]-a[0],pz=p[1]-a[1]
        const t=(px*uz-pz*ux)/d
        if(t>.0001&&t<.9999){
          const u=(px*dz-pz*dx)/d
          if(u>=0&&u<=1)return true
        }
      }
      p=q
    }
  }
  return false
}

// At a doorway keep company alongside the building. Elsewhere keep the
// original blocking when the whole group fits and the street permits it.
export function sidewalkGroup(origin:XY,area:ReturnType<typeof staticDistrict>,shop?:Front,meeting?:XY,cart?:XY){
  const road=meetingLane(origin)
  const taken:XY[]=meeting?[meeting]:[]
  const candidate=(p:XY)=>{
    if(distance(p,origin)<2.83||road(p)||taken.some(q=>distance(q,p)<1.27))return
    if(shop&&distance(p,shop.door)<1.89)return
    if(obstacle(p,area,cart)||acrossWall(origin,p,area.houses))return
    for(const n of [-.38,.38]){
      if(obstacle([p[0]+n,p[1]],area,cart)||obstacle([p[0],p[1]+n],area,cart))return
    }
    const d=distance(p,origin)
    for(let v=.52/d;v<1;v+=.52/d)if(obstacle([origin[0]+(p[0]-origin[0])*v,origin[1]+(p[1]-origin[1])*v],area,cart))return
    taken.push(p)
    return p
  }
  return (i:number,original:XY):XY|undefined=>{
    if(shop){
      const s=Math.sin(shop.angle),c=Math.cos(shop.angle)
      for(const j of [i,0,1,2,3,4,5]){
        const u=([-.375,.39,-.214,.242,-.588,.561][j])*shop.width
        for(const v of [1.53,2.47,3.27]){
          const p=candidate([shop.center[0]+u*c+v*s,shop.center[1]-u*s+v*c])
          if(p)return p
        }
      }
    }
    if(candidate(original))return original
    const a=Math.atan2(original[0]-origin[0],original[1]-origin[1])
    for(const d of [5.35,7.71,4.16,9.12,3.38,12.51]){
      for(let k=0;k<22;k++){
        const t=a+Math.ceil(k/2)*(k%2?1:-1)*.2856
        const p=candidate([origin[0]+d*Math.sin(t),origin[1]+d*Math.cos(t)])
        if(p)return p
      }
    }
  }
}
