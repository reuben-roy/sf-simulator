import * as T from 'three'
import {companion,drying,glazes,type Piece} from './pottery'
import {potterySet,dropSet} from './stoneware'
import {type World,day,days} from './world'
import {person} from './people'
import {type RoomKit,pi} from './room-kit'
import type {V} from './geometry'

function mount(k:RoomKit,get:(w:World)=>Piece|undefined,at:V,phi:number){
  let visual:T.Group|undefined,last=''
  const before=k.arrange
  k.arrange=w=>{
    before?.(w)
    const p=get(w)
    const state=p?[p.serial,p.ready<=w.now,companion(w,p)].join():''
    if(state===last)return
    last=state
    if(visual){dropSet(visual);visual=undefined}
    if(!p)return
    visual=potterySet(w,p,true)
    visual.position.set(...at)
    visual.rotation.y=phi
    k.static.add(visual)
  }
  k.disposal.push(()=>{if(visual)dropSet(visual)})
}

export function mantelpiece(k:RoomKit){
  const id=k.world.lead
  const item=(w:World)=>w.pottery?.findLast(p=>p.potter===id&&p.taken!==undefined)
  const x=-2.116,z=-.152,h=.604
  mount(k,item,[x,h,z],Math.PI*.5)
  const before=k.arrange!
  k.arrange=w=>{
    before(w)
    const p=item(w)
    if(!p||k.hot.has('my-ware'))return
    k.exhibit('my-ware',[x,h+.052,z],'The bowl from Dogpatch',[x+.483,h+.316,z+.095],{
      label:'Look at the foot',
      text:w=>{
        const m=item(w)!
        const friend=companion(w,m)
        const who=person(id).name
        const body=glazes[+m.code[0]].name+' stoneware. Under the foot you can feel the little groove where you wrote “'+who+'”.'
        return body+(friend===0?' The gravy boat pours so neatly that June refuses to put flowers in it.':friend===1?' The little one still smells faintly of olives.':'')
      }
    },3.33)
  }
}

export function pickupRack(k:RoomKit,x:number,y:number,z:number){
  mount(k,drying,[x,y,z],pi)
  const others=(w:World)=>w.pottery?.filter(p=>p.potter!==w.lead&&!p.taken).slice(-3)??[]
  for(let j=0;j<3;j++)mount(k,w=>others(w)[j],[x+(j-1)*.694,y+.482,z],pi)
  k.exhibit('kiln-ticket',[x,y+.073,z-.034],'The pickup shelf',[x+.085,y+.312,z-.772],{
    label:'Check your kiln ticket',
    text:w=>{
      const p=drying(w)
      if(!p){
        const waiting=others(w)
        if(waiting.length)return 'On the shelf above yours, a strip of tape reads “'+waiting.map(q=>person(q.potter).name).join(', ')+'.” Everything is wrapped in old issues of the paper.'
        return 'One shelf for damp clay. One for finished work. Under somebody’s initials, another hand has written “Do not turn my soup bowls into planters.”'
      }
      const pair=companion(w,p)
      const title='Ticket № '+p.serial+' · '+glazes[+p.code[0]].name+'. '
      if(w.now<p.ready)return title+'Your bowl is still drying. Come back '+days[day(p.ready)%7]+' at 9 am.'
      return title+'Cool enough to take home.'+(pair===0?' Beside it sits June’s gravy boat.':pair===1?' In the little bowl June made you find a single olive pit.':'')
    },
    select:(_,a)=>a.id.startsWith('collect-pot-')
  },5.942)
}
