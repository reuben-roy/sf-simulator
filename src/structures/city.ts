import {type Site,type Snapshot,type XZ,siteID,isPost} from './model'
import {Ledger} from './ledger'
import {settleDuringLoad} from './resume'
import {type Collider} from '../buildings'
import {corners,oriented,streetCollider} from './rubble'
import {Closures,routeAround} from './detours'
import {type Place,roadside} from '../places'
import {diningDoors} from '../food-fronts'
import {stations} from '../fuel'
import {type Act} from '../world'
import {type XY,nearest,distance,along,contains,onLand} from '../terrain'
import properties from './properties.json'
import {outline} from './catalog'
import {ledges} from './shapes'

const leases:Record<string,string>=properties
export const damaged=({state,site}:Snapshot)=>state.top<site.size[1]||state.damage.some(d=>d[1]>=1)
export type Incident={id:string;at:XY;radius:number;street:string;walls:Collider[];site:Site}
const point=({base:[x,,z]}:Site):XY=>[x,z]
function edgeDistance(poly:XZ[],q:XY){
  if(contains(poly,...q))return 0
  let best=Infinity
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const x=b[0]-a[0],z=b[1]-a[1]
    const t=Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*z)/(x*x+z*z||1)))
    best=Math.min(best,Math.hypot(q[0]-a[0]-t*x,q[1]-a[1]-t*z))
  }
  return best
}
export class Incidents{
  readonly dispatch:Incident[]=[]
  readonly closed=new Set<string>()
  readonly tenants=new Set<string>()
  readonly parcels=new Set<string>()
  readonly routes=new Closures()
  readonly walls:Collider[]=[]
  readonly footprints=new Map<string,XY[]>()
  readonly focus?:Incident
  constructor(readonly shelf:Ledger){
    for(const data of shelf.records.values()){
      if(!damaged(data))continue
      const {site,pieces}=data
      const at=point(site)
      this.parcels.add(site.id)
      if(site.kind==='building'){
        this.footprints.set(site.id,outline(site))
        const [,x,z]=site.id.split('/')
        const faces=diningDoors(Number(x)/100,Number(z)/100)
        if(faces)for(const edge of faces.values())for(const room of edge.values())
          for(const code of room.codes)this.tenants.add(code)
      }
      const walls:Collider[]=[]
      const radius=Math.hypot(site.size[0],site.size[2])*.5
      let reach=radius
      for(const b of ledges(site,data.state)){
        const wall=streetCollider(corners(b))
        if(wall)walls.push(wall)
      }
      for(const p of pieces){
        const wall=streetCollider(corners(oriented(p)))
        if(wall){walls.push(wall);reach=Math.max(reach,distance(at,[wall.x,wall.z])+wall.r)}
      }
      this.walls.push(...walls)
      this.routes.addArea(walls,...at,reach+7)
      const street=nearest(...at).road.name
      this.dispatch.push({id:site.id,site,at,street,walls,radius})
    }
    for(const [key,id] of Object.entries(leases))if(this.parcels.has(id))this.closed.add(key)
    for(const s of stations)if(this.parcels.has(siteID('fuel',s.x,s.z)))this.tenants.add(s.code)
    this.dispatch.sort((a,b)=>Number(isPost(a.site))-Number(isPost(b.site))||b.radius-a.radius)
    this.focus=this.dispatch.find(v=>v.id===shelf.focus)??this.dispatch[0]
  }
  has(spot:Place){
    return this.closed.has(spot.key)||!!spot.listing?.code&&this.tenants.has(spot.listing.code)
  }
  unsafe(at:XY,pad=.3){
    for(const record of this.shelf.near(...at,50)){
      const poly=this.footprints.get(record.site.id)
      if(poly&&edgeDistance(poly,at)<=pad)return true
    }
    return false
  }
  nearest(at:XY,range=118){
    let best:Incident|undefined
    for(const call of this.dispatch){
      const d=distance(at,call.at)-call.radius
      if(d<range){best=call;range=d}
    }
    return best
  }
  private stops=new Map<string,XY>()
  private arrivals=new Map<string,Incident>()
  byStop(key:string){return this.arrivals.get(key)}
  approach(call:Incident){
    let stop=this.stops.get(call.id)
    if(!stop){
      stop=this.findStop(call)
      this.stops.set(call.id,stop)
      const key=roadside(stop)
      if(!this.arrivals.has(key))this.arrivals.set(key,call)
    }
    return stop
  }
  private findStop(call:Incident){
    const {road,t}=nearest(...call.at)
    const sign=Math.sign((road.a[0]-call.at[0])*road.dz+(call.at[1]-road.a[1])*road.dx||1)
    const clear=(p:XY)=>onLand(...p)&&!this.unsafe(p,.71)&&!this.walls.some(w=>
      (w.x-p[0])**2+(w.z-p[1])**2<(w.r+1)**2&&edgeDistance(w.points,p)<1)
    if(distance(call.at,along(road,t))>58){
      const [x,z]=call.at,edge:XY=[x,z+call.radius+19]
      if(clear(edge))return edge
    }
    for(const gap of [0,-6,6,-14,14,-28,28,-43,43])for(const side of [-sign,sign]){
      if(t+gap<0||t+gap>road.len)continue
      const p=along(road,t+gap,side*(road.width+1.85))
      if(clear(p))return p
    }
    return along(road,t)
  }
  blocks(a:Act,spot:Place,home:boolean,job:boolean){
    if(a.group==='station'&&this.tenants.has(a.id.split(':')[1]))return 'Station closed for repairs'
    if(a.group==='counter'){
      return this.tenants.has(a.id.split(':')[3])?'Counter closed for repairs':''
    }
    if(!this.has(spot))return ''
    if(job&&/^(job|plates:)/.test(a.id))return 'Shift canceled · building unsafe'
    if(home&&['sleep','eight'].includes(a.id))return 'Home evacuated · shelter available'
    if(['here','kitchen','commission'].includes(a.group)||a.id.startsWith('local'))return 'Building closed for repairs'
    return ''
  }
}
export let damage:Incidents|undefined
export async function readAftermath(){
  const shelf=await Ledger.open()
  try{
    await settleDuringLoad(shelf)
    damage=new Incidents(shelf)
    routeAround(damage.routes)
    return damage
  }finally{shelf.close()}
}
