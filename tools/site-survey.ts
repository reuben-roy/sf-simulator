import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {buildings,footprint,nearbyBuildings,type Building} from '../src/buildings'
import {cleanName,localSites,unpackAddresses} from '../src/directory'
import {contains,nearest,streets,type XY} from '../src/terrain'
import {sideEntry} from '../src/residences'
import {fronts} from '../src/fronts'

export async function survey(raw=false){
  const textContent=gzipSync(readFileSync('src/buildings.json'),{level:1}).toString('base64')
  Object.assign(globalThis,{document:{getElementById:()=>({textContent})}})
  try{await buildings(raw)}finally{Reflect.deleteProperty(globalThis,'document')}
  unpackAddresses(Uint8Array.from(gunzipSync(readFileSync('art/addresses.bin'))).buffer)
  return localSites([0,0],16000)
}
export function district(at:XY,radius=82){
  const [x,z]=at
  return streets().filter(r=>Math.abs(r.a[0]-x)<radius+r.len&&Math.abs(r.a[1]-z)<radius+r.len&&nearest(x,z,[r]).dist<radius)
}
export const keep=([h,x,z]:Building)=>!!(sideEntry(x,z)||x===1602&&z===5843||x===1603&&z===5851||
  fronts.some(f=>f.house[0]===x&&f.house[1]===z))
export const dot=(u:XY,v:XY)=>u[0]*v[0]+u[1]*v[1]
export const delta=(p:XY,q:XY):XY=>[p[0]-q[0],p[1]-q[1]]
export const round=(n:number)=>Math.round(100*n)/100
export function pointLine(p:XY,a:XY,b:XY){
  const v=delta(b,a),w=delta(p,a)
  const t=Math.max(0,Math.min(1,dot(w,v)/(dot(v,v)||1)))
  return Math.hypot(w[0]-t*v[0],w[1]-t*v[1])
}
export function parcels(at:XY,r=80){
  return nearbyBuildings(...at,r).map(b=>{
    const points=footprint(b)
    const xs=points.map(p=>p[0]), zs=points.map(p=>p[1])
    const width=Math.max(...xs)-Math.min(...xs),depth=Math.max(...zs)-Math.min(...zs)
    const center:XY=[b[1],b[2]]
    const special=keep(b)
    return {b,points,center,w:width,d:depth,r:Math.hypot(width,depth),special}
  })
}
