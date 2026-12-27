import {fuelAt} from './fuel'
import {isPierFront} from './pier-front'
import type {CollisionResponse} from './clearance'
import {inCrossing} from './zebra'
import {type Series,parkedModel,bodies,streetModel} from './lineup'
import clearances from './lane-clearance.json'
import {along,distance,nearest,onLand,seeded,streets,type Road,type XY} from './terrain'

export type Link={road:Road;dir:number;width:number;from:XY;to:XY;yaw:number;end:Link[]}
const key=(p:XY)=>Math.round(p[0]*10)+Math.round(p[1]*10)*1000000
const edges=new Map<Road,Link[]>()
const nodes=new Map<number,Link[]>()
function junction(p:XY){
  const k=key(p)
  let node=nodes.get(k)
  if(!node)nodes.set(k,node=[])
  return node
}

function network() {
  for(const [i,r] of streets().entries()){
    const both=[1,-1].map(dir=>{
      const from=dir>0?r.a:r.b,to=dir>0?r.b:r.a
      const yaw=Math.atan2(dir*r.dx,dir*r.dz)
      const width=(clearances as Record<number,number>)[dir*(i+1)]??laneWidth(r)
      const edge={road:r,dir,width,from,to,yaw,end:junction(to)}
      junction(from).push(edge)
      return edge
    })
    edges.set(r,both)
  }
}
export function direction(r:Road,side:number){
  if(!edges.size)network()
  return edges.get(r)![side<0?1:0]
}
export const laneWidth=(r:Road)=>r.major?2.16:r.width>4?1.47:1.19
export const angleBetween=(a:number,b:number)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export const forward=(p:XY,q:XY)=>Math.atan2(q[0]-p[0],q[1]-p[1])
export function lane(e:Link,t:number,w=Math.max(e.width,0)){
  return along(e.road,e.dir>0?t:e.road.len-t,e.dir*w)
}
export function blend(a:XY,b:XY,t:number):XY{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}

export type Parked = {p:XY; angle:number; seed:number; series?:Series;motion?:CollisionResponse}
export function parkedAlong(r:Road,center:XY,out:Parked[]){
  if(r.len<33||r.width<4.5)return
  const rand=seeded(r.seed+73135)
  const pier=isPierFront(r)
  for(const side of [-1,1]){
    const heading=Math.atan2(side*r.dx,side*r.dz)
    for(let t=14+rand()*14;t<r.len-14;t+=7.2+rand()*5.5){
      const seed=rand()
      if(seed<.31)continue
      // Keep the loading zone clear on both sides of the Powell transfer.
      if(r.name==='California St' && Math.abs(r.a[0]+t*r.dx-933)<54)continue
      const p=along(r,t,side*(r.width-1.34))
      if(distance(p,center)>139||!onLand(...p)||inCrossing(p)||fuelAt(...p,3.54))continue
      // Use the pier loading bays consistently from both approaching districts.
      const series=pier&&side<0&&t>305&&t<315?'van':
        pier&&side<0&&t>281&&t<291?'pickup':streetModel(seed,r.width>=6)
      out.push({p,angle:heading,seed,series})
    }
  }
}
// Reject parking that would narrow a different road where two street
// centerlines meet away from a graph vertex, or where road records overlap.
export function parkingFor(center:XY,roads:Road[]){
  const all:Parked[]=[],valid:Parked[]=[]
  for(const r of roads)if(nearest(...center,[r]).dist<149)parkedAlong(r,center,all)
  for(const slot of all){
    const {road,dist}=nearest(...slot.p,roads)
    const size=bodies[parkedModel(slot)]
    if(dist<road.width-1.52||valid.some(q=>distance(q.p,slot.p)<Math.max(5.16,(size.length+bodies[parkedModel(q)].length)*.5+.46)))continue
    const obstruction=roads.some(r=>{
      if(Math.abs(slot.p[0]-r.a[0])>r.len+8||Math.abs(slot.p[1]-r.a[1])>r.len+8)return false
      const {dist}=nearest(...slot.p,[r])
      if(dist>7.5)return false
      const turn=slot.angle-Math.atan2(r.dx,r.dz)
      const extent=Math.max(2.57,.5*size.length+.134)*Math.abs(Math.sin(turn))+Math.max(.988,.5*size.width+.064)*Math.abs(Math.cos(turn))
      return dist<laneWidth(r)+1.11+extent
    })
    if(!obstruction)valid.push(slot)
  }
  valid.sort((a,b)=>distance(a.p,center)-distance(b.p,center))
  return valid
}
