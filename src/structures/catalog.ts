import {type Site,type StructureKind,type Material,type XZ,siteID,local,world} from './model'
import {type XY,ground} from '../terrain'
import type {Target} from '../breakaway/space'
import type {Box} from '../clearance'
import type {Station} from '../fuel'

// Use the minimum-area orientation of the actual outline. Axis-aligned
// bounds on diagonal streets extend all the way across the carriageway.
function envelope(poly:XY[],angle:number,fit:boolean){
  let best=Infinity,x=0,z=0,yaw=angle,w=0,d=0
  for(let i=0;i<(fit?poly.length:1);i++){
    const a=poly[i],b=poly[(i+1)%poly.length]
    const turn=fit?Math.atan2(a[1]-b[1],b[0]-a[0]):angle
    const c=Math.cos(turn),s=Math.sin(turn)
    let l=Infinity,r=-Infinity,t=Infinity,u=-Infinity
    for(const [xx,zz] of poly){
      const px=xx*c-zz*s,pz=xx*s+zz*c
      l=Math.min(l,px);r=Math.max(r,px);t=Math.min(t,pz);u=Math.max(u,pz)
    }
    const area=(r-l)*(u-t)
    if(area>=best-.00001)continue
    best=area;yaw=turn;w=r-l;d=u-t
    x=((l+r)*c+(t+u)*s)/2;z=((t+u)*c-(l+r)*s)/2
  }
  return {x,z,w:Math.max(.12,w),d:Math.max(.12,d),yaw}
}
export function materialFor(kind:StructureKind,h:number,x:number,z:number):Material{
  if(kind==='building'){
    if(h>70)return 'steel'
    if(h>22)return 'concrete'
    const hash=Math.abs(Math.imul(Math.floor(x),31)^Math.imul(Math.floor(z),73))
    return h<12&&hash%4!==0?'timber':hash%3===0?'concrete':'masonry'
  }
  if(kind==='mast')return 'timber'
  if(kind==='viaduct')return 'concrete'
  if(kind==='car'||kind==='freight'||kind==='generator'||kind==='tank')return 'sheet'
  return 'steel'
}
export const identify=(t:Target)=>t.site?.id??(t.kind==='rubble'?'':siteID(t.kind,t.x,t.z))
export function siteFor(t:Target):Site{
  if(t.site)return t.site
  if(t.kind==='rubble')throw Error('Loose fragments reference their original site')
  const {kind}=t
  const {x,z,w,d,yaw}=envelope(t.points,t.yaw,kind==='building')
  const bottom=kind==='building'||kind==='fuel'?ground(t.x,t.z):t.deck??t.bottom
  const h=Math.max(.18,t.top-bottom)
  const site:Site={id:siteID(kind,t.x,t.z),kind,base:[x,bottom,z],size:[w,h,d],yaw,material:materialFor(kind,h,x,z)}
  if(kind==='building'){
    site.outline=t.points.map(([x,z])=>{const [u,,v]=local(site,[x,0,z]);return [u,v]})
  }else if(kind==='tank'){
    site.clearance=Math.max(.2,t.bottom-bottom)
    site.piers=Array.from({length:6},(_,i)=>[Math.sin(i*Math.PI/3)*2.55,Math.cos(i*Math.PI/3)*2.55])
  }else if(kind==='fuel'){
    site.clearance=t.bottom-bottom
    site.piers=(t.key as Station).islands.map(u=>[u,0])
  }
  return t.site=site
}

const posts:Record<string,[StructureKind,number,number,number]>={
  'Utility pole':['mast',.32,8.56,.32],
  'Street light':['light',.22,6.43,.22],
  Signpost:['sign',.74,2.83,.13],
  Hydrant:['hydrant',.4,.924,.34],
}
export type StreetFixture={site:Site;post?:Box;wires?:Box[]}
export function fixture(post:Box):StreetFixture|undefined{
  const dimensions=posts[post.reason]
  if(!dimensions)return
  const {p:[x,z],angle:yaw}=post
  const [kind,w,h,d]=dimensions
  const y=ground(x,z)+(kind==='mast'?0:.17)
  return {site:{id:siteID(kind,x,z),kind,base:[x,y,z],size:[w,h,d],yaw,material:materialFor(kind,h,x,z)},post}
}
export const isFixture=(key:object):key is StreetFixture=>'site' in key&&!!key.site&&typeof key.site==='object'&&'base' in key.site
export function keyForPart(key:object){
  if(isFixture(key))return key.site.id
  if(Array.isArray(key))return siteID('building',key[1],key[2])
  if('islands' in key){
    const {x,z}=key as Station
    return siteID('fuel',x,z)
  }
  return ''
}
export function outline(site:Site):XZ[]{
  const [w,,d]=site.size
  const p=site.outline??[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]]
  return p.map(([x,z])=>{const [u,,v]=world(site,[x,0,z]);return [u,v]})
}
