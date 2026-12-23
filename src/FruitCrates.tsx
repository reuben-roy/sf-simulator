import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Lightbulb,Check,RotateCcw,X,ArrowRight} from 'lucide-preact'
import {crop,ounces,packPan,exchangePeach,nearestBag,bakeryContact,hasFruit} from './peaches'
import {fruitAct,type Act,type World,day} from './world'
import {person} from './people'
import type {WalkIn} from './room-move'
import type {ShopScale} from './scale'
import './fruit.css'

type Props={world:World;room:WalkIn;scale:ShopScale;play?:Act;finish:(a?:Act)=>void;sound:(n:number)=>void}
export function FruitCrates({world:w,room,scale,play,finish,sound}:Props){
  const buttons=useRef<HTMLDivElement>(null)
  const [pan,select]=useState<number[]>([])
  const [weighed,see]=useState(0)
  const [tip,hint]=useState<number|undefined>()
  const {weights,goal}=crop(day(w.now))
  const target=person(bakeryContact(w.lead)).name
  const filled=hasFruit(w,day(w.now))
  const reading=ounces(weights,pan)
  const won=reading===goal&&pan.length===3
  const change=(next:number[])=>{scale.pick(next);select(next);hint(undefined)}
  function pick(i:number){
    see(old=>old|1<<i)
    sound(i)
    change(exchangePeach(pan,i))
  }
  function suggest(){hint(nearestBag(weights,goal,pan))}
  useLayoutEffect(()=>{
    scale.mount(buttons.current!,room.camera)
    return ()=>scale.stop()
  },[])
  useLayoutEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      const n=Number(e.key)-1
      if(!['Escape','KeyH','KeyR'].includes(e.code)&&!(n>=0&&n<6))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape')finish()
      else if(e.code==='KeyH')suggest()
      else if(e.code==='KeyR')change([])
      else pick(n)
    }
    document.addEventListener('keydown',handle,true)
    return ()=>document.removeEventListener('keydown',handle,true)
  })
  const detail=won?'Right on the line':tip!==undefined?(pan.includes(tip)?'Put back peach ':'Weigh peach ')+(tip+1):
    !pan.length?'Tap a peach to weigh it':pan.length===3?'Tap one to put it back':pan.length+' of 3 on the scale'
  return <section class="fruit-puzzle" aria-label="Pick three peaches" data-weight={reading}>
    <div class="fruit-targets" ref={buttons}>
      {weights.map((oz,i)=><button key={i} class={tip===i?'clue':''} aria-label={'Peach '+(i+1)} aria-pressed={pan.includes(i)} onClick={()=>pick(i)}>
        <b>{i+1}</b>{!!(weighed&(1<<i))&&<small>{oz} oz</small>}
      </button>)}
    </div>
    <header class="produce-order">
      <div class="produce-target"><b>Three peaches · {goal} oz</b><small>{play?'Pilar’s market · 35m':'Practice · No time passes'}</small></div>
      <button title="Hint (H)" aria-label="Peach hint" disabled={won} onClick={suggest}><Lightbulb size={18}/></button>
      <button title="Reset (R)" disabled={!pan.length} aria-label="Empty the scale" onClick={()=>change([])}><RotateCcw size={18}/></button>
      <button title="Leave (Esc)" aria-label="Leave the counter" onClick={()=>finish()}><X size={19}/></button>
    </header>
    <footer class="produce-controls">
      <div class="scale-reader" aria-live="polite">
        <strong>{won&&<Check size={19}/>}{reading} oz</strong>
        <span>{detail}</span>
      </div>
      {play&&won?<div class="bag-buttons">
        <button onClick={()=>finish(fruitAct(w,packPan(pan),false))}>Take home</button>
        {!filled&&<button class="send" onClick={()=>finish(fruitAct(w,packPan(pan),true))}>Save for {target}<ArrowRight size={16}/></button>}
      </div>:play?<button class="quick" onClick={()=>finish(play)}>Quick sort</button>:won&&<button onClick={()=>finish()}>Done</button>}
    </footer>
  </section>
}
