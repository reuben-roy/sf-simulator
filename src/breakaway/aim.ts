import {Vector3} from 'three'
import type {Backlot} from './backlot'
import {angle,clamp,heading,middle,type Target} from './space'

// G moves the crosshair once. Aim always returns to the player immediately.
// Prefer a set piece on the same block to an unremarkable wall at arm's reach.
export function nextTarget(lot:Backlot,origin:Vector3,yaw:number,pitch:number,seen:Set<object>,gun?:Target){
  const forward=heading(yaw,pitch)
  const candidates:{t:Target;goal:Vector3;cost:number}[]=[]
  for(const t of lot.targets.values()){
    if(t===gun||lot.resolve(t)!==t)continue
    const goal=middle(t)
    if(t.kind==='building')goal.y=t.top-Math.min(3.6,(t.top-t.bottom)*.14)
    const delta=goal.clone().sub(origin),range=delta.length()
    if(range<6||range>248)continue
    if(Math.abs(delta.y)/range>(gun?.86:.966))continue
    const dot=delta.normalize().dot(forward)
    const feature=t.kind==='tank'||t.kind==='fuel'
    if(!feature&&dot<-.37)continue
    const weight=feature?-2.37:t.kind==='building'?.51:t.kind==='car'?.31:0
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
      if(!hit.target||lot.resolve(hit.target)!==t||hit.distance<5.6)continue
      seen.add(t.key)
      return {goal,t}
    }
    if(!seen.size)break
    seen.clear()
  }
}

// Solve for the over-the-shoulder camera's lateral displacement. A simple
// look-at from Vale's feet puts the cursor beside narrow or nearby targets.
export function sight(origin:Vector3,goal:Vector3,yaw:number,shoulder:number,gun=false){
  const {x,y,z}=goal.clone().sub(origin)
  const h=Math.max(.1,Math.hypot(x,z))
  const correction=Math.asin(clamp(shoulder/h,-.94,.94))
  return {
    yaw:yaw+angle(Math.atan2(x,z)+correction-yaw),
    pitch:clamp(Math.atan2(y,h*Math.cos(correction)),gun?-1.091:-1.36,gun?1.14:1.32),
  }
}
