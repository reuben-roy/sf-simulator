import {place,same} from './places'
import {person} from './people'
import {doors,lastSong,saturdaySpot} from './saturday'
import type {World,Act} from './world'

export const chorus=['Count it off','Change direction','The last beat']
export const moves=[['Lead left','Lead right'],['Turn in place','Sweep across'],['Take a bow','Bump elbows']]
export const line=[6,18,30]
export function callFor(tick:number){return line.findIndex(last=>tick<last-1)}
export class Duet{
  active=false
  steps=['-','-','-']
  constructor(public prepared:boolean){}
  reset(){this.steps=['-','-','-']}
  get script(){return this.steps.join('')}
  get routine(){return this.steps.map((s,i)=>s!=='-'?s:i===2&&this.prepared?'1':'0').join('')}
  call(tick:number,choice:0|1){
    const i=callFor(tick)
    if(i>=0)this.steps[i]=String(choice)
  }
}
export function rehearsedBump(w:World){
  return w.flags.elbows==='yes'||
    w.flags.elbows===undefined&&!w.people[10].items.includes('Dance diagram')&&!w.people[28].items.includes('Finale steps')
}
export function partner(w:World){
  if(!w.wedding||w.now<doors||w.now>=lastSong||w.wedding.duet||w.wedding.photos===10)return 0
  if(!same(place(w.people[w.lead].at).xy,place('hall').xy))return 0
  const other=w.lead===28?10:w.lead===10?28:0
  if(!other||saturdaySpot(w,other)!=='hall'||w.plans.some(p=>!p.missed&&p.at!=='hall'&&(other===p.a||other===p.b)&&w.now>=p.start&&w.now<p.start+90))return 0
  return other
}
export function duetAct(w:World,script:string):Act{
  const other=partner(w),b=w.wedding
  if(!other||!b||!/^[01-]{3}$/.test(script))throw Error('The dance is over.')
  const d=new Duet(rehearsedBump(w))
  d.steps=script.split('')
  const bump=d.routine[2]==='1'
  const both=w.lead,them=person(other).name
  const laughter=w.flags.elbows==='yes'?'The front row knows the joke. Six pairs of elbows come up at once.':'You hear someone start laughing in the wings. It’s the pianist.'
  const cue=script==='---'?them+' takes the lead. ':d.routine[1]==='1'?'You use every inch of floor. ':'Two turns, almost on the same floorboard. '
  const end=bump?'On the last beat your elbows touch. '+laughter:'You finish shoulder to shoulder. '+them+' holds on when you bow.'
  return {id:'duet:'+script,label:'Dance with '+them,minutes:10,group:'dance',other,
    energy:5,outcome:cue+end,effect:()=>{
      b.duet=d.routine
      w.bonds['10/28']=(w.bonds['10/28']??0)+2
      for(const id of [10,28])w.people[id].items.push(bump?'The elbow-bump program':'The last bow · program')
      w.texts.push({from:other,to:both,time:w.now+10,index:w.step,spot:'banquet',
        body:bump?'I told you we should keep the mistake. One more time next year?':'Remember how long we held that bow? I didn’t want to let go.'})
      w.log.push({active:false,who:other,other:both,at:'hall',title:'Ten minutes on the floor',
        text:'You got your dance with '+person(both).name+'. '+(bump?'You kept the elbow bump in.':'You bowed together.'),time:w.now+10,index:w.step,cash:0})
    }}
}
