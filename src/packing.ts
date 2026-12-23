import type {World,Act} from './world'
import {same,place} from './places'
import {doors,burst} from './saturday'

export const labels=['Mole','Calabaza','Calabaza','Mole','Calabaza','Mole','Mole','Calabaza']
export const totes=['First table','Choir','The cousins','Back row']
export function nextMeal(order:number[]){
  if(order.length>=labels.length)return ''
  if(order.length%2===0)return 'Either dish'
  return labels[order.at(-1)!]==='Mole'?'Calabaza':'Mole'
}
export function canPack(order:number[],i:number){
  return Number.isInteger(i)&&i>=0&&i<labels.length&&!order.includes(i)&&(order.length%2===0||labels[i]===nextMeal(order))
}
export function limit(w:World){return Math.min(8,doors-w.now-6)}
export function kitchenOpen(w:World){
  return w.now>=burst&&limit(w)>0&&!!w.wedding&&w.wedding.trays===undefined&&same(place(w.people[w.lead].at).xy,place('banquet').xy)
}
export function salvage(w:World,sequence:string):Act{
  const b=w.wedding
  if(!b||!kitchenOpen(w)||!sequence.length||sequence.length>limit(w)||!/^[0-7]+$/.test(sequence))throw Error('No open pans here.')
  const order:number[]=[]
  for(const n of sequence){
    if(!canPack(order,Number(n)))throw Error('Each carrier takes one of each dish.')
    order.push(Number(n))
  }
  const n=order.length,id=w.lead,other=id===23?41:23
  const outcome=(id===23?'You':'Luz and you')+' shut the water off and seal '+n+' '+(n===1?'pan':'pans')+'. '+
    (n===8?'All eighty plates can leave on time.':(n*10)+' hot dinners are ready. The neighbors could still cover two more pans.')
  return {id:'trays:'+sequence,label:'Seal the hot pans',minutes:6+n,group:'wedding',other,outcome,effect:()=>{
    b.trays=n;b.packing=sequence
    const label=n+' sealed '+(n===1?'pan':'pans')+' · 24th Street'
    w.people[23].items.push(label)
    if(id!==23)w.people[id].items.push('Kitchen towel from Luz')
    const bond=Math.min(id,other)+'/'+Math.max(id,other)
    w.bonds[bond]=(w.bonds[bond]??0)+1
    w.texts.push({from:id,to:other,body:'The water’s off. '+(n*10)+' dinners are wrapped and ready by the door.',spot:'banquet',index:w.step,time:w.now+6+n})
  }}
}
