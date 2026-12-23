import {useLayoutEffect,useState} from 'preact/hooks'
import {Check,ChefHat,ChevronRight,Footprints,Hand,X} from 'lucide-preact'
import {dishes} from './teahouse'
import {tickets} from './orders'
import {clock,day,dollars,duringDinner,serviceStart,lastOrder,serviceAct,type World,type Act} from './world'
import type {Spot} from './room-kit'
import type {walkIn,WalkIn} from './room-move'
import './service.css'

type Props={world:World;room:WalkIn;move:ReturnType<typeof walkIn>;job:Act;finish:(a?:Act)=>void;sound:()=>void}
type Stage='pass'|'pick'|'carry'|'drop'|'close'
export function WaitingTables({world:w,room,move,job,finish,sound}:Props){
  const k=room.k,ss=k.service!
  const orders=tickets(day(w.now))
  const [round,next]=useState(0)
  const [stage,set]=useState<Stage>('pass')
  const [walking,walk]=useState(false)
  const [message,say]=useState('')
  const [quit,confirm]=useState(false)
  const order=orders[round]
  const {table,dish}=order
  const guests=duringDinner(w,job)
  const carrying=stage==='carry'||stage==='drop'
  const target=carrying?ss.delivery(table):ss.counter
  const hot=stage==='close'||quit?[]:stage==='pick'?ss.plates:[target]
  const [start,end]=[serviceStart(w,job),w.now+job.minutes]
  const last=lastOrder(w,job)
  const time=Math.min(last,start+Math.floor((last-start)*(.115+round*.359+((carrying||stage==='close')?.167:0))))
  function arrive(s:Spot,after:()=>void){
    if(!s.eye)return
    const [x,,z]=s.eye
    move.lead({x,z},s,()=>{
      walk(false)
      if(Math.hypot(move.pose.x-x,move.pose.z-z)<.396)after()
      else say('Move a little closer to the aisle.')
    },()=>walk(false))
    walk(true)
  }
  function collect(){
    say('')
    arrive(ss.counter,()=>set('pick'))
  }
  function carry(i:number){
    if(i!==dish){
      say('That’s '+dishes[i].toLowerCase()+'. Table '+table+' wants '+dishes[dish].toLowerCase()+'.')
      return
    }
    ss.lift(dish);say('');sound()
    set('carry')
    move.lead({x:move.pose.x,z:move.pose.z},ss.delivery(table),()=>{},()=>{})
  }
  function serve(){
    const [x,,z]=target.at
    if(stage!=='drop'||Math.hypot(move.pose.x-x,move.pose.z-z)>1.372){
      arrive(ss.delivery(table),()=>set('drop'))
      return
    }
    ss.put(order,guests)
    sound()
    if(round===orders.length-1){set('close');say('');return}
    say('Table '+table+' served')
    next(round+1);set('pass')
  }
  function leave(){move.cancel();walk(false);confirm(!quit)}
  function activate(key:string){
    if(quit||stage==='close')return
    if(walking){move.cancel();return}
    if(stage==='pick'){if(/^dish-[012]$/.test(key))carry(Number(key.slice(-1)));return}
    if(carrying)serve()
    else collect()
  }
  useLayoutEffect(()=>{
    ss.reset()
    collect()
    return ()=>{move.cancel();k.task=undefined;k.arrange?.(w)}
  },[])
  useLayoutEffect(()=>{
    // Rehearse the hours of this shift without changing the save until close.
    k.arrange?.({...w,now:time})
  },[time])
  useLayoutEffect(()=>{
    k.task={spots:hot,use:activate,lock:quit||stage==='close'||stage==='pick',time,speaker:stage==='close'&&guests?3:undefined,
      walk:()=>{
        if(!carrying||walking||quit)return
        const d=Math.hypot(move.pose.x-target.at[0],move.pose.z-target.at[2])
        if(stage==='drop'&&d>1.372)set('carry')
        // At the pass you are within arm’s reach of the back of table two.
        // Let the player turn from the cook before showing the place prompt.
        if(stage==='carry'&&d<1.228&&move.pose.z>ss.counter.eye![2]+.23)set('drop')
      }
    }
    function press(e:KeyboardEvent){
      if(e.altKey||e.metaKey||e.ctrlKey)return
      if(!['Escape','KeyL','Space','Digit1','Digit2','Digit3','KeyE'].includes(e.code))return
      e.preventDefault()
      e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape'){leave();return}
      if(quit||stage==='close')return
      if(e.code.startsWith('Digit')&&stage==='pick')carry(Number(e.code.at(-1))-1)
      if(e.code==='Space'||e.code==='KeyE'){
        activate(move.focused())
      }
    }
    window.addEventListener('keydown',press,true)
    return ()=>window.removeEventListener('keydown',press,true)
  })
  const status=walking?'Stop walking':stage==='drop'?'Set the dish down':carrying?'Walk to table '+table:stage==='pass'?'Walk to the kitchen':'Pick up the order'
  return <div class="waiting-tables" data-phase={stage} data-course={round}>
    {!quit&&stage!=='close'&&<>
      <section class="ticket">
        <div><ChefHat size={16}/> Mina’s · {clock(time)}<span>{round+1} / 3</span></div>
        <b>{dishes[dish]}</b><strong>Table {String(table).padStart(2,'0')}</strong>
        <small>{message||(!carrying?'Pick up the order':stage==='drop'?'Set the dish down':'Take it to the table')}</small>
      </section>
      <button class="close-shift" aria-label="Pause service" onClick={leave}><X size={18}/></button>
      {hot.map((s,i)=><button type="button" data-spot={s.key} key={s.key} class="room-pin order-pin" aria-label={s.title} onClick={()=>activate(s.key)}>
        <i/>{stage!=='pick'?<span><b>{s.title}</b></span>:<strong>{i+1}</strong>}
      </button>)}
      <div class="serve-controls">
        {stage==='pick'?dishes.map((name,i)=><button key={name} aria-label={name} onClick={()=>carry(i)}><kbd>{i+1}</kbd>{name}</button>):<button class="serve-guide" aria-label={status} onClick={()=>activate('')}>
          {stage==='drop'?<Hand size={17}/>:<Footprints size={17}/>}{status}<kbd>Space</kbd></button>}
      </div>
    </>}
    {(quit||stage==='close')&&<div class={'room-back'+(guests&&!quit?' dinner-party':'')}>
      <section class="room-tray">
        <div class="row"><h3>{quit?'Pause dinner service':guests?'A moment at table two':'Three empty trays'}</h3></div>
        <p>{quit?'Finishing now pays the same shift. Leave without finishing to cancel the shift and its pay.':
          guests?w.lead===2?'Grace turns the receipt over. “Wait. You wrote the program we booked this with?” June is signaling you from the tile table.':'Grace wants the other half of the dining room. Your mother is setting out the tiles and Imani has her demo in her apron.':
          'The last dish lands on the table. You have a moment for tea before closing.'}</p>
        <p class="shift-end">{job.label} · {clock(end)} · +{dollars(job.cost??0)}</p>
        {quit?<><button class="indoor-action" onClick={leave}>Return to the shift<ChevronRight size={16}/></button>
          <button class="indoor-action" onClick={()=>{ss.reset();finish(job)}}>Quick finish<Check size={16}/></button>
          <button class="indoor-action" onClick={()=>{ss.reset();finish()}}>Cancel the shift<X size={16}/></button></>:
          guests?<><button class="indoor-action" onClick={()=>finish(serviceAct(w,'pitch'))}>{w.lead===2?'Show Grace the receipt':'Invite Imani to sit with Grace'}<ChevronRight size={16}/></button>
          <button class="indoor-action" onClick={()=>finish(serviceAct(w,'regulars'))}>{w.lead===2?'Leave a card and serve the regulars':'Keep half the room for the regulars'}<ChevronRight size={16}/></button></>:
          <button class="indoor-action" onClick={()=>finish(serviceAct(w,'serve'))}>Finish the shift<Check size={16}/></button>}
      </section>
    </div>}
  </div>
}
