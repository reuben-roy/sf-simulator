import * as T from 'three'
import type {V} from './model'

// A light belongs to a short run of triangles in one bay. Bake the spill
// only when those triangles change. This keeps it off walls in the next room
// and adds no scene lights, shadow maps or extra draws when a shop opens up.
export type FixtureLight={at:V;first:number;end:number;bulb:number;cool?:boolean}
export function exposedLighting(g:T.BufferGeometry,lamps:FixtureLight[]=[]){
  const p=g.getAttribute('position')
  const rgb=new Uint8Array(p.count*3)
  for(const {at:[x,y,z],first,end,bulb,cool} of lamps){
    for(let i=first;i<end;i++){
      const d=(p.getX(i)-x)**2+(p.getY(i)-y)**2+(p.getZ(i)-z)**2
      const light=i>=bulb?1:Math.max(0,.34/(1+d*1.35)-.019)
      if(light<=0)continue
      const k=i*3
      rgb[k]=Math.max(rgb[k],Math.round(light*(cool?172:255)))
      rgb[k+1]=Math.max(rgb[k+1],Math.round(light*(cool?215:149)))
      rgb[k+2]=Math.max(rgb[k+2],Math.round(light*(cool?255:54)))
    }
  }
  g.setAttribute('fixtureLight',new T.BufferAttribute(rgb,3,true))
}
