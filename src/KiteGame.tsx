import {useEffect,useState,useRef} from 'preact/hooks'
import {ArrowLeft,ArrowRight,ArrowUp,ArrowDown,X,Check,RotateCcw,Wind} from 'lucide-preact'
import {launch,type Flight} from './flight'
import './kite.css'

type Props={flight:Flight;free:boolean;end:(done:boolean)=>void}
export function KiteGame({flight:k,free,end}:Props){
  const [pause,setPause]=useState(false)
  const [,draw]=useState(0)
  const pressed=useRef(new Map<string,string>()).current
  const current=useRef(end)
  current.current=end
  function input(id:string,button?:string){
    if(button&&!k.hold){pressed.set(id,button);k.launched=true}
    else pressed.delete(id)
    const active=new Set(pressed.values())
    const on=(...keys:string[])=>Number(keys.some(q=>active.has(q)))
    k.spool=on('Space','KeyW','ArrowUp')-on('KeyS','ArrowDown')
    k.steer=on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')
  }
  const clear=()=>{pressed.clear();k.spool=k.steer=0;k.aim=null}
  const reset=()=>{clear();Object.assign(k,launch());setPause(false)}
  const hold=()=>{clear();setPause(k.hold=!k.hold)}
  useEffect(()=>{
    const clock=setInterval(()=>draw(v=>v+1),82)
    function key(e:KeyboardEvent){
      if(e.altKey||e.metaKey||e.ctrlKey)return
      const target=e.target instanceof HTMLButtonElement?e.target:null
      const activate=e.code==='Space'||e.code==='Enter'
      const focus=activate?target?.dataset.control:undefined
      if(activate&&target&&!focus&&target.matches(':focus-visible'))return
      if(!focus&&!['KeyA','KeyD','KeyW','KeyS','Space','KeyR','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.code))return
      e.stopImmediatePropagation()
      e.preventDefault()
      const down=e.type==='keydown'
      if(down&&e.repeat)return
      if(e.code==='Escape'&&down){hold();return}
      if(k.hold)return
      if(e.code==='KeyE'){if(down&&k.success)current.current(true);return}
      if(e.code==='KeyR'){if(down)reset();return}
      input(e.code,down?focus??e.code:undefined)
    }
    const blur=()=>clear()
    window.addEventListener('keydown',key,true)
    window.addEventListener('keyup',key,true)
    window.addEventListener('blur',blur)
    return ()=>{
      clearInterval(clock)
      window.removeEventListener('keydown',key,true)
      window.removeEventListener('keyup',key,true)
      window.removeEventListener('blur',blur)
    }
  },[k])
  function press(name:'spool'|'steer',amount:number){
    const control=name==='steer'?amount>0?'KeyD':'KeyA':amount>0?'KeyW':'KeyS'
    const lift=(e:PointerEvent)=>input('p'+e.pointerId)
    return {'data-control':control,'aria-pressed':k[name]===amount,onPointerDown:(e:PointerEvent)=>{
      e.preventDefault()
      ;(e.currentTarget as HTMLButtonElement).setPointerCapture(e.pointerId)
      input('p'+e.pointerId,control)
    },onPointerUp:lift,onLostPointerCapture:lift,onPointerCancel:lift}
  }
  const drag=(e:PointerEvent)=>{
    const el=e.currentTarget as HTMLElement
    if(e.type==='pointerdown')el.setPointerCapture(e.pointerId)
    if(!el.hasPointerCapture(e.pointerId))return
    const rect=el.getBoundingClientRect()
    k.aim=Math.max(-.97,Math.min(.97,2*(e.clientX-rect.left)/rect.width-1))
  }
  const freeAim=()=>{k.aim=null}
  return <section class="flying" aria-label="Fly a borrowed kite">
    <div class="airspace" onPointerDown={drag} onPointerMove={drag} onPointerUp={freeAim} onLostPointerCapture={freeAim} onPointerCancel={freeAim}/>
    <div class="kite-caption">
      <div><Wind size={16}/>Ocean Beach <span>{k.altitude.toFixed(1)} m up</span></div>
      <b>{k.success?'Steady in the wind':k.altitude>=12?'Hold it for two seconds':'Fly above 12 metres'}</b>
      <div class="airbar"><i style={{width:(100*(k.success?1:k.steady>0?.80+k.steady*.10:Math.min(.8,.8*k.altitude/12)))+'%'}}/></div>
      <small>{Math.round(k.line)} m of line · {k.rate>1?'Letting out':k.rate<-1?'Reeling in':k.wind>.789?'Gust':k.wind<.56?'Lull':'Steady breeze'}</small>
    </div>
    <div class="kite-top" inert={pause}>
      <button aria-label="Try again" onClick={reset}><RotateCcw size={18}/></button>
      <button aria-label="Pause kite" onClick={hold}><X size={19}/></button>
    </div>
    {k.success?<button disabled={pause} class="kite-finish" onClick={()=>end(true)}><Check size={17}/>Hand it back{!free&&' · 35m'} <kbd>E</kbd></button>:
      !k.launched&&<div class="kite-instructions"><span>Hold Space to let out the line. Steer with A and D.</span><span>Hold Let out. Drag to steer.</span></div>}
    <div class="kite-controls" inert={pause}>
      <div><button aria-label="Steer left" {...press('steer',-1)}><ArrowLeft size={21}/><kbd>A</kbd></button>
        <button aria-label="Steer right" {...press('steer',1)}><ArrowRight size={21}/><kbd>D</kbd></button></div>
      <div><button {...press('spool',-1)} aria-label="Reel in"><ArrowDown size={19}/>Reel in<kbd>S</kbd></button>
        <button {...press('spool',1)} aria-label="Let out" class="let-out"><ArrowUp size={18}/>Let out<kbd>Space</kbd></button></div>
    </div>
    {pause&&<div class="room-back"><section class="room-tray">
      <h3>The borrowed kite</h3>
      <p>Keep a little tension in the line. Steer to either side and let go to drift back into the wind.</p>
      <p>Highest point · {k.best.toFixed(1)} m</p>
      <button class="indoor-action" onClick={hold}>Keep flying<ArrowUp size={18}/></button>
      {!free&&<button class="indoor-action" onClick={()=>end(true)}>Hand it back · 35m<Check size={17}/></button>}
      <button class="indoor-action" onClick={()=>end(false)}>{free?'Back to the beach':'Leave without spending time'}<X size={17}/></button>
    </section></div>}
  </section>
}
