import * as T from 'three'
import {closeFuel,forecourtY} from './fuel'
import {texture} from './geometry'
import type {World} from './world'

// Only the dispenser beside the player needs an animated display. All
// other faces are printed into the neighborhood's existing sign atlas.
export function fuelMeter(scene:T.Scene){
  const map=texture(()=>{},512,153)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  const screen=new T.Mesh(new T.PlaneGeometry(.713,.211),new T.MeshBasicMaterial({map}))
  screen.visible=false
  scene.add(screen)
  const g:CanvasRenderingContext2D=map.image.getContext('2d')!
  let target=0,start=0,prev=-1,step=-1
  const paint=(amount:number)=>{
    const cents=Math.round(amount*100)
    if(cents===prev)return
    prev=cents
    g.fillStyle='#c7d2a6';g.fillRect(0,0,512,153)
    g.fillStyle='#252d26'
    g.textBaseline='middle'
    for(const [i,key] of ['SALE   $','GALLONS'].entries()){
      g.textAlign='left';g.font='bold 32px Arial';g.fillText(key,17,43+i*70)
      g.textAlign='right';g.font='bold 66px monospace'
      g.fillText(i?(cents/500).toFixed(3):(cents/100).toFixed(2),494,45+i*69)
    }
    g.fillRect(14,76,483,2)
    map.needsUpdate=true
  }
  return (w:World,x:number,z:number,now:number)=>{
    if(step!==w.step){
      const fresh=step>=0
      step=w.step
      const marks=w.people[w.lead].marks
      const lot=marks.fillStep===step&&closeFuel([x,z],6.4)
      screen.visible=!!lot&&marks.fillAt===Number.parseInt(lot.code,16)
      if(lot&&screen.visible){
        const [u,d]=lot.local(x,z)
        const index=lot.islands.length===1||u<0?0:1
        const island=lot.islands[index],side=d>=0?1:-1
        const [px,pz]=lot.at(island+(index?.249:-.249)+side*.018,side*.356)
        const h=forecourtY(...lot.at(island,0),lot)
        screen.position.set(px,h+1.801,pz)
        screen.rotation.y=lot.yaw+(d<0?Math.PI:0)
        target=marks.fillPrice
        start=now-(fresh?0:2000)
        prev=-1
      }
    }
    if(!screen.visible)return ''
    const elapsed=Math.min(1,(now-start)/(850+target*44))
    paint(target*elapsed)
    return (prev/100).toFixed(2)
  }
}
