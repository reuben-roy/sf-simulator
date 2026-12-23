import * as T from 'three'
import {puestos} from './puestos'
import {brickCourt} from './mission-floor'
import {missionCorner} from './plaza'
import type {Finishes} from './workshop'
import {streetPrint} from './mission-signs'
import {underground} from './plaza-architecture'
import type {Outdoors} from './outdoors'

export function mission(scene:T.Scene,kit:Finishes,air:Outdoors,shadow:Parameters<typeof puestos>[3],signal:AbortSignal){
  let root:T.Group|undefined
  let market:ReturnType<typeof puestos>|undefined
  const visit=(x:number,z:number)=>{
    const {cx,cz,yaw}=missionCorner
    const near=(x-cx)**2+(z-cz)**2<134**2
    if(root){root.visible=near;return}
    if(!near)return
    root=new T.Group()
    root.name='24th and Mission plazas'
    root.position.set(cx,0,cz);root.rotation.y=yaw
    scene.add(root)
    const ink=streetPrint()
    brickCourt(root,air,kit)
    underground(root,kit,ink)
    market=puestos(root,kit,ink,shadow,signal)
    root.add(ink.signs())
  }
  return {visit,tick:(t:number,dt:number,x:number,z:number)=>{
    if(root?.visible)market?.(t,dt,[x,z])
  }}
}
