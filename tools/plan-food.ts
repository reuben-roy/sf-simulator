import {writeFileSync} from 'node:fs'
import {survey,round} from './site-survey'
import {type XY,nearest,distance,ground,contains,seeded,along} from '../src/terrain'
import {nearbyBuildings,footprint,facadeRoads,roadFront,type Building} from '../src/buildings'
import {staticDistrict,obstacle} from '../src/locomotion'
import {acrossWall} from '../src/pavement-talk'
import {fuelAt} from '../src/fuel'
import {inCrossing} from '../src/zebra'
import {namedFront} from '../src/fronts'
import {sideEntry} from '../src/residences'
import {type Listing,cleanName} from '../src/directory'
import {mapPoint} from '../src/fast-travel'
import {project,unproject} from '../src/terrain'

type Bay={
  x:number;z:number;edge:number;j:number;door:number
  start:XY;mid:XY;approach:XY;street:string;penalty:number
  bookings:Listing[]
}
type Bid={score:number;bay:Bay;gap:number;same:boolean;inside:boolean}
const catalog=new Map<Building,Bay[]>()
function facade(b:Building){
  const prev=catalog.get(b)
  if(prev)return prev
  const bays:Bay[]=[]
  catalog.set(b,bays)
  const [h,x,z]=b
  const lobby=sideEntry(x,z)
  const roads=facadeRoads(x,z)
  if(!roads.length||Math.hypot(x+4271,z-16)<3||x===1602&&z===5843||x===1603&&z===5851)return bays
  const pts=footprint(b)
  const china=x>740&&x<1320&&z< -2200&&z> -3200
  const area=staticDistrict([x,z],false)
  const seed=(Math.imul(x,50334163)^Math.imul(z,87363187))>>>0
  const modern=h>=30&&seeded(seed)()>.24
  const top=ground(x,z)+Math.max(3.6,h)
  const floors=Math.max(1,Math.round(Math.max(3.6,h)/(modern?3.7:3.24)))
  for(let edge=0;edge<pts.length;edge++){
    if(lobby?.e===edge||namedFront(x,z,edge))continue
    const [ax,az]=pts[edge],[bx,bz]=pts[(edge+1)%pts.length]
    const w=Math.hypot(ax-bx,az-bz)
    if(w<3.54)continue
    const dx=(bx-ax)/w,dz=(bz-az)/w
    const at=(u:number,d:number):XY=>[ax+u*dx+dz*d,az+u*dz-dx*d]
    const [cx,cz]=at(w/2,0)
    const {gap,street}=roadFront(cx,cz,dx,dz,w,roads)
    if(!street||gap<=.98||gap>22)continue
    const count=Math.max(1,Math.round(w/(china?5.4:6.134)))
    const natural=Math.min(ground(cx,cz)+.15,top-2.4)
    const floor=(top-natural)/floors
    const sign=natural+floor-Math.min(.787,floor*.228)
    const width=w/count
    const inset=Math.min(1.326,width*.339)*.5
    for(let j=0;j<count;j++){
      const mid=at((j+.5)*width,.1)
      const toward=nearest(...mid,roads)
      if(toward.dist<toward.road.width+.69)continue
      for(const door of [0,1]){
        const u=door?j*width+inset:(j+1)*width-inset
        const start=at(u,1.042),sill=at(u,.228)
        if(fuelAt(...start,.27)||obstacle(start,area)||obstacle(sill,area)||acrossWall(sill,start,area.houses))continue
        const visible=sign-ground(...start)-.16
        if(visible<1.849||visible>3.066)continue
        const edgePoint=nearest(...start,roads)
        const roadPoint=along(edgePoint.road,edgePoint.t)
        if(edgePoint.dist<edgePoint.road.width+.08||acrossWall(start,roadPoint,area.houses))continue
        const approach=at(u,Math.max(1.042,Math.min(5.28,edgePoint.dist-edgePoint.road.width+.07)))
        if(fuelAt(...approach)||obstacle(approach,area)||inCrossing(approach)||acrossWall(start,approach,area.houses))continue
        const road=nearest(...approach,roads)
        if(road.dist<road.road.width+.035)continue
        if(distance(approach,[x,z])>96)continue
        const penalty=Math.abs(2.27-visible)*3+Math.max(0,2.8-gap)*3+Math.max(0,gap-10)*.52
        bays.push({x,z,edge,j,door,start,mid,street:cleanName(street.road.name),approach,penalty,bookings:[]})
      }
    }
  }
  return bays
}
const reserved=new Set<string>()
const key=(bay:Bay)=>[bay.x,bay.z,bay.edge,bay.j].join(':')
const entries=(await survey()).filter(s=>s.kind==='food')
const requests=entries.map(site=>{
  const street=cleanName(site.street)
  const bids:Bid[]=[]
  const place=mapPoint(unproject(...site.point),site,false)
  const curb=place?project(place.xy):site.point
  for(const b of nearbyBuildings(...curb,99)){
    const pts=footprint(b)
    const inside=contains(pts,...site.point)
    for(const bay of facade(b)){
      const same=bay.street===street
      const gap=distance(curb,bay.approach)
      const d=distance(site.point,bay.mid)
      if(gap>33&&!inside||gap>77&&!same||d>47&&!inside&&gap>10)continue
      const score=bay.penalty+Math.min(d,44)*.39+gap*.91+(inside?0:7.5)+(same?0:5.9)
      bids.push({bay,score,gap,same,inside})
    }
  }
  bids.sort((a,b)=>a.score-b.score)
  return {site,bids,curb}
})
const assignments:Bay[]=[]
const winners=new Map<Listing,Bid>()
function assign(site:Listing,bid:Bid){
  const b=bid.bay
  if(!b.bookings.length)assignments.push(b)
  reserved.add(key(b));b.bookings.push(site);winners.set(site,bid)
}
const sorted=requests.flatMap(({site,bids})=>bids.slice(0,12).map(b=>[site,b] as const)).sort((a,b)=>a[1].score-b[1].score)
for(const [site,bid]of sorted){
  if(winners.has(site)||reserved.has(key(bid.bay)))continue
  if(!bid.inside&&(bid.gap>18||!bid.same&&bid.gap>10))continue
  assign(site,bid)
}
for(const {site,bids} of requests){
  if(winners.has(site))continue
  const common=bids.find(b=>b.bay.bookings.some(other=>distance(other.point,site.point)<4.2||b.gap<4.3))
  if(common)assign(site,common)
}
const records=assignments.map(b=>[b.x,b.z,b.edge,b.j,b.door,Math.round(100*b.approach[0]),Math.round(100*b.approach[1]),b.bookings.map(v=>v.code)])
const other=requests.filter(r=>!winners.has(r.site))
console.log('Addresses',entries.length,'doors',assignments.length,'tenants',winners.size,'unassigned',other.length)
const stats=[...winners.values()]
console.log('same parcel',stats.filter(b=>b.inside).length,'same street',stats.filter(b=>b.same).length,'20m+',stats.filter(b=>b.gap>20).length)
console.log('Remaining without bids',other.filter(o=>!o.bids.length).length)
console.log('Most shared',assignments.map(b=>b.bookings.length).sort((a,b)=>b-a).slice(0,10))
for(const {site,curb} of requests.filter(r=>/^(Turo Cafe|Machu Picchu Cafe|Tonga Room|Little Joes|Tartine Bakery|La Taqueria|In-N-Out|Tony.s Pizza Nap|House Of Prime Rib|Swan Oyster|Brenda.s French)/i.test(r.site.label))){
  const w=winners.get(site)
  console.log(site.label,site.point.map(round),curb.map(round),w?[w.bay.x,w.bay.z,...w.bay.approach.map(round),w.gap.toFixed(1),w.bay.bookings.length]:'unassigned')
}
// Markets inside shopping centres and other buildings without a storefront
// get a public walk-up counter by the sidewalk. Cluster entrances at one
// address before placing the counter. Never put it on a travel lane.
const groups:{curb:XY,sites:Listing[]}[]=[]
for(const {site,curb} of other){
  let group=groups.find(o=>distance(curb,o.curb)<6)
  if(!group)groups.push(group={curb,sites:[]})
  group.sites.push(site)
}
type Stall=[number,number,number,number,number,string[]]
const counters:Stall[]=[]
const occupied:{p:XY,r:number}[]=[]
for(const {curb,sites} of groups){
  const center=sites[0].point
  const area=staticDistrict(curb,false)
  const roads=facadeRoads(...curb)
  const eligible=roads.map(road=>nearest(...curb,[road])).sort((a,b)=>a.dist-b.dist).filter(o=>o.dist<47&&o.road.len>=4)
  let best=Infinity,end:XY|undefined,chosen:Stall|undefined
  for(const {road:r,t} of eligible){
    for(const side of [1,-1]){
      const yaw=Math.atan2(r.dz*side,-r.dx*side)
      for(const scale of [1,.73,.37]){
        const width=1.617*scale
        const depth=1.27*scale
        for(const shift of [0,2,-2,4,-4,6,-6,9,-9,12,-12,15,-15,20,-20,24,-24,30,-30]){
          if(t+shift<width||t+shift>r.len-width)continue
          for(const off of [3.09,2.72,4.18,2.15,5.64,7.22]){
            const at=(delta:number,z:number)=>along(r,t+shift+delta,(r.width+off+z)*side)
            const p=at(0,0),point=at(0,-1.12)
            const value=distance(curb,point)+distance(center,p)*.18+(1-scale)*24
            if(value>=best||inCrossing(point)||obstacle(point,area)||fuelAt(...p,2.5)||occupied.some(o=>distance(p,o.p)<o.r+width+.67))continue
            if(assignments.some(b=>distance(p,b.start)<width+1.13||distance(p,b.approach)<width+.45))continue
            if([-width,0,width].some(u=>[-.91,0,depth].some(v=>{
              const test=at(u,v),n=nearest(...test,roads)
              return n.dist<n.road.width+.53||obstacle(test,area)||inCrossing(test)
            })))continue
            if(acrossWall(p,point,area.houses))continue
            best=value
            end=p
            chosen=[round(p[0]),round(p[1]),Math.round(yaw*1e5)/1e5,scale,round(distance(curb,point)),sites.map(s=>s.code!)]
          }
        }
      }
    }
  }
  if(end&&chosen){
    occupied.push({p:end,r:chosen[3]*1.617})
    counters.push(chosen)
  } else {
    const face=requests.find(r=>r.site===sites[0])?.bids.find(b=>b.gap<8)
    if(!face)throw Error('Missing counter for '+sites[0].address)
    const b=face.bay
    const existing=records.find(r=>r[0]===b.x&&r[1]===b.z&&r[2]===b.edge&&r[3]===b.j)
    if(existing)(existing[7] as string[]).push(...sites.map(s=>s.code!))
    else records.push([b.x,b.z,b.edge,b.j,b.door,Math.round(b.approach[0]*100),Math.round(b.approach[1]*100),sites.map(s=>s.code!)])
  }
}
console.log('Walk-up counters',counters.length,'of',groups.length,'people',counters.reduce((total,c)=>total+c[5].length,0),
  'narrow',counters.filter(s=>s[3]<.56).length,'max approach',Math.max(...counters.map(c=>c[4])))
const tenants=[...records.flatMap(r=>r[7] as string[]),...counters.flatMap(r=>r[5])]
if(new Set(tenants).size!==entries.length||tenants.length!==entries.length)throw Error('Incomplete restaurant survey')
{
  writeFileSync('src/food-doors.json',JSON.stringify(records)+'\n')
  writeFileSync('src/food-stalls.json',JSON.stringify(counters)+'\n')
}
