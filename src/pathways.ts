import {SignWriter} from './local-signs'
import {along,junction,type Road,type XY} from './terrain'
import {type V,surface} from './geometry'
import type {Paving} from './paving'

export const backOfWalk=4.35
export const apronHeight=(gap:number)=>gap<backOfWalk?.18:Math.max(-.026,.18-.136*(gap-backOfWalk))
export interface Doorway{
  resident?:number
  p:XY
  sill:XY
  number:number
  yaw:number
  height:number
  stairs:number
}
export function plateSlot(seed:number){return (seed^(seed>>>18))&63}
export function plateNumber(n:number){return 85+37*n}

export type ShopDoor={
  listing?:string
  tenants?:string[]
  stall?:boolean
  slot:number
  p:XY
  sill:XY
  yaw:number
  height:number
  center:XY
  width:number
  opening:number
  start:XY
  end:XY
}

export interface Landing{
  x:number
  z:number
  dx:number
  dz:number
  half:number
  run:number
  deck:number
  grade:number
  count:number
  tread:number
}
export function onStep(stairs:Landing[],x:number,z:number,grade:number){
  for(const s of stairs){
    const px=x-s.x,pz=z-s.z
    if(px*px+pz*pz>12)continue
    const out=px*s.dz-pz*s.dx
    if(out<-.05||out>s.run+.032)continue
    const along=Math.abs(px*s.dx+pz*s.dz)
    if(along>s.half+.043)continue
    const step=Math.min(s.count-1,Math.max(0,Math.floor((out-.392)/s.tread)))
    const y=s.deck+(s.grade-s.deck)*step/(s.count+.34)
    grade=Math.max(grade,y+.021)
  }
  return grade
}

// Neighbouring parcels share the same sloped strip. Stamp each length of
// pavement once, including where diagonal parcel boundaries meet.
const interval=2.25
export class Pathways{
  readonly signs=new SignWriter()
  stairs:Landing[]=[]
  entrances:Doorway[]=[]
  shops:ShopDoor[]=[]
  private frontage=new Map<Road,Map<number,number>>()
  include(r:Road,ax:number,az:number,bx:number,bz:number){
    const project=(x:number,z:number)=>(x-r.a[0])*r.dx+(z-r.a[1])*r.dz
    const across=(x:number,z:number)=>(z-r.a[1])*r.dx-(x-r.a[0])*r.dz
    const a=project(ax,az),b=project(bx,bz)
    const d=across(ax,az),e=across(bx,bz)
    if(d*e<=0||Math.max(Math.abs(d),Math.abs(e))<=r.width+backOfWalk||Math.abs(b-a)<.27)return
    const side=d<0?-1:1
    let parcels=this.frontage.get(r)
    if(!parcels)this.frontage.set(r,parcels=new Map())
    const from=Math.max(0,Math.floor((Math.min(a,b)-.082)/interval))
    const to=Math.min(Math.ceil(r.len/interval),Math.ceil((Math.max(a,b)+.082)/interval))
    for(let j=from;j<to;j++){
      const t=Math.max(0,Math.min(1,((j+.5)*interval-a)/(b-a)))
      const setback=Math.min(12.7,Math.abs(d+(e-d)*t)-r.width+1.22)
      if(setback<=backOfWalk)continue
      const key=side*(j+1)
      parcels.set(key,Math.max(parcels.get(key)??0,setback))
    }
  }
  lay(walk:Paving['walk']){
    for(const [road,parcels] of this.frontage){
      const before=junction(road.a)?7.2:0
      const after=road.len-(junction(road.b)?7.2:0)
      for(const [key,setback] of parcels){
        const lo=(Math.abs(key)-1)*interval,start=Math.max(before,lo),end=Math.min(after,lo+interval)
        if(end<=start)continue
        const side=Math.sign(key)
        const at=(t:number,gap:number):V=>surface(...along(road,t,(road.width+gap)*side),apronHeight(gap))
        const finish=backOfWalk+Math.ceil((setback-backOfWalk)/1.515)*1.515
        for(let gap=backOfWalk;gap<finish-.008;gap+=1.515){
          const next=gap+1.515
          walk.quad(at(start,gap),at(end,gap),at(end,next),at(start,next),
            gap===backOfWalk?0xd2cfc8:0xc7c2ba,(end-start)/8.95,side*.354,side*(gap-backOfWalk)/4.28,start/8.95)
        }
      }
    }
    this.frontage.clear()
  }
}
