import {ground} from '../terrain'
import {highrise} from '../structures/yard'
import {siteID,type Snapshot} from '../structures/model'
import {Vector3} from 'three'
import type {Backlot} from './backlot'
import {angle,clamp,heading,middle,type Target} from './space'

// G moves the crosshair once. Aim always returns to the player immediately.
// Prefer a set piece on the same block to an unremarkable wall at arm's reach.
export function nextTarget(lot:Backlot,origin:Vector3,yaw:number,pitch:number,seen:Set<object>,gun?:Target){
  const forward=heading(yaw,pitch)
  const candidates:{t:Target;goal:Vector3;cost:number}[]=[]
  for(const t of lot.targets.values()){
    const fragment=t.kind==='rubble'
    if(t===gun||!t.bearing&&lot.resolve(t)!==t||fragment&&(!t.box||Math.max(...t.box.size)<4.25))continue
    const goal=middle(t)
    if(t.kind==='building'&&!t.bearing)goal.y=t.top-Math.min(3.6,(t.top-t.bottom)*.14)
    const course=t.x===highrise[0]&&t.z===highrise[1]&&origin.z>2770
    if(course)goal.set(t.x+12*Math.sign(origin.x-t.x),ground(t.x,t.z)+1.38,t.z)
    const delta=goal.clone().sub(origin),range=delta.length()
    if(range<6||range>248)continue
    if(Math.abs(delta.y)/range>(gun?.86:.966))continue
    const dot=delta.normalize().dot(forward)
    const feature=t.kind==='tank'||t.kind==='fuel'
    if(!feature&&dot<-.37)continue
    const weight=course?-8:t.bearing?-.6:fragment?.95:feature?-2.37:t.kind==='building'?.51:t.kind==='car'?.31:t.kind==='sign'||t.kind==='mast'||t.kind==='light'||t.kind==='hydrant'?1.4:0
    const cost=weight+range*.011+(1-dot)*1.24
    candidates.push({t,goal,cost})
  }
  candidates.sort((a,b)=>a.cost-b.cost)
  for(let attempt=0;attempt<2;attempt++){
    let count=0
    for(const {t,goal} of candidates){
      if(seen.has(t.key))continue
      if(++count>40)break
      const delta=goal.clone().sub(origin)
      const hit=lot.cast(origin,delta.clone().normalize(),delta.length()+.15,gun?.key)
      if(!hit.target||hit.target!==t&&lot.resolve(hit.target)!==t||hit.distance<5.6)continue
      seen.add(t.key)
      return {goal,t}
    }
    if(!seen.size)break
    seen.clear()
  }
}

const towerID=siteID('building',...highrise)
// Measure the angular span of the actual moving sections about the tower's
// foundation. Working relative to the base also handles crossing ±π.
export function yardView(eye:Vector3,aspect:number,parts:Iterable<Target>,records:ReadonlyMap<string,Snapshot>){
  const [x,z]=highrise
  const yaw=Math.atan2(x-eye.x,z-eye.z)
  const distance=Math.hypot(x-eye.x,z-eye.z)
  const radius=Math.atan2(15,distance)
  let left=-radius,right=radius,top=-Infinity,bottom=0
  const tower=records.get(towerID)
  if(tower&&tower.state.top>0){
    const base=tower.site.base[1]-eye.y
    bottom=Math.atan2(base,distance)
    top=Math.atan2(base+tower.state.top,distance)
  }
  for(const t of parts){
    if(t.site?.id!==towerID||!t.box||!t.corners)continue
    const [w,h,d]=t.box.size
    if(w*h*d<85)continue
    for(const [cx,cy,cz] of t.corners){
      const dx=cx-eye.x,dz=cz-eye.z
      const offset=angle(Math.atan2(dx,dz)-yaw)
      if(Math.abs(offset)>1.3)continue
      const tilt=Math.atan2(cy-eye.y,Math.hypot(dx,dz))
      left=Math.min(left,offset);right=Math.max(right,offset)
      top=Math.max(top,tilt);bottom=Math.min(bottom,tilt)
    }
  }
  if(!Number.isFinite(top))return
  const width=(right-left)*.5
  const fov=2*Math.atan(Math.tan(width+.04)/(.84*aspect))*180/Math.PI
  return {yaw:yaw+(left+right)*.5,pitch:clamp((top+bottom)*.5,-.095,.21),fov:clamp(fov,aspect<1?73:62,108)}
}

// Looking down from the chute needs enough room to see past the trailing edge.
export const canopyOffset=(pitch:number)=>clamp((-pitch-.41)*3.52,0,3.52)

// Solve for the over-the-shoulder camera's lateral displacement. A simple
// look-at from Vale's feet puts the cursor beside narrow or nearby targets.
export function sight(origin:Vector3,goal:Vector3,yaw:number,shoulder:number,gun=false,chute=false){
  const {x,y,z}=goal.clone().sub(origin)
  const h=Math.max(.1,Math.hypot(x,z))
  const correction=Math.asin(clamp(shoulder/h,-.94,.94))
  const depth=h*Math.cos(correction)
  let pitch=Math.atan2(y,depth)
  if(chute)for(let i=0;i<4;i++)pitch=Math.atan2(y,depth+canopyOffset(pitch))
  return {
    yaw:yaw+angle(Math.atan2(x,z)+correction-yaw),
    pitch:clamp(pitch,gun?-1.091:-1.36,gun?1.14:1.32),
  }
}
