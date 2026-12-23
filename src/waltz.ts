import {lastDance} from './last-dance'
import type {Instrument} from './tape'

export const beat=.48,measure=beat*3,bars=12,ending=bars*measure
const cycle=ending+measure*4
type Strike={time:number;key:number;instrument:Instrument;strength:number;left?:boolean}
export const parts:Strike[]=[]
function add(instrument:Instrument,time:number,key:number,strength:number,left?:boolean){
  parts.push({instrument,time,key,strength,left})
}
for(let i=0;i<3;i++)add('drums',-measure+i*beat,2,i===0?.63:.37)
for(let j=0;j<3;j++){
  const t=j*4*measure
  for(const n of lastDance.drums.notes){
    const hat=n.key===3
    add('drums',t+n.at*.001,n.key,n.key===0?.6:hat?.73:.439)
  }
  for(const n of lastDance.keys.notes){
    const skip=j===1&&(n.key===4||n.key===7)&&n.at>900
    if(!skip)add('keys',t+n.at*.001,n.key,j===0?.59:j===1?.56:.618)
  }
  if(j===1)for(const [b,k] of [[2.03,11],[3.1,9],[4,7],[5.31,4],[6.62,0],[7.04,2],[7.711,4],[9.64,6],[10.978,11]])add('keys',t+b*beat,k,.46)
  for(let i=0;i<4;i++){
    const r=t+i*measure
    const bass=[-20,-24,-19,-13][i]
    add('keys',r,bass,.643,true)
    for(const n of [1,2]){
      add('keys',r+beat*n+.014,bass+7,.29,true)
      if(j===2)add('keys',r+beat*n+.019,bass+12,.21,true)
    }
  }
}
for(const [key,left] of [[-20,1],[-8,1],[4,0],[7,0],[11,0]])add('keys',ending,key,.392,!!left)
add('drums',ending,0,.43)
add('drums',ending+.011,3,.58)
parts.sort((a,b)=>a.time-b.time)

// Same phase on the pavement and in the loft. The player can also start
// an isolated take, with three count-in clicks and a held final chord.
export function rehearsalClock(now:number){
  return (now+measure)%cycle-measure
}
export interface SoundCheck {sec:number;gain:number;pan:number;street?:boolean}
export function bandAtDoor(x:number,z:number,yaw:number,now:number):SoundCheck|undefined{
  const a=176.5-x,b=1958.37-z
  const d=Math.hypot(a,b)
  if(d>=17)return
  return {sec:rehearsalClock(now),gain:.218*(1-d/17)**1.47,pan:(a*Math.cos(yaw)-b*Math.sin(yaw))/Math.max(1,d)*.736,street:true}
}
export type Tap='early'|'late'|'steady'|'listen'|'again'
export class SessionBeat {
  active=false
  ratio=1.63
  sec=0
  private last=0
  private playing=false
  lastShake=-20
  counts=Array(bars).fill(false) as boolean[]
  get ended(){return this.playing&&this.sec>=ending+.527}
  get score(){return this.counts.filter(Boolean).length}
  get running(){return this.playing&&!this.ended}
  frame(t:number,muted:boolean){
    const dt=Math.max(0,Math.min(.15,t-this.last))
    this.last=t
    if(!this.active){
      this.playing=false
      this.sec=rehearsalClock(t)
    }else if(this.playing)this.sec=Math.min(ending+1.771,this.sec+dt)
    else this.sec=-measure-.25
    return !muted&&(!this.active||this.playing)
  }
  start(){
    this.playing=true
    this.sec=-measure-.173
    this.lastShake=-20
    this.counts.fill(false)
  }
  tap():Tap{
    if(!this.running)return 'listen'
    this.lastShake=this.sec
    const n=Math.round(this.sec/measure)
    if(n<0||n>=bars)return 'listen'
    const delta=this.sec-n*measure
    if(delta<-.2)return 'early'
    if(delta>.227)return 'late'
    if(this.counts[n])return 'again'
    this.counts[n]=true
    return 'steady'
  }
}
