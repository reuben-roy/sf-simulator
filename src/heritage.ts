import type * as T from 'three'
import {cityHall,cityHallMaterial} from './city-hall'
import {landmarks} from './landmarks'
import {ground} from './terrain'
import {Masonry} from './masonry'
import {ferryBuilding} from './ferry'
import type {Outdoors} from './outdoors'

type CloseUp={root:T.Group;tick?:(now:number,darkness:number)=>void}
export function historicDistrict(scene:T.Scene,paint:T.Material,air:Outdoors){
  const city=landmarks(ground)
  scene.add(city)
  function streetView(name:string,turn:number,build:(m:Masonry)=>CloseUp,finish?:()=>T.Material){
    const silhouette=city.getObjectByName(name)!
    const {x,z}=silhouette.position
    let near:CloseUp|undefined
    return (eye:T.Vector3,time:number)=>{
      const distance=(eye.x-x)**2+(eye.z-z)**2
      if(distance<546**2&&!near){
        near=build(new Masonry(finish?.()??paint,air))
        near.root.name=name+' · street view'
        near.root.position.copy(silhouette.position)
        near.root.rotation.y=silhouette.rotation.y+turn
        city.add(near.root)
      }
      if(!near)return
      near.root.visible=distance<526**2
      silhouette.visible=!near.root.visible
      if(near.root.visible)near.tick?.(time,air.uniforms.darkness.value)
    }
  }
  const ferry=streetView('Ferry Building',-Math.PI/2,ferryBuilding)
  const hall=streetView('San Francisco City Hall',Math.PI/2,cityHall,()=>cityHallMaterial(air))
  return (eye:T.Vector3,time:number)=>{
    hall(eye,time)
    ferry(eye,time)
  }
}
