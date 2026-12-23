// Six pieces in the counter tray. Weights and readings are whole ounces.
export function crop(day:number){
  const weights=[6,8,5,9,10,7]
  let state=(day*2557)>>>0
  if(state)for(let i=weights.length-1;i>0;i--){
    state=(Math.imul(state,1664525)+1013904223)>>>0
    const j=state%(i+1),a=weights[i]
    weights[i]=weights[j]
    weights[j]=a
  }
  return {weights,goal:[24,20,23,25,21,22,23][day%7]}
}

export function ounces(weights:number[],pan:number[]){
  return pan.reduce((a,i)=>a+weights[i],0)
}
export function exchangePeach(pan:number[],i:number){
  if(pan.includes(i))return pan.filter(n=>n!==i)
  return [...pan.slice(-2),i]
}

export function packPan(pan:number[]){
  return pan.map(n=>n+1).sort().join('')
}
export function checkPan(day:number,code:string){
  if(!/^[1-6]{3}$/.test(code))return false
  const pan=Array.from(code,n=>Number(n)-1)
  const {weights,goal}=crop(day)
  return new Set(pan).size===3&&packPan(pan)===code&&ounces(weights,pan)===goal
}

export function nearestBag(weights:number[],goal:number,pan:number[]){
  // Keep as many of the player's choices as possible when giving a hint.
  let keep=-1,found:number[]=[]
  for(let a=0;a<4;a++)for(let b=a+1;b<5;b++)for(let c=b+1;c<6;c++){
    const set=[a,b,c]
    if(ounces(weights,set)!==goal)continue
    const overlap=pan.filter(n=>set.includes(n)).length
    if(overlap>keep){keep=overlap;found=set}
  }
  return pan.find(i=>!found.includes(i))??found.find(i=>!pan.includes(i))
}

export function bakeryContact(lead:number){return lead===8?35:8}

import type {World} from './world'
export function bakeryBatch(w:World){
  return w.crossings.findLast(c=>c.object==='peaches')
}
export function hasFruit(w:World,date:number){
  const bag=bakeryBatch(w)
  return !!bag&&(!bag.resolved||Math.floor((bag.answeredAt??bag.time)/1440)===date)
}
export function bakeState(w:World){
  const c=bakeryBatch(w)
  if(!c)return 'none'
  if(!c.resolved)return 'waiting'
  if(w.now-(c.answeredAt??c.time)>=(c.choice===0?16:72)*60)return 'sold'
  return c.choice===0?'tarts':'jam'
}
