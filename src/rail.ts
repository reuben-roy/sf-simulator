import { along, ground, streets, type Road, type XY } from './terrain'

// Easting at the near side of each playable stop. The horizontal alignment
// comes from the same city centreline used for road and pavement geometry.
export const stations = [
  {key:'vanNess',name:'Van Ness',x:-185,hood:'Polk Gulch'},
  {key:'hyde',name:'Hyde',x:211,hood:'Nob Hill'},
  {key:'powell',name:'Powell',x:932,hood:'Nob Hill'},
  {key:'grant',name:'Grant',x:1216,hood:'Chinatown'},
  {key:'montgomery',name:'Montgomery',x:1494,hood:'Financial District'},
  {key:'drumm',name:'Drumm',x:2051,hood:'Financial District'},
]
export type Station=typeof stations[number]
export const stopAt=(key:string)=>stations.find(s=>s.key===key)
export const cableFare=8
export const cableSpeed=4.25
export const gauge=1.067
export const trackCenter=1.54
export function hasTracks(r:Road){
  return r.name==='California St'&&Math.max(r.a[0],r.b[0])>-202&&Math.min(r.a[0],r.b[0])<2071
}
let blocks:Road[]=[]
export function trackPoint(x:number,side:number):XY{
  if(!blocks.length)blocks=streets().filter(hasTracks).sort((a,b)=>a.a[0]-b.a[0])
  const road=blocks.find(r=>Math.max(r.a[0],r.b[0])>=x)??blocks[blocks.length-1]
  return along(road,(x-road.a[0])/road.dx,Math.sign(road.dx)*side)
}
export function cablePosition(x:number,direction:number){
  const side=trackCenter*direction
  const p=trackPoint(x,side)
  const nose=trackPoint(x+direction*3,side),tail=trackPoint(x-direction*3,side)
  const rise=ground(...nose),low=ground(...tail)
  const yaw=Math.atan2(nose[0]-tail[0],nose[1]-tail[1])
  return {p,y:(rise+low)*.5+.096,yaw,grade:Math.atan((rise-low)/6.08)}
}
export function platform(s:Station){
  return trackPoint(s.x-4.75,6.81*(s===stations.at(-1)?-1:1))
}
export function nextStop(x:number,direction:number){
  const list=direction>0?stations:[...stations].reverse()
  return list.find(s=>(s.x-x)*direction>1)??list[list.length-1]
}
export function lineTime(from:Station,to:Station){
  const stops=Math.abs(stations.indexOf(to)-stations.indexOf(from))
  return Math.max(1,Math.round(Math.abs(to.x-from.x)*1.014/(60*cableSpeed)+.95*stops))
}

export type Service={from:Station;to:Station}
export type Train={x:number;dir:number;speed:number;target:Station;next:Station;dwell:number;done:boolean}
export function depart({from,to}:Service):Train{
  const dir=to.x>from.x?1:-1
  return {x:from.x,dir,speed:0,target:to,next:nextStop(from.x,dir),dwell:.52,done:false}
}
export function requestStop(train:Train){
  if(!train.done)train.target=train.next
}
// Bound each integration step so that an accelerated journey still calls at
// every stop in order. The traveller can decide to leave at any of them.
export function roll(train:Train,seconds:number){
  for(let time=0;!train.done&&time<seconds;time+=.05){
    const dt=Math.min(.05,seconds-time)
    if(train.dwell>0){train.dwell-=dt;continue}
    const remaining=Math.abs(train.x-train.next.x)
    const approach=Math.max(.41,Math.sqrt(remaining*2.4))
    train.speed=Math.min(cableSpeed,train.speed+dt*1.4,approach)
    const step=train.speed*dt/1.014
    if(remaining>step)train.x+=step*train.dir
    else{
      train.x=train.next.x
      train.speed=0
      train.dwell=4.85
      train.done=train.next===train.target
      if(!train.done)train.next=nextStop(train.x,train.dir)
    }
  }
}
export function atPlatform(train:Train){
  return train.dwell>0&&stations.find(s=>s.x===train.x)
}
