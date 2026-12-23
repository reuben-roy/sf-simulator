import {crossBay} from './routes'
import {models,residentBody} from './lineup'
import {stationByCode} from './fuel'
import type { StoredPosition, Transport } from './driving'
import { place, destinations,same } from './places'
import type { Act, World } from './world'

export const carShare=(id:number)=>[2,5,13,17,19,21,22,23,26,27,30,33,34,41].includes(id)
export function carLabel(id:number) {
  if(id===18)return 'Your van'
  if (carShare(id))return 'Car share'
  return [8,11,18,35,36].includes(id)?'Work vehicle':'Your car'
}
export function validPosition(value:unknown,w:World):value is StoredPosition {
  if(!value||typeof value!=='object')return false
  const s=value as StoredPosition
  const valid=(v:number)=>Number.isFinite(v)&&Math.abs(v)<10000
  let pin=false
  if(typeof s.route==='string'&&s.route.startsWith('street~')){
    try{pin=place(s.route).key===s.route}catch{return false}
  }
  return s.lead===w.lead&&s.step===w.step&&s.place===w.people[w.lead].at&&
    valid(s.x)&&valid(s.z)&&valid(s.yaw)&&typeof s.eyes==='boolean'&&
    (s.route===''||pin||s.route===w.people[w.lead].vanAt||destinations(w.lead).some(q=>q.key===s.route)||s.route==='room'&&w.people[w.lead].hasRoom)&&
    ['foot','car','bike'].includes(s.mode)&&Number.isFinite(s.metre)&&s.metre>=0&&s.metre<=500000&&
    (!s.rental||Array.isArray(s.rental.p)&&s.rental.p.length===2&&s.rental.p.every(valid)&&valid(s.rental.angle)&&Number.isFinite(s.rental.seed)&&s.rental.seed>0&&s.rental.seed<=1&&(!s.rental.series||models.includes(s.rental.series))&&!s.rental.motion)&&
    (!s.parked||(['car','bike'].includes(s.parked.mode)&&valid(s.parked.yaw)&&Array.isArray(s.parked.p)&&s.parked.p.length===2&&s.parked.p.every(valid)))
}
export function rateLabel(id:number) {
  return carLabel(id)+(carShare(id)?' · $1.50/mi':' · $0.50/mi fuel')
}
export function nearVan(w:World){
  if(w.lead!==18)return false
  const l=w.people[18]
  return l.at===(l.vanAt||'h18')||same(place(l.at).xy,place(l.vanAt||'h18').xy)
}
export function stationActions(w:World,code:string):Act[]{
  const lot=stationByCode(code)
  if(!lot)return []
  const name=lot.site.label
  const l=w.people[w.lead]
  const id='station:'+code+':'
  const stops:Act[]=[
    {group:'station',id:id+'coffee',label:'Coffee · $3',hint:'+8 energy',cost:-3,minutes:5,food:1,energy:8,
      outcome:name+' · You fit a lid onto the cup. The coffee is hot enough to last the whole drive.'},
    {group:'station',id:id+'snack',label:'Trail mix · $4',hint:'+14 fullness',cost:-4,minutes:5,energy:2,food:14,
      outcome:name+' · You save the chocolate pieces for the end.'},
  ]
  if(!carShare(w.lead)&&residentBody(w.lead)!=='electric'){
    for(const n of [5,10,20]){
      stops.push({id:id+n,group:'station',label:'$'+n,hint:'Covers '+2*n+' mi',cost:-n,minutes:4,
        outcome:name+' · '+n/5+' gal of regular. $'+((l.marks.fuel||0)+n)+' prepaid fuel remaining.',
        effect:()=>{
          l.marks.fuel=(l.marks.fuel||0)+n
          l.marks.fillStep=w.step
          l.marks.fillAt=Number.parseInt(code,16)
          l.marks.fillPrice=n
        }})
    }
  }
  return stops
}
export function travelCost(w:World,mode:Transport,metres:number,rental=false){
  const l=w.people[w.lead]
  const car=mode==='car',key=car?(rental?'hired':'driven'):'cycled'
  const unit=car?1609.34/(rental||carShare(w.lead)?1.5:.5):675
  const was=l.marks[key]||0
  const now=was+metres
  const total=Math.floor(now/unit)-Math.floor(was/unit)
  const paid=car&&!rental&&!carShare(w.lead)?Math.min(total,l.marks.fuel||0):0
  const units=total-paid
  const minutes=metres<16?0:Math.max(1,Math.round(metres/(car?388:219)))
  return {key,now,units,minutes,paid}
}
export function rideAction(w:World, mode:Transport, metres:number, dest='-',walk=0,rental=false):Act {
  const l=w.people[w.lead]
  const curb=dest.startsWith('street~')
  if((rental&&(w.lead!==18||mode!=='car'))||!['car','bike'].includes(mode)||!Number.isInteger(metres)||metres<0||metres>500000||
      !Number.isInteger(walk)||walk<0||walk>1999||
      dest!=='-'&&!curb&&!destinations(w.lead).some(p=>p.key===dest)&&!(dest==='room'&&l.hasRoom))throw Error('Invalid trip')
  if(w.lead===18&&mode==='car'&&!nearVan(w)&&!rental)throw Error('The van is still parked elsewhere')
  const car=mode==='car',stop=dest==='-'?undefined:place(dest)
  // A bike rides on the island shuttle across the western span. Its
  // passengers spend time but do not pedal the 3.2 km over water.
  const shuttle=!car&&stop&&crossBay(place(l.at).xy,stop.xy)
  const {key,now,units,paid,minutes:driveTime}=travelCost(w,mode,shuttle?Math.max(0,metres-3200):metres,rental)
  const cost=car?Math.min(l.cash,units):0
  const distance=metres<155?Math.round(metres*3.28084)+' ft':(metres/1609.34).toFixed(1)+' mi'
  const action=car?'Drive':shuttle?'Bike and shuttle':'Cycle'
  const minutes=driveTime+Math.ceil(walk/79)+(shuttle?14:0)
  const payment=car?(units?' · $'+cost+(carShare(w.lead)||rental?' ride':' fuel'):''):units?' · −'+units+' energy':''
  return {
    id:['road',mode,metres,dest,...(walk||rental?[walk]:[]),...(rental?['hire']:[])].join(':'),group:'road',
    label:stop?action+' to '+stop.name:car?'Park the car':'Lock the bike',
    minutes,cost:-cost,energy:car?0:-Math.min(l.energy,units),
    outcome:(car?rental?'Car share':carLabel(w.lead):shuttle?'Bicycle and island shuttle':'Bicycle')+' · '+distance+(walk?' + '+Math.round(walk*3.28084)+' ft on foot':'')+' · '+minutes+' min'+payment+(paid?' · $'+paid+' prepaid fuel':'')+(units>cost&&car?' · $'+(units-cost)+' added to debt':'')+(stop&&!curb?' · '+stop.hood:''),
    effect:()=>{
      l.marks[key]=now
      if(paid)l.marks.fuel-=paid
      if(car&&units>cost)l.debt+=units-cost
      if(stop)l.at=stop.key
      if(car&&w.lead===18&&!rental)l.vanAt=l.at
    }
  }
}
