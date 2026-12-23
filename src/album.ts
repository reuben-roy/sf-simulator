import type {Act,World} from './world'
import {burst,doors,lastSong,saturdaySpot} from './saturday'
import {person} from './people'
import {same,place} from './places'

export const filmStocks=['Color','B&W','Amber']
export const captions={
  water:'The flood on 24th Street',
  first:'Elena & Rosario',
  company:'One last number',
  sugar:'Orange blossom & almond',
  kitchen:'24th Street Hall',
  stage:'Under the stage lights',
  lamps:'Lanterns at Mina’s',
  vines:'In the courtyard'
}
export type Subject=keyof typeof captions
export type Print={step:number;who:number;to:number;at:number;subject:Subject;stock:number;name:string}
export type Picture={step:number;image:string}
const pages=['Before six','On the floor','Around the room']

export function cameraLocation(w:World){
  if(!w.wedding||w.now<burst||w.now>=lastSong)return
  const key=place(w.people[w.lead].at).xy
  if(same(key,place('banquet').xy))return 'banquet'
  if(same(key,place('hall').xy))return 'hall'
  if(w.wedding.ceremony==='restaurant'&&same(key,place('mina').xy))return 'mina'
}
export function availableSubjects(w:World):Subject[]{
  const location=cameraLocation(w),b=w.wedding
  if(!b||!location)return []
  const early=w.now<doors
  const result:Subject[]=[]
  if(location==='banquet'){
    result.push('kitchen')
    if(early)result.push('water','sugar')
  }else if(location==='hall'){
    result.push('stage','company','vines')
    if(!early&&b.ceremony!=='restaurant')result.push('first','sugar')
  }else{
    result.push('lamps')
    if(!early)result.push('sugar','first')
  }
  return result
}
export function recipients(w:World){
  return [w.lead===41?10:41,23,28,22,10,25,18].filter((id,i,a)=>id!==w.lead&&a.indexOf(id)===i)
}
export function pageName(w:World,subject:Subject){
  const page=w.now<doors?0:subject==='company'||subject==='first'?1:2
  return 'Wedding album · '+pages[page]
}
export function fullPage(w:World,subject:Subject){
  return w.wedding?.prints?.some(p=>p.name===pageName(w,subject))
}
export function sendPrint(w:World,subject:string,stock:number,to=0):Act{
  const id=w.lead,b=w.wedding
  const target=availableSubjects(w).find(item=>item===subject)
  if(!b||!target||fullPage(w,target)||!Number.isInteger(stock)||!filmStocks[stock]||
    to!==0&&!recipients(w).includes(to))throw Error('No blank page for that picture.')
  const name=pageName(w,target)
  const author=person(id).name
  const title=captions[target]
  const line=target==='water'?'The first picture, before anyone knew where dinner would be.':
    target==='first'?'Here’s the turn they practiced in the hallway.':
    target==='company'?'I got the last number. You can almost hear the count.':
    target==='sugar'?'A picture before anyone cuts into it.':
    target==='vines'?'It looked different under those lights, didn’t it?':
    target==='lamps'?'Mina made room for all of us. This is how I want to remember it.':
    target==='stage'?'My favorite light in the hall.':'One for the album. Remember this room?'
  const note=to?'You sent a print to '+person(to).name+'. A second copy is in your bag.':'You wrote your name on the back. The print is in your bag.'
  return {id:'photo:'+target+':'+stock+':'+to,label:title,group:'picture',minutes:2,other:to||undefined,
    outcome:note,effect:()=>{
      const print:Print={step:w.step,who:id,to,at:w.now,subject:target,stock,name}
      ;(b.prints??=[]).push(print)
      w.people[id].items.push(name)
      if(!to)return
      w.people[to].items.push(name)
      w.texts.push({from:id,to,time:w.now,index:w.step,body:line,spot:'banquet',photo:true})
      const pair=Math.min(id,to)+'/'+Math.max(id,to)
      if(!(pair in w.bonds))w.bonds[pair]=0
      w.log.push({active:false,at:saturdaySpot(w,to)??w.people[to].at,who:to,other:id,title:'A print from '+author,
        text:author+' sent you a photograph. “'+line+'”',time:w.now,index:w.step,cash:0})
    }}
}

export function answerPrint(w:World):Act[]{
  const shots=w.wedding?.prints?.filter(p=>p.to===w.lead)??[]
  return shots.flatMap(p=>{
    const key='print-reply-'+p.step
    if(w.flags[key])return []
    const caption=captions[p.subject]
    return [
      {title:'Ask for a copy for the couple',text:'Can I get a second one for Elena and Rosario? Leave it with the cook.'},
      {title:'Keep it between you',text:'I’m keeping this one for myself. I like remembering that you were there.'}
    ].map(({title,text},i)=>({
      id:'print-reply:'+p.step+':'+i,label:title,group:'picture',minutes:3,hint:caption,other:p.who,
      outcome: i?'You tuck the print between two pages of a favorite book.':'Luz puts an extra envelope aside for the couple.',
      effect:()=>{
        w.flags[key]=i?'private':'copy'
        const a=w.lead,b=p.who,pair=Math.min(a,b)+'/'+Math.max(a,b)
        w.bonds[pair]=(w.bonds[pair]??0)+1
        w.texts.push({from:a,to:b,body:text,spot:'banquet',time:w.now,index:w.step})
        if(i===0)w.people[23].items.push('An envelope for Elena & Rosario · '+caption)
      }
    }))
  })
}
