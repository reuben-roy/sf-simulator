import * as T from 'three'
import type {Outdoors} from '../outdoors'
import {type Collider} from '../buildings'
import {type Block,hide} from '../breakaway/backlot'
import {type Incidents,damaged} from './city'
import {siteID} from './model'
import {isFixture,keyForPart} from './catalog'
import {capture,type Skin} from './facade'
import {Wreckage} from './wreckage'
import {cuboid,standing,postBounds} from './shapes'
import {streetCollider,corners} from './rubble'
import {distance,type XY} from '../terrain'
import {type Station} from '../fuel'
import {collides} from '../buildings'
import {obstacle} from '../locomotion'

// The residents see the same cuts and actual settled bodies as Vale.
// There is no rigid-body scene or fracture solver running on their walk.
export function aftermath(scene:T.Scene,city:Incidents,air:Outdoors){
  const visuals=new Wreckage(scene,air)
  function apply(area:Block,center:XY){
    const sites=new Set<string>(),pieces=new Set<number>()
    const exclude=new Set<Collider>()
    const local=new Map<string,Skin>()
    const pile:Collider[]=[]
    visuals.district()
    if(!area.parts)return
    const removed=(id:string)=>city.parcels.has(id)
    for(const [key,segments] of area.parts){
      if('lines' in key&&Array.isArray(key.lines)){
        if(key.lines.some(removed))hide(segments)
        continue
      }
      const id=keyForPart(key)
      if(!removed(id))continue
      const record=city.shelf.records.get(id)!
      const {site,state}=record
      let prop:T.Group|undefined
      if(isFixture(key)){
        if(key.post){
          const post=key.post
          if(site.kind==='sign')prop=area.signs.detach(post)
          if(site.kind==='light')area.lights=area.lights.filter(([x,,z])=>Math.hypot(x-post.p[0],z-post.p[1])>2.44)
          area.posts=area.posts.filter(v=>v!==post)
        }
      }else if(Array.isArray(key)){
        area.reflections.lower(key,site.base[1]+state.top)
        for(const house of area.houses)if(house.x===key[1]&&house.z===key[2])exclude.add(house)
      }else if('fixtures' in key)for(const f of (key as Station).fixtures)exclude.add(f)
      const skin=capture(site,segments,prop)
      hide(segments)
      sites.add(id);local.set(id,skin)
      visuals.shell(skin,state,area.reflections.panes)
      for(const b of [...standing(site,state),...postBounds(state)]){
        const wall=streetCollider(corners(cuboid(site,b)))
        if(wall)pile.push(wall)
      }
    }
    const eye=new T.Vector3(center[0],0,center[1])
    for(const data of city.shelf.near(...center,516)){
      if(data.panes)for(const pane of data.panes)area.reflections.panes.write(pane)
      if(!damaged(data))continue
      const {site}=data
      const skin=local.get(site.id)??{site,surfaces:[]}
      for(const p of data.pieces){
        if(distance([p.p[0],p.p[2]],center)>489)continue
        pieces.add(p.id)
        visuals.place(skin,p,eye,c=>pile.push(c),()=>{})
      }
    }
    visuals.keep(sites,pieces,()=>{})
    area.houses=area.houses.filter(h=>!exclude.has(h))
    area.houses.push(...pile)
    area.parked=area.parked.filter(o=>!removed(siteID('car',...o.p))&&!collides(pile,...o.p))
    const safe=(p:XY)=>!city.unsafe(p,1.1)&&!collides(pile,...p)
    area.entrances=area.entrances.filter(d=>safe(d.sill))
    area.shops=area.shops.filter(d=>!d.tenants?.some(code=>city.tenants.has(code))&&safe(d.center))
    area.homes=area.homes.filter(h=>safe([h.center[0],h.center[2]]))
    area.stairs=area.stairs.filter(p=>safe([p.x,p.z]))
    area.furniture=area.furniture.filter(o=>!collides(pile,...o.p))
    return pieces.size
  }
  return {apply,dispose:()=>visuals.dispose()}
}

// Respawning and returning from a saved trip may place the player inside
// new debris. Keep a clear foot position outside the exclusion area.
export function clearSpot(from:XY,area:Pick<Block,'houses'|'parked'>,city:Incidents){
  function clear(p:XY){
    if(obstacle(p,area)||city.unsafe(p,.54))return false
    return [[.5,0],[-.5,0],[0,.5],[0,-.5]].every(([x,z])=>!collides(area.houses,p[0]+x,p[1]+z))
  }
  if(clear(from))return from
  for(let r=1;r<82;r+=1.35){
    const n=Math.ceil(8+r*2.6)
    for(let i=0;i<n;i++){
      const theta=i*2*Math.PI/n
      const p:XY=[from[0]+Math.sin(theta)*r,from[1]+Math.cos(theta)*r]
      if(clear(p))return p
    }
  }
  return from
}
