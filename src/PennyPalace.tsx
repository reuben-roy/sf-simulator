import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,ArrowDown,ArrowUp,X,Volume2,VolumeX,ArrowDownToLine,ScanEye,ChevronsRight,Backpack,MessageCircle} from 'lucide-preact'
import {aim,release,rig,tickRig,pull,toys} from './claw'
import {prizeView} from './prize-view'
import type {createStreetSound} from './sound'
import './arcade.css'

type Props={
  partner?:string
  play:'day'|'rina'|'practice'
  sound:ReturnType<typeof createStreetSound>|null
  toggleSound:()=>void
  finish:(positions:string,share:boolean)=>void
}
const keys=['ArrowLeft','KeyA','ArrowRight','KeyD','ArrowUp','KeyW','ArrowDown','KeyS']
function directions(held:Set<string>){
  const on=(a:number)=>Number(held.has(keys[a])||held.has(keys[a+1]))
  return {dx:on(2)-on(0),dz:on(6)-on(4)}
}

export function PennyPalace(props:Props){
  const {play,partner,sound,toggleSound}=props
  const free=play==='practice'
  const current=useRef(props)
  current.current=props
  const [k]=useState(rig)
  const [touch]=useState(()=>new Map<string,string>())
  const [canvasError,fail]=useState(false)
  const box=useRef<HTMLDialogElement>(null)
  const board=useRef<HTMLCanvasElement>(null)
  const view=useRef<ReturnType<typeof prizeView>>()
  const [held,pause]=useState(false)
  const stopped=useRef(false)
  const [,redraw]=useState(0)
  const refresh=()=>redraw(v=>v+1)
  const pointer=useRef<{id:number;x:number;y:number;stick?:boolean}>()
  const clear=()=>{touch.clear();k.dx=k.dz=0;pointer.current=undefined}
  const freeze=()=>{
    clear()
    stopped.current=!stopped.current
    pause(stopped.current)
  }
  const canSteer=()=>!stopped.current&&k.winner<0&&k.drop<0
  function drop(){
    if(!canSteer()||!release(k))return
    clear()
    current.current.sound?.arcade('press')
    refresh()
  }
  function setTrick(){
    if(!canSteer())return
    k.assist=!k.assist
    aim(k,k.targetX+(k.assist?1:-1)*pull(k.targetZ),k.targetZ)
    current.current.sound?.arcade('switch')
    refresh()
  }
  function cycle(){
    if(!canSteer())return
    const tx=k.targetX-(k.assist?pull(k.targetZ):0)
    const prev=toys.findIndex(t=>Math.hypot(tx-t.x,k.targetZ-t.z)<.067)
    const toy=toys[prev<0?9:(prev+1)%toys.length]
    aim(k,toy.x+(k.assist?pull(toy.z):0),toy.z)
    current.current.sound?.arcade('step')
    refresh()
  }
  function overhead(){
    if(k.winner>=0)return
    k.angle=1-k.angle
    refresh()
  }
  function input(id:string,code?:string){
    if(code&&canSteer()){
      touch.set(id,code)
      const {dx,dz}=directions(new Set([code]))
      aim(k,k.targetX+dx*.018,k.targetZ+dz*.018)
      current.current.sound?.arcade('step')
    }else touch.delete(id)
    Object.assign(k,directions(new Set(touch.values())))
    refresh()
  }
  function finish(share=false){
    if(k.drop>=0&&!canvasError)return
    current.current.finish(free?'':k.code,share)
  }
  useLayoutEffect(()=>{
    const modal=box.current!
    modal.showModal()
    board.current!.focus()
    return ()=>modal.close()
  },[])
  useEffect(()=>{
    const canvas=board.current!
    let previous=0,frame=0,drawn=0,failed=false
    const error=()=>{failed=true;clear();fail(true)}
    const run=(now:number)=>{
      if(failed)return
      const dt=previous?Math.min(.081,(now-previous)*.001):0
      previous=now
      const fx=current.current.sound
      if(!stopped.current&&!document.hidden){
        const t=k.drop
        tickRig(k,dt)
        if(t>=0){
          const crossed=(x:number)=>t<x&&k.drop>=x
          if(crossed(.236))fx?.arcade('lower')
          if(crossed(1.236)||crossed(3.64))fx?.arcade('pinch')
          if(crossed(1.642)||crossed(2.59)&&k.last?.index!==-1)fx?.arcade('lift')
          if(crossed(4.3))fx?.arcade('land')
          if(k.drop===-1)fx?.arcade(k.winner<0?'miss':'win')
        }
        fx?.update({mode:'room',speed:0,cabin:false,wet:false,night:false})
        try{view.current?.render(k)}catch{error();return}
        if(now-drawn>86||t>=0&&k.drop<0){refresh();drawn=now}
      }
      frame=requestAnimationFrame(run)
    }
    try{
      view.current=prizeView(canvas)
      canvas.addEventListener('webglcontextlost',error)
      frame=requestAnimationFrame(run)
    }catch{error()}
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      const code=e.code
      const activate=code==='Enter'||code==='Space'
      const button=e.target instanceof HTMLButtonElement?e.target:undefined
      if(failed)return
      const control=activate&&button?.matches(':focus-visible')?button.dataset.move:undefined
      if(activate&&button?.matches(':focus-visible')&&!control)return
      if(!keys.includes(code)&&!activate&&!['Escape','KeyN','KeyC','KeyH','KeyE'].includes(code))return
      e.stopImmediatePropagation()
      e.preventDefault()
      const down=e.type==='keydown'
      if(e.repeat)return
      if(code==='Escape'){if(down)freeze();return}
      if(stopped.current)return
      if(control||keys.includes(code)){
        input(code,down?control||code:undefined)
      }else if(down){
        if(code==='KeyN')cycle()
        else if(code==='KeyC')overhead()
        else if(code==='KeyH')setTrick()
        else if(code==='KeyE'&&k.winner>=0)finish()
        else if(activate)drop()
      }
    }
    window.addEventListener('blur',clear)
    window.addEventListener('keydown',key,true)
    window.addEventListener('keyup',key,true)
    return ()=>{
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown',key,true)
      window.removeEventListener('keyup',key,true)
      window.removeEventListener('blur',clear)
      canvas.removeEventListener('webglcontextlost',error)
      view.current?.dispose()
      view.current=undefined
    }
  },[k])
  const steer=(e:PointerEvent)=>{
    if(!canSteer()||!e.isPrimary)return
    const down=e.type==='pointerdown'
    if(down){
      if(e.button!==0)return
      board.current!.setPointerCapture(e.pointerId)
      board.current!.focus()
      pointer.current={id:e.pointerId,x:e.clientX,y:e.clientY}
      sound?.arcade('step')
    }else{
      const start=pointer.current
      if(!start||start.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)<6){if(start?.stick)k.dx=k.dz=0;return}
    }
    const start=pointer.current!
    if(start.stick){
      k.dx=Math.max(-1,Math.min(1,(e.clientX-start.x)/28))
      k.dz=Math.max(-1,Math.min(1,(e.clientY-start.y)/28))
    }else{
      const action=view.current?.point(k,e.clientX,e.clientY,down)
      if(action==='drop')drop()
      if(action==='stick')start.stick=true
    }
    refresh()
  }
  function pad(key:string,name:string){
    const up=(e:PointerEvent)=>input('p'+e.pointerId)
    return {'aria-label':name,'aria-pressed':Array.from(touch.values()).includes(key),'data-move':key,onPointerDown:(e:PointerEvent)=>{
      e.preventDefault()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      input('p'+e.pointerId,key)
    },onClick:(e:MouseEvent)=>{
      if(e.detail===0){input('button',key);input('button')}
    },onPointerUp:up,onPointerCancel:up,onLostPointerCapture:up}
  }
  const complete=k.winner>=0,grabbing=k.drop>=0
  const tx=k.targetX-(k.assist?pull(k.targetZ):0)
  const gaps=toys.map(t=>Math.hypot(t.x-tx,t.z-k.targetZ))
  const gap=Math.min(...gaps)
  const near=toys[gaps.indexOf(gap)],won=toys[k.winner]
  const cost=free?'Practice · no prizes':play==='rina'?'Pooled quarters · 55m':'$1 · 20 minutes'
  const moved=k.last&&Math.hypot(k.targetX-k.last.x,k.targetZ-k.last.z)>.012
  const cue=k.last&&!moved?'Try a little '+k.last.correction+'.':k.assist?'Aim for the button eyes.':k.tries?'The claw pulls left.':'Tap a toy or drag to aim.'
  return <dialog ref={box} class="palace" aria-label="Penny Palace" data-stage={complete?'won':grabbing?'grab':'aim'}
      onCancel={e=>{e.preventDefault();if(canvasError)finish();else freeze()}}>
    <canvas tabIndex={-1} ref={board} aria-label="Penny Palace claw machine" onPointerDown={steer} onPointerMove={steer}
      onLostPointerCapture={()=>{if(pointer.current?.stick)k.dx=k.dz=0;pointer.current=undefined}}/>
    {!canvasError&&<>
      <div class="palace-pass"><b>{play==='rina'?'Rina & Cal':'Fourth Street Yard'}</b><small>{cost}</small></div>
      <div class="palace-top" inert={held}>
        {!complete&&<button aria-label="Change camera" aria-pressed={!!k.angle} onClick={overhead} title="Change camera · C"><ScanEye size={20}/><kbd>C</kbd></button>}
        <button aria-label={sound?'Mute arcade':'Enable sound'} onClick={toggleSound}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
        <button aria-label="Pause game" onClick={freeze}><X size={20}/></button>
      </div>
      <div class="palace-panel" inert={held||grabbing}>
        {complete?
          <div class="palace-claim">
            <div role="status"><strong>{won.name}</strong><small>{won.tag} · {k.tries===1?'First try!':k.tries+' tries'}</small></div>
            <div>
              {free?<button onClick={()=>{clear();Object.assign(k,rig());refresh()}}>Try again</button>:
                partner&&<button onClick={()=>finish(true)}><MessageCircle size={17}/>Share with {partner}</button>}
              <button class="palace-main" onClick={()=>finish()}><Backpack size={17}/>{free?'Leave':'Take '+won.name}</button>
            </div>
          </div>:
          !grabbing&&<>
            <div class="palace-pad">
              <button {...pad('ArrowLeft','Move left')}><ArrowLeft size={19}/></button>
              <button {...pad('ArrowUp','Move back')}><ArrowUp size={19}/></button>
              <button {...pad('ArrowDown','Move forward')}><ArrowDown size={19}/></button>
              <button {...pad('ArrowRight','Move right')}><ArrowRight size={19}/></button>
            </div>
            <div class="palace-current">
              <button aria-label="Next toy" onClick={cycle} title="Aim at next toy · N"><ChevronsRight size={17}/><kbd>N</kbd></button>
              <div role="status"><b>{gap>.123?'Between toys':near.name}</b><small>{cue}</small></div>
              <button class="palace-help" aria-pressed={k.assist} onClick={setTrick} title="Allow for the crooked claw · H">{k.assist?'Trick on':'Cal’s trick'}<kbd>H</kbd></button>
            </div>
            <button onClick={drop} class="palace-main" aria-label="Drop claw"><ArrowDownToLine size={19}/>Drop<span> claw</span><kbd>Space</kbd></button>
          </>
        }
      </div>
    </>}
    {held&&!canvasError&&<div class="palace-dim"><section>
      <h3>Penny Palace</h3>
      <p>“See that left finger? It sticks. Aim one button to the right.”</p>
      <small>Cal · three-time winner</small>
      <p>Tap a face, drag, or use the arrows. Press C for a better angle, N to pick a toy and Space to drop. Cal’s trick lines up the claw for you.</p>
      <p>{cost} · {free?'Practice any time.':'Keep trying for one prize. Pay once for the whole round.'}</p>
      <button class="palace-main" onClick={freeze}>{complete?'Collect prize':'Back to the machine'}</button>
      {!grabbing&&<button onClick={()=>finish()}>{free?'Leave practice':complete?'Take '+won.name:k.tries?'Leave without a prize':'Leave without playing'}</button>}
    </section></div>}
    {canvasError&&<div class="palace-dim"><section>
      <h3>Machine out of order</h3><p>The cabinet lost its 3D display. {k.tries?'Your last try still counts.':'Your quarters are safe.'}</p>
      <button class="palace-main" onClick={()=>finish()}>Return to the street</button>
    </section></div>}
  </dialog>
}
