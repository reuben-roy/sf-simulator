import {business} from './directory'
import plots from './fuel-plots.json'
import {type XY,distance,ground} from './terrain'
import type {Collider} from './buildings'

const tile=(x:number,z:number)=>Math.floor(x/64)+1024*Math.floor(z/64)
const groups=new Map<number,Station[]>()
const sheds=new Set<number>()
export const replacesRoof=(x:number,z:number)=>sheds.has(x*100000+z)

function station([code,x,z,yaw,half,back,drive,mask]:[string,number,number,number,number,number,number,number[]]){
  const site=business(code)
  if(site?.kind!=='gas')throw new Error('Missing fuel stop '+code)
  const s=Math.sin(yaw),c=Math.cos(yaw)
  const at=(u:number,d:number):XY=>[x+u*c+d*s,z-u*s+d*c]
  const local=(a:number,b:number):XY=>[(a-x)*c-(b-z)*s,(a-x)*s+(b-z)*c]
  const islands=half>=6?[-half*.433,half*.433]:[0]
  const pump=islands.map(u=>at(u,1.12))
  const middle:XY=[x,z]
  const price:XY=[-half+.635,drive-2.46]
  const fixtures:Collider[]=[]
  function block(u:number,d:number,w:number,h:number){
    const [x,z]=at(u,d)
    const points=[at(u-w,d-h),at(u+w,d-h),at(u+w,d+h),at(u-w,d+h)]
    fixtures.push({x,z,r:Math.hypot(w,h)+.66,points})
  }
  for(const u of islands)block(u,0,1.348,.517)
  block(...price,.431,.729)
  for(let j=0;j<mask.length;j+=2)sheds.add(mask[j]*100000+mask[j+1])
  return {code,site,at,local,x,z,c,s,middle,drive,back,half,yaw,price,fixtures,islands,pump}
}
export type Station=ReturnType<typeof station>
export const stations=(plots as Parameters<typeof station>[0][]).map(station)
const byName=new Map(stations.map(v=>[v.code,v]))
export const stationByCode=(code:string)=>byName.get(code)
for(const lot of stations){
  for(let x=lot.x-43;x<lot.x+43+64;x+=64){
    for(let z=lot.z-43;z<lot.z+43+64;z+=64){
      const k=tile(x,z)
      let bucket=groups.get(k)
      if(!bucket)groups.set(k,bucket=[])
      bucket.push(lot)
    }
  }
}
export function fuelAt(x:number,z:number,margin=0){
  const near=groups.get(tile(x,z))
  if(!near)return
  for(const a of near){
    const u=(x-a.x)*a.c-(z-a.z)*a.s
    if(Math.abs(u)>a.half+margin)continue
    const d=(x-a.x)*a.s+(z-a.z)*a.c
    if(d>=-a.back-margin&&d<=a.drive+margin)return a
  }
}
export function closeFuel(p:XY,range:number){
  const near=groups.get(tile(...p))
  if(!near)return
  let best=range,spot:Station|undefined
  for(const a of near){
    for(const q of a.pump){
      const d=distance(p,q)
      if(d<best){best=d;spot=a}
    }
  }
  return spot
}
export function forecourtY(x:number,z:number,site:Station){
  const d=(x-site.x)*site.s+(z-site.z)*site.c
  return ground(x,z)+.21-.141*Math.max(0,Math.min(1,(d-site.drive+1.35)/2.15))
}
export function nearbyFixtures(x:number,z:number,r:number){
  const out:Collider[]=[]
  for(const lot of stations)if((lot.x-x)**2+(lot.z-z)**2<(r+30)**2)out.push(...lot.fixtures)
  return out
}
