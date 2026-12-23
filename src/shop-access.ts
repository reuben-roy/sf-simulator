import type {Ray} from 'three'
import {fronts,venueKind,type Front as Venue} from './fronts'
import type {ShopDoor,Doorway} from './pathways'
import type {Collider} from './buildings'
import {distance,type XY} from './terrain'
import {acrossWall,homeWalk} from './pavement-talk'
import {obstacle} from './locomotion'
import {overlaps,type Box} from './clearance'
import type {District} from './driving'
import {diningLabel} from './food-fronts'
import {shopNames} from './shop-names'

type Front={sill:XY;yaw:number;height:number;p:XY}
export type VenueEntry=Front&{venue:Venue;center:XY;width:number}
export type StreetEntry=ShopDoor|VenueEntry
export const venueEntries:VenueEntry[]=fronts.filter(f=>venueKind(f.id)).map(venue=>({
  venue,p:venue.door,center:venue.center,sill:venue.center,width:venue.width,height:venue.level,yaw:venue.angle
}))
export const shopName=(slot:number)=>shopNames[slot%12][Math.floor(slot/12)]
export const shopTitle=(d:ShopDoor)=>diningLabel(d)??shopName(d.slot)
export const foodShop=(slot:number)=>[1,5,7,9,10].includes(slot%12)
export function frontage(d:Front,q:XY){
  const x=q[0]-d.sill[0],z=q[1]-d.sill[1]
  return x*Math.sin(d.yaw)+z*Math.cos(d.yaw)
}
function lateral(d:Front,q:XY,center:XY){
  return (q[0]-center[0])*Math.cos(d.yaw)-(q[1]-center[1])*Math.sin(d.yaw)
}
function intersects(door:Front,at:XY,dx:number,dz:number,center:XY,half:number){
  const f=frontage(door,at)
  const towards=-Math.sin(door.yaw)*dx-Math.cos(door.yaw)*dz
  if(f<-.04||towards<.053)return
  const t=Math.max(.001,f/towards)
  return Math.abs(lateral(door,[at[0]+t*dx,at[1]+t*dz],center))<=half?t:undefined
}
export function pickWindow<T extends Front>(ray:Ray,doors:T[],at:XY,houses:Collider[]){
  const {origin:o,direction:d}=ray
  let best=34,selected:T|undefined
  for(const door of doors){
    if(distance(door.p,at)>27||frontage(door,at)<-.15)continue
    const shop='center' in door&&'width' in door
    const t=intersects(door,[o.x,o.z],d.x,d.z,shop?door.center as XY:door.sill,shop?Number(door.width)/2:.854)
    if(!t||t>=best)continue
    const h=o.y+t*d.y-door.height
    if(h<-.25||h>(shop?3.324:2.54)||acrossWall(at,door.p,houses))continue
    selected=door;best=t
  }
  return selected
}
export function streetShop<T extends StreetEntry>(at:XY,yaw:number,shops:T[],houses:Collider[]){
  let choice:T|undefined,best=24
  const dx=Math.sin(yaw),dz=Math.cos(yaw)
  for(const door of shops){
    if(Math.abs(at[0]-door.center[0])>18||Math.abs(at[1]-door.center[1])>18)continue
    const d=distance(at,door.p)
    if(d>18||frontage(door,at)<-.08)continue
    const hit=intersects(door,at,dx,dz,door.center,door.width*.5)
    if(d>1.67&&(!hit||hit>17.6))continue
    // A doorstep wins over an oblique sight line into the next shop.
    const score=d<.96?d-1:hit??d+17
    if(score>=best||acrossWall(at,door.p,houses))continue
    choice=door;best=score
  }
  return choice
}
export function privateDoor(at:XY,yaw:number,doors:Doorway[],houses:Collider[]){
  let picked:Doorway|undefined,best=5.9
  for(const door of doors){
    if(Math.abs(at[0]-door.p[0])>6||Math.abs(at[1]-door.p[1])>6||door.resident)continue
    const hit=intersects(door,at,Math.sin(yaw),Math.cos(yaw),door.sill,.716)
    if(!hit||hit>=best||acrossWall(at,door.p,houses))continue
    picked=door;best=hit
  }
  return picked
}

export function nearbyMeal(at:XY,shops:ShopDoor[]){
  let choice:ShopDoor|undefined,best=42
  for(const shop of shops){
    if(!foodShop(shop.slot))continue
    const score=distance(shop.p,at)+([9,10].includes(shop.slot%12)?0:9)
    if(score>=best)continue
    best=score;choice=shop
  }
  return choice
}

export function walkToShop(from:XY,shop:StreetEntry,area:District,visitors:XY[],coffee?:XY,encounter?:XY,vehicle?:Box){
  const sx=Math.sin(shop.yaw),sz=Math.cos(shop.yaw)
  const avoid=encounter?[...visitors,encounter]:[...visitors]
  const obstacles=vehicle?{...area,dynamic:[vehicle]}:area
  for(const d of 'venue' in shop?[1.82,2.18,1.42,2.52]:[.813,1.2,.542,1.68]){
    for(const shift of [0,.38,-.38]){
      const p:XY=[shop.sill[0]+d*sx+shift*sz,shop.sill[1]+d*sz-shift*sx]
      if(obstacle(p,obstacles,coffee)||avoid.some(q=>distance(q,p)<.84))continue
      if(acrossWall(p,shop.sill,area.houses))continue
      const door={...shop,number:0,stairs:0,p}
      const path=homeWalk(from,door,obstacles,avoid,coffee,encounter)
      const tail=path.at(-1)??from
      if(acrossWall(tail,p,area.houses))continue
      if(vehicle&&overlaps(p,0,.22,.22,vehicle))continue
      return {path,p}
    }
  }
}
