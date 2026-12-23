import {dollars,type Act,type World} from './world'
import {nearest,streetsAt,type XY} from './terrain'

export type StreetImpact={kind:'sign'|'person';p:XY;speed:number;direction:number}
export const postKey=([x,z]:XY)=>Math.round(x*100)+'~'+Math.round(z*100)

// Store measurements, never a client-supplied price. A single fixed step can
// reach a pair of people at once. One journal entry settles that whole event.
export function contactToken(items:StreetImpact[]){
  if(!items.length||items.length>4)throw Error('Invalid contact count')
  return 'impact:'+items.map(e=>[
    e.kind==='sign'?'s':'p',postKey(e.p),Math.max(1,Math.min(500,Math.round(e.speed*10))),Math.round(e.direction*1000)
  ].join('~')).join(',')
}
export function readContacts(token:string):StreetImpact[]{
  if(!token.startsWith('impact:')||token.length>180)throw Error('Invalid collision record')
  const items=token.slice(7).split(',')
  if(!items.length||items.length>4)throw Error('Invalid collision count')
  const hits=items.map((row):StreetImpact=>{
    const [kind,x,z,speed,angle]=row.split('~')
    if(!['p','s'].includes(kind)||![x,z,speed,angle].every(n=>Number.isInteger(Number(n)))||
       Math.max(Math.abs(+x),Math.abs(+z))>1000000||+speed<1||+speed>500||Math.abs(+angle)>3142)throw Error('Invalid contact')
    return {kind:kind==='s'?'sign':'person',p:[+x/100,+z/100],speed:+speed/10,direction:+angle/1000}
  })
  if(contactToken(hits)!==token)throw Error('Invalid collision data')
  return hits
}

// Fictional game costs. Even a low-speed incident can cost a day's earnings.
// Scale the variable portion with the energy transferred, not the speedometer.
export function chargeFor({kind,speed}:StreetImpact){
  const raw=kind==='sign'?185+12*speed+1.28*speed**2:850+85*speed+18*speed**2
  return Math.round(raw/5)*5
}

export type CollisionNotice={label:string;paid:number;owed:number}
export function incident(w:World,token:string):Act&{notice:CollisionNotice}{
  const hits=readContacts(token),driver=w.people[w.lead]
  const signs=new Map<string,number>()
  for(const hit of hits)if(hit.kind==='sign'){
    const k=postKey(hit.p)
    if(signs.has(k)||w.downSigns?.[k]!==undefined)throw Error('That sign is already down')
    signs.set(k,hit.direction)
  }
  const people=hits.length-signs.size
  const total=hits.reduce((n,h)=>n+chargeFor(h),0)
  const paid=Math.min(driver.cash,total),owing=total-paid
  const label=people?'Pedestrian collision':'Street sign knocked down'
  const where=hits[0].p
  const location=nearest(...where,streetsAt(...where)).road?.name
  const details=[
    location,
    people? (people>1?people+' pedestrians · ':'')+'Medical and liability costs':'',
    signs.size?(signs.size>1?signs.size+' signs · ':'')+'Sign replacement':''
  ].filter(Boolean).join(' · ')
  const cost=dollars(total)+(owing?' · '+dollars(paid)+' paid · '+dollars(owing)+' owed':' paid')
  return {
    id:token,label,group:'incident',minutes:0,cost:-paid,notice:{label,paid,owed:owing},
    outcome:details+' · '+cost+'.',
    effect:()=>{
      for(const [key,angle] of signs)(w.downSigns??={})[key]=angle
      driver.marks.collisionBills=(driver.marks.collisionBills||0)+owing
      driver.marks.claimTotal=(driver.marks.claimTotal||0)+total
    }
  }
}

export function settleClaim(w:World):Act{
  const l=w.people[w.lead],due=l.marks.collisionBills||0
  const paid=Math.min(due,l.cash)
  return {id:'claims:pay',group:'claims',label:'Pay '+dollars(paid),cost:-paid,minutes:0,
    reason:paid>0?undefined:'No payment available',
    outcome:paid===due?'Collision costs paid in full.':dollars(due-paid)+' left in collision costs.',
    effect:()=>{l.marks.collisionBills-=paid}}
}
