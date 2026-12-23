import {type Listing,neighborhood,pinSuffix,roadsNamed} from './directory'
import {type Place,type Point,roadside,place,same} from './places'
import {type Act, type World,arrivals,disabled,here} from './world'
import {type StoredPosition,type District,legalRoadPosition,offset} from './driving'
import {directions, type Trip} from './navigation'
import {route,crossBay} from './routes'
import {parkingFor,laneWidth} from './lanes'
import {address} from './address'
import {readmit} from './bumpers'
import {activeBody} from './lineup'
import {rideAction,validPosition} from './journey'
import {obstacle,staticDistrict} from './locomotion'
import {type Road,type XY,along,distance,nearest,onLand,project,streets,unproject} from './terrain'
import {blocks} from './buildings'
import {inCrossing} from './zebra'
import {views} from './vistas'
import {foodAccess} from './food-fronts'
import {stationByCode} from './fuel'
import {movedCars} from './bodywork'

export type FastTrip={
  action:Act
  arrival?:StoredPosition
  destination:Place
  label:string
  mode:'car'|'bike'|'foot'|'bus'
  line?:Point[]
  walk:number
}

// The game's city label can be a long way behind the car. Draw and price
// the remainder from the actual pause position, including any unsaved miles.
const anchors=new WeakMap<Place,Place>()
export function mapStop(spot:Place){
  if(!blocks.size||spot.key.startsWith('street~')||spot.key==='current')return spot
  let pin=anchors.get(spot)
  if(!pin){
    pin={...spot,xy:unproject(...address(spot.key).at)}
    anchors.set(spot,pin)
  }
  return pin
}
export function positionOnMap(w:World,pose?:StoredPosition){
  const anchor=here(w)
  if(!validPosition(pose,w))return mapStop(anchor)
  const p:XY=[pose.x,pose.z]
  return {...anchor,key:'current',xy:unproject(...p),name:nearest(...p).road.name,hood:neighborhood(p),listing:undefined}
}
export function listedPlace(entry:Listing){
  if(entry.kind==='food'){
    const p=foodAccess(entry.code!)
    if(p)return place(roadside(p)+pinSuffix(entry))
  }
  if(entry.kind==='gas'){
    const a=stationByCode(entry.code!)
    if(a)return place(roadside(a.at(.36,Math.min(a.drive-2.4,5.7)))+pinSuffix(entry))
  }
  return mapPoint(unproject(...entry.point),entry)
}
export function mapPoint(p:Point,entry?:Listing,includeStalls=true){
  const at=project(p)
  if(!entry&&!onLand(...at))return
  const candidates=entry&&roadsNamed(entry.street)
  const match=candidates?.length?nearest(...at,candidates):undefined
  const first=match&&match.dist<149?match:nearest(...at)
  const {dist}=first
  if(!first.road||dist>(entry?490:235))return
  const extra=entry?pinSuffix(entry):''
  const local=streets().filter(r=>Math.abs(at[0]-r.a[0])<r.len+dist+76&&Math.abs(at[1]-r.a[1])<r.len+dist+76)
  function curb({road,t}:{road:Road;t:number}){
  const area=staticDistrict(along(road,t),includeStalls)
  const side=(at[1]-road.a[1])*road.dx-(at[0]-road.a[0])*road.dz>0?1:-1
  const gap=Math.min(entry&&entry.kind!=='street'?1.2:9.4,road.len*.4)
  // Use the side of the street facing the parcel, even if a short walk
  // along that sidewalk is needed to avoid a driveway or another street.
  for(const sign of [side,-side]){
  for(const walk of [0,2,-2,4,-4,7,-7,11,-11,17,-17,27,-27,38,-38]){
    const u=Math.min(road.len-gap,Math.max(gap,t+walk))
    for(const width of [1.56,2.48,.74]){
        const pos=along(road,u,(road.width+width)*sign).map(n=>Math.round(n*100)/100) as XY
        if(obstacle(pos,area)||inCrossing(pos))continue
        const surface=nearest(...pos,local)
        if(surface.dist<surface.road.width+.41)continue
        const key=roadside(pos)+extra
        if(key.length<=143)return place(key)
    }
  }
}
  }
  const direct=curb(first)
  if(direct)return direct
  // Tiny intersection stubs, dead ends and gated campuses can have no
  // sidewalk. Try the next segment on the same street first.
  const others=local.filter(r=>r!==first.road&&r.len>5).map(r=>nearest(...at,[r]))
    .filter(n=>n.dist<=dist+68)
    .sort((a,b)=>a.dist-b.dist+Number(a.road.name!==first.road.name)*9-Number(b.road.name!==first.road.name)*9)
  for(const next of others){
    const other=curb(next)
    if(other)return other
  }
}
function streetAt(p:XY,s:StoredPosition):District{
  const roads=streets().filter(r=>Math.abs(p[0]-r.a[0])<r.len+158&&Math.abs(p[1]-r.a[1])<r.len+158&&nearest(...p,[r]).dist<158)
  const parked=parkingFor(p,roads).filter(o=>!s.rental||o.seed!==s.rental.seed)
  const moved=movedCars(s.bodywork,parked)
  return {...staticDistrict(p),roads,parked:parked.map(o=>moved.get(o.seed)??o)}
}
// The surface driving graph omits elevated freeways. Use the complete
// transit network for the crossing, then find parking on the local grid.
function bridgeTrip(start:XY,end:XY){
  const flight=route(unproject(...start),unproject(...end))
  const line=flight.points.map(project)
  return {line,length:flight.km*1000,finish:end}
}
export function arrivalSpace(trip:Pick<Trip,'line'|'length'|'finish'>,s:StoredPosition,curb?:XY){
  const district=streetAt(trip.finish,s)
  const last=trip.line.at(-2)??[s.x,s.z]
  const a=Math.atan2(trip.finish[0]-last[0],trip.finish[1]-last[1])
  const body=activeBody(s.lead,s.rental)
  const open=(p:XY,yaw:number)=>{
    if(inCrossing(p)||!onLand(...p))return false
    if(s.mode==='car'&&!readmit(p,yaw,body,district))return false
    if(legalRoadPosition(p,yaw,s.mode==='bike'?'bike':'car',district))return false
    // Keep a little room to move in both directions after the jump.
    return [-1,1].every(n=>!legalRoadPosition(offset(p,yaw,n,0),yaw,s.mode==='bike'?'bike':'car',district))
  }
  const options=district.roads.map(r=>nearest(...trip.finish,[r])).filter(n=>n.road.len>6&&n.dist<74).sort((a,b)=>a.dist-b.dist)
  // A searchable stop should leave you at the curb on the address side,
  // with a clear exit to the sidewalk and room to pull away again.
  if(curb){
    for(const {road:r} of options){
      if(r.len<17||r.width<3.2)continue
      const n=nearest(...curb,[r])
      if(n.dist>r.width+4.7)continue
      const dir=(curb[1]-r.a[1])*r.dx-(curb[0]-r.a[0])*r.dz>0?1:-1
      const yaw=Math.atan2(r.dx*dir,r.dz*dir)
      for(const shift of [0,-3,3,-6,6,-8,8,-10,10,-13,13,-16,16]){
        const t=n.t+dir*shift
        if(t<7.8||t>r.len-7.8)continue
        const p=along(r,t,(r.width-(s.mode==='bike'?.72:1.32))*dir)
        const out=offset(p,yaw,.06,1.62)
        if(obstacle(out,district)||inCrossing(out)||!open(p,yaw))continue
        return {p,yaw}
      }
    }
  }
  for(const {road:r,t} of options){
    const pad=Math.min(9.61,r.len*.43)
    const dir=Math.cos(a)*r.dz+Math.sin(a)*r.dx>=0?1:-1
    for(const u of [0,-4,4,-9,9,-15,15,-23,23]){
      const pos=Math.max(pad,Math.min(r.len-pad,t+u))
      for(const side of [dir,-dir]){
        const p=along(r,pos,laneWidth(r)*side)
        const yaw=Math.atan2(r.dx*side,r.dz*side)
        if(open(p,yaw))return {p,yaw}
      }
    }
  }
}

export function travelOptions(w:World,spot:Place,pose?:StoredPosition) {
  if(validPosition(pose,w)&&pose.mode==='foot'&&onLand(pose.x,pose.z)){
    const origin=roadside([pose.x,pose.z])
    const p=unproject(pose.x,pose.z)
    if(same(p,mapStop(spot).xy))return []
    if(!same(p,mapStop(here(w)).xy))return arrivals(w,spot,origin)
  }
  return arrivals(w,spot)
}
export function fastTrip(w:World,spot:Place,pose?:StoredPosition):FastTrip|undefined{
  const s=validPosition(pose,w)?pose:undefined
  if(!s||s.mode==='foot'){
    const [walk,bus]=travelOptions(w,spot,s)
    if(!bus||!walk)return
    const byFoot=disabled(w,bus)||walk.minutes<=bus.minutes&&!disabled(w,walk)
    const action=byFoot?walk:bus
    if(disabled(w,action))return
    return {action,destination:spot,mode:byFoot?'foot':'bus',label:byFoot?'Walk':bus.cost?'Muni':'Muni transfer',walk:0}
  }

  const start:XY=[s.x,s.z],end=address(spot.key).at
  if(distance(start,end)<(spot.key===here(w).key?27:14))return
  const crossing=crossBay(unproject(...start),unproject(...end))
  const trip=crossing?bridgeTrip(start,end):directions(start,end,s.yaw)
  if(!trip)return
  const lot=s.mode==='car'&&spot.listing?.kind==='gas'?stationByCode(spot.listing.code!):undefined
  const bay=lot&&{p:lot.at(lot.islands.at(-1)!-1.03,2.91),yaw:lot.yaw+Math.PI*.5}
  const slot=bay&&readmit(bay.p,bay.yaw,activeBody(s.lead,s.rental),streetAt(bay.p,s))?bay:arrivalSpace(trip,s,spot.key.startsWith('street~')?end:undefined)
  if(!slot)return
  const remaining=Math.max(0,trip.length+distance(trip.finish,slot.p))
  const metres=Math.round(remaining+s.metre)
  if(metres>500000)return
  const gap=distance(slot.p,end)
  const walk=gap>26?Math.ceil(gap):0
  if(walk>1999)return
  const action=rideAction(w,s.mode,metres,spot.key,walk,!!s.rental&&w.lead===18)
  const arrival:StoredPosition={
    ...s,step:w.step+1,place:spot.key,route:'',metre:0,
    x:slot.p[0],z:slot.p[1],yaw:slot.yaw,parked:undefined
  }
  if(walk){
    arrival.x=end[0];arrival.z=end[1]
    arrival.yaw=views[spot.key]?.[2]??slot.yaw
    arrival.parked={p:slot.p,yaw:slot.yaw,mode:s.mode}
    arrival.mode='foot'
  }
  const line=trip.line.map(p=>unproject(...p))
  line.push(unproject(...slot.p),unproject(...end))
  const label=crossing?(s.mode==='car'?'Bay Bridge':'Bike + shuttle'):s.mode==='car'?'Drive':'Bike'
  return {destination:spot,action,arrival,mode:s.mode,label,walk,line}
}
