import {business} from './directory'
import {type XY,distance,ground} from './terrain'
import type {ShopDoor} from './pathways'
import type {Collider} from './buildings'
import faces from './food-doors.json'
import stalls from './food-stalls.json'

type Lease={left:boolean;codes:string[]}
export type Frontage=Map<number,Lease>
const byBlock=new Map<number,Map<number,Frontage>>()
const access=new Map<string,XY>()
const counters=new Set<string>()
for(const [x,z,edge,bay,door,u,d,codes] of faces as [number,number,number,number,number,number,number,string[]][]){
  const key=x*100000+z
  let block=byBlock.get(key)
  if(!block)byBlock.set(key,block=new Map())
  let side=block.get(edge)
  if(!side)block.set(edge,side=new Map())
  side.set(bay,{left:!!door,codes})
  for(const code of codes)access.set(code,[u/100,d/100])
}
export const foodAccess=(code:string)=>access.get(code)
export const isStall=(code:string)=>counters.has(code)
export const diningDoors=(x:number,z:number)=>byBlock.get(x*100000+z)
export function diningStyle(code:string){
  const name=business(code)?.label.toLowerCase()??''
  const style=/sushi|ramen|pho\b|teriyaki|noodle|japan|pasta|thai|wok|korean|chinese|dumpling|udon|izakaya|hot.?pot|sichuan|dim sum/.test(name)?10:
    /bakery|baked|bread|croissant|donut|bagel|doughnut|pastry|cake|patisserie|dessert|cr[eê]pe|bakehouse/.test(name)?7:
    /\btea\b|boba|tapioca|matcha|milk.?tea|teahouse/.test(name)?5:9
  return style+12*(parseInt(code.slice(-2),16)%4)
}
export function diningName(codes:string[]){
  return codes.length>1?'Market Hall':business(codes[0])?.label??'Counter'
}
export function atCounter(door:ShopDoor,code?:string):ShopDoor{
  return code&&door.tenants?.includes(code)?{...door,listing:code,slot:diningStyle(code)}:door
}
export function diningLabel(door:ShopDoor){
  if(door.listing)return business(door.listing)?.label
  if(door.tenants)return diningName(door.tenants)
}

function stall([x,z,yaw,scale,,codes]:[number,number,number,number,number,string[]]){
  const s=Math.sin(yaw),c=Math.cos(yaw)
  const at=(u:number,v:number):XY=>[x+c*u+s*v,z-s*u+c*v]
  const half=1.49*scale,depth=1.2*scale
  const name=diningName(codes)
  const listing=codes.length===1?codes[0]:undefined
  const door:ShopDoor={
    slot:diningStyle(codes[0]),start:at(half,0),end:at(-half,0),center:[x,z],opening:Math.min(1.02,half),width:2*half,p:at(0,.91),sill:at(0,.12),yaw,height:ground(x,z)+.185,tenants:codes,listing,stall:true,
  }
  for(const code of codes){access.set(code,at(0,1.12));counters.add(code)}
  const box:Collider={x,z,points:[at(-half,-depth),at(half,-depth),at(half,.012),at(-half,.012)],r:Math.hypot(half,depth)+.07}
  return {name,codes,x,z,s,c,at,scale,door,half,depth,box}
}
export const kiosks=(stalls as Parameters<typeof stall>[0][]).map(stall)
export function stallBounds(x:number,z:number,r:number){
  const found:Collider[]=[]
  for(const shop of kiosks)if((shop.x-x)**2+(shop.z-z)**2<r*r)found.push(shop.box)
  return found
}
const areas=new Map<number,XY[]>()
const grid=(x:number,z:number)=>Math.floor(x/64)+1024*Math.floor(z/64)
for(const counter of kiosks){
  const {x,z}=counter
  for(let a=x-4;a<=x+68;a+=64)for(let b=z-4;b<=z+68;b+=64){
    const key=grid(a,b)
    if(!areas.has(key))areas.set(key,[])
    areas.get(key)!.push([x,z])
  }
}
export const nearStall=(x:number,z:number,r=2.65)=>areas.get(grid(x,z))?.some(p=>distance([x,z],p)<r)
