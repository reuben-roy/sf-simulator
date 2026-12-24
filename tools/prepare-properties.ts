// Resolve story locations to their actual rendered parcels once. Story pins
// alone can fall in the road or on the opposite side of a block.
import {writeFileSync} from 'node:fs'
import {survey,pointLine} from './site-survey'
import {landmarkSites} from '../src/landmarks'
import {fronts} from '../src/fronts'
import {places,same,place} from '../src/places'
import {type Building,type Collider,modelBuilding,nearbyBuildings,footprint} from '../src/buildings'
import {Pathways,type Doorway} from '../src/pathways'
import {Batch} from '../src/geometry'
import {address} from '../src/address'
import {findDoorway} from '../src/pavement-talk'
import {type XY,contains,distance} from '../src/terrain'
import {siteID} from '../src/structures/model'

await survey()
const table:Record<string,string>={}
const parcel=([,x,z]:Building)=>siteID('building',x,z)
function frontage(b:Building,at:XY){
  const poly=footprint(b)
  if(contains(poly,...at))return 0
  return Math.min(...poly.map((a,i)=>pointLine(at,a,poly[(i+1)%poly.length])))
}
for(const [key,p] of places){
  const f=fronts.find(v=>v.id===key||/^w\d+$/.test(key)&&same(p.xy,place(v.id).xy))
  if(f){table[key]=siteID('building',...f.house);continue}
  if(!/^[hw]\d+$/.test(key)&&key!=='room')continue
  // A camp, a van and outside pick-up points don't have a front door.
  if(['h13','h18','h19','w29','w31','w34'].includes(key))continue
  const at=address(key).at
  const landmark=landmarkSites.find(v=>distance([v.x,v.z],at)<v.r)
  if(landmark){table[key]=siteID('building',landmark.x,landmark.z);continue}
  const lots=nearbyBuildings(...at,115).map(b=>({b,d:frontage(b,at)}))
    .filter(e=>e.d<25).sort((a,b)=>a.d-b.d)
  if(key.startsWith('h')||key==='room'){
    const paths=new Pathways(),walls=new Batch(),solid=new Batch(),houses:Collider[]=[]
    const owners=new Map<Doorway,Building>()
    for(const {b} of lots){
      const index=paths.entrances.length
      modelBuilding(b,walls,solid,distance(at,[b[1],b[2]]),houses,paths)
      for(const door of paths.entrances.slice(index))owners.set(door,b)
    }
    const door=findDoorway(at,paths.entrances,houses,Number(key.slice(1)))
    if(door){table[key]=parcel(owners.get(door)!);continue}
  }
  if(lots[0]?.d<(key==='w32'?23:17))table[key]=parcel(lots[0].b)
  else console.log('Outside',key,p.name,lots[0]?.d)
}
writeFileSync('src/structures/properties.json',JSON.stringify(table,null,2)+'\n')
console.log('Mapped',Object.keys(table).length,'locations')
