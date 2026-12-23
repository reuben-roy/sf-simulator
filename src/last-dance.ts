import type {Act,World} from './world'
import {person} from './people'
import {encodeTake,type Instrument,type Take} from './tape'

export const songbook='Last Dance · sheet music'
export const marigolds='A bunch of marigolds'
export const plazaSales=[
  {id:'marigolds',label:'Buy marigolds',minutes:5,cost:-4},
  {id:'fruitcup',label:'Mango with lime',minutes:5,cost:-3},
  {id:'score',label:'Look through the music',minutes:10,cost:0}
]
export function sale(w:World,i:number){
  const l=w.people[w.lead]
  if(i===0&&l.items.includes(marigolds)||i===2&&l.items.includes(songbook))return
  return plazaSales[i]
}
const vase=(where:string)=>where==='mission'?'rehearsalVase':'recitalVase'
export function dedication(w:World,where:string){
  const source=w.flags[vase(where)]
  if(!source)return
  const [giver,time]=source.split(':').map(Number)
  return {giver,time,fresh:w.now-time<5*1440}
}
export function inThePlaza(w:World,venue:string,meet:(id:number)=>void):Act[]{
  const l=w.people[w.lead]
  const list:Act[]=[]
  if(venue==='mission')for(let i=0;i<plazaSales.length;i++){
    const option=sale(w,i)
    if(!option)continue
    const result=[
      'The flower seller ties six stems with a blue rubber band. “There’s a jar by the piano upstairs. Or take them over to the dancers on Madrid.”',
      'Lime, salt and just a little chile. Halfway down the cup you find a wedge of pineapple.',
      'Between two method books you find a photocopy marked “Cora, last dance, in E minor.” The seller lets you keep it. Try it upstairs or listen from your bag.'
    ][i]
    list.push({...option,group:'here',food:i===1?21:0,energy:i===1?3:0,outcome:result,
      effect:()=>{
        if(i===0)l.items.push(marigolds)
        else if(i===2)l.items.push(songbook)
      }})
  }
  if(l.items.includes(marigolds)&&['mission','hall'].includes(venue)){
    const prior=dedication(w,venue)
    const other=w.lead===28?25:28
    if(!prior?.fresh)list.push({id:'vase:'+venue,group:'here',label:venue==='mission'?'Leave flowers by the piano':'Leave flowers for the dancers',
      minutes:5,other,hint:'Text '+person(other).name,
      outcome:venue==='mission'?'You fill the jar from the sink. For the first time in weeks somebody dusts the piano. Your name is on the paper sleeve beside the flowers.':
        'You put the jar on the table by the stage. Someone writes your name on the sleeve in gold ink.',
      effect:()=>{
        meet(other)
        l.items=l.items.filter(s=>s!==marigolds)
        w.flags[vase(venue)]=w.lead+':'+w.now
        w.texts.push({from:w.lead,to:other,index:w.step,time:w.now,body:venue==='mission'?'Left some marigolds on the piano above the plaza. Will you give them a little water when you go in?':'The jar on the edge of the stage is for the dancers. Marigolds, from the plaza on 24th.'})
      }})
  }
  return list
}

// Four bars in E minor. The numbers index the three playable instruments.
// Pickup notes land just behind the beat to give the melody a lilt.
function bars(instrument:Instrument,score:number[][]):Take{
  return {instrument,notes:score.map(([beat,key])=>({key,at:Math.round(beat*480/10)*10}))}
}
export const lastDance={
  keys:bars('keys',[[0,4],[.72,7],[1,11],[2,7],[2.65,9],[3,7],[4,4],[5,0],[5.7,4],[6,9],[7,7],[7.7,4],[8,2],[8.7,6],[9,7],[10,6],[10.7,2],[11,4]]),
  bass:bars('bass',[[0,0],[1.68,4],[2,2],[3,5],[4.64,2],[5,0],[6,3],[7.65,4],[8,3],[9,4],[10.7,1],[11,0]]),
  drums:bars('drums',[[0,0],[1,3],[1.7,3],[2,2],[3,0],[3.7,2],[4,3],[5,3],[6,0],[7,1],[7.7,3],[8,2],[9,0],[9.71,3],[10,3],[10.66,1],[11,0]])
}
export const sheetMusic=encodeTake(lastDance.keys)
export const sheetBass=encodeTake(lastDance.bass)
