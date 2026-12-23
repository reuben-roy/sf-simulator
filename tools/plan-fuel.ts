import {writeFileSync} from 'node:fs'
import {survey,parcels,district,round} from './site-survey'
import {type Listing,cleanName} from '../src/directory'
import {along,contains,distance,ground,nearAsphalt,nearest,onLand,type XY} from '../src/terrain'

// The building survey includes solid volumes for the open roofs over
// pumps. Rebuild these as drivable canopies at the registered parcels.
// A footprint may only be removed if it's a small, low ancillary building.
function overlap(points:XY[],w:number,min:number,max:number) {
  if(contains(points,0,0))return true
  for(let i=0;i<points.length;i++){
    const [x,z]=points[i],next=points[(i+1)%points.length]
    const dx=next[0]-x,dz=next[1]-z
    if(Math.min(x,next[0])>w||Math.max(x,next[0])<-w||Math.min(z,next[1])>max||Math.max(z,next[1])<min)continue
    if(x>=-w&&x<=w&&z>=min&&z<=max)return true
    let lo=0,hi=1
    if(dx){const a=(-w-x)/dx,b=(w-x)/dx;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
    if(dz){const a=(min-z)/dz,b=(max-z)/dz;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
    if(lo<=hi)return true
  }
  return false
}
function choose(site:Listing){
  const at=site.point
  const blocks=parcels(at,88)
  const roads=district(at)
  const front=cleanName(site.street)
  let score=Infinity
  let pick:{record:unknown[],details:string}|undefined
  const streets=roads.filter(r=>r.len>=12).map(r=>nearest(...at,[r])).sort((a,b)=>a.dist-b.dist)
  for(const {road,t} of streets.slice(0,10)){
    const a=along(road,t)
    const side=(at[1]-a[1])*road.dx-(at[0]-a[0])*road.dz>0?1:-1
    const s=road.dz*side,c=-road.dx*side
    const yaw=Math.atan2(s,c)
    const mismatch=cleanName(road.name)===front?0:4
    for(const [half,back,cost] of [[7.4,4.97,0],[6.1,4.6,2.9],[4.83,3.85,6.7],[3.75,3.21,12]]){
      for(const dt of [0,2,-2,4,-4,6,-6,8,-8,10,-10,13,-13,16,-16,19,-19,22,-22,26,-26]){
        const u=Math.max(half+.6,Math.min(road.len-half-.6,t+dt))
        for(const d of [10.8,12.8,14.8,8.8,16.8,18.8,20.8,23.8,7.3,26.8,29.8]){
          const center:XY=along(road,u,side*(road.width+d)),[x,z]=center
          const error=distance(at,center)
          let merit=error+Math.abs(d-12.8)*.24+cost+mismatch
          if(merit>=score||error>33)continue
          const world=(u:number,v:number):XY=>[x+c*u+s*v,z-s*u+c*v]
          const local=([a,b]:XY):XY=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c]
          const contact=(u:number,v:number)=>{
            const p=world(u,v),n=nearest(...p,roads)
            return n.dist<n.road.width+.85||!onLand(...p)
          }
          const front=Math.min(4.51,d-1.33)
          if([-half,0,half].some(a=>[front,-back,0].some(b=>contact(a,b))))continue
          const high=ground(...center)
          let diff=0
          for(const u of [-half,half])for(const v of [-back,front])diff=Math.max(diff,Math.abs(high-ground(...world(u,v))))
          merit+=Math.max(0,diff-.23)*3
          if(merit>=score)continue
          const replace:XY[]=[]
          let obstruction=false
          for(const b of blocks){
            if(distance(center,b.center)>b.r+d+7)continue
            const ring=b.points.map(local)
            if(!overlap(ring,half+.23,-back-.27,4.38)&&!overlap(ring,half-.62,3,d+.5))continue
            if(b.special||b.b[0]>6||distance(at,b.center)>22.6||b.r>42){obstruction=true;break}
            replace.push(b.center)
            merit+=b.b[0]===5?1.17:3.45
          }
          if(obstruction||merit>=score)continue
          if(replace.length>3)continue
          const key=site.code
          const record=[key,round(x),round(z),Math.round(yaw*1e5)/1e5,half,back,d,replace.flat()]
          score=merit
          pick={record,details:[site.address,'via',road.name,'offset',round(error),'m',half*2+'m','replace',replace.length,'grade',round(diff)].join(' ')}
        }
      }
    }
  }
  return pick
}
// The chosen street may be the far carriageway of a divided road.
// Sweep the full forecourt width up to the first edge of asphalt.
function apron(record:unknown[]){
  const [,x,z,yaw,half,,depth]=record as [string,number,number,number,number,number,number]
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(let v=0;v<depth;v+=.10)for(let i=-24;i<=24;i++){
    const u=i*half/24
    if(nearAsphalt(x+u*c+v*s,z-u*s+v*c,.04)){
      if(v<4.9)throw Error('Insufficient driveway for '+record[0])
      return round(Math.min(depth,v))
    }
  }
  return depth
}
const entries=(await survey(true)).filter(e=>e.kind==='gas')
const out=[]
for(const site of entries){
  const result=choose(site)
  if(result){
    console.log(result.details)
    result.record[6]=apron(result.record)
    out.push(result.record)
  }else console.log('NO LOT',site.code,site.address,...site.point)
}
console.log('Sites',out.length,'of',entries.length)
if(out.length===entries.length)writeFileSync('src/fuel-plots.json',JSON.stringify(out)+'\n')
