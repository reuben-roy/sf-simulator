import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,Camera,Check,Download,Images,Minus,Plus,Send,X} from 'lucide-preact'
import type {Act,World} from './world'
import {clock,disabled} from './world'
import type {walkIn,WalkIn} from './room-move'
import {clamp} from './room-kit'
import {captions,filmStocks,fullPage,pageName,recipients,sendPrint} from './album'
import {develop,expose,filmGate,framed,photograph,type Finder,type Negative} from './lens-frame'
import {person} from './people'
import './shutter.css'

type CameraProps={
  w:World
  title:string
  room:WalkIn
  move:ReturnType<typeof walkIn>
  snap:()=>void
  finish:(a?:Act)=>void
}
type Roll=Negative&{thumb:string;index:number}
const scales=[1,1.25,1.5,2,2.5,3,4]
const scaleCaption=(val:number)=>Number(val.toFixed(2))+'×'

function ContactSheet({w,roll,first,back,end}:{w:World;roll:Roll[];first:number;back:()=>void;end:(a:Act)=>void}){
  const [index,pick]=useState(first)
  const [stock,change]=useState(0)
  const [to,choose]=useState(0)
  const [warning,warn]=useState('')
  const selected=roll[index]
  const paper=useRef<HTMLCanvasElement>(null)
  const subject=selected.subject
  const full=!!subject&&fullPage(w,subject)
  const act=subject&&!full?sendPrint(w,subject,stock,to):undefined
  const reason=act?disabled(w,act):undefined
  const title=subject?captions[subject]:selected.title
  useLayoutEffect(()=>{
    const picture=develop(selected,stock)
    const out=paper.current!
    out.width=picture.width;out.height=picture.height
    out.getContext('2d')!.drawImage(picture,0,0)
    warn('')
  },[selected,stock])
  function print(){
    if(!act||reason)return
    try{end({...act,picture:photograph(paper.current!)})}
    catch{warn('The print couldn’t be saved. You can still download the original.')}
  }
  function download(){
    const a=document.createElement('a')
    a.href=paper.current!.toDataURL('image/jpeg',.955)
    a.download='Meanwhile SF - '+title+' - '+selected.index+'.jpg'
    a.click()
  }
  return <section class="proof-table" aria-label="Review photographs">
    <div class="proof-board">
      <header><button onClick={back} aria-label="Back to viewfinder"><ArrowLeft size={19}/> Camera</button><span>Frame {String(selected.index).padStart(2,'0')}</span></header>
      <div class="proof-paper"><canvas ref={paper} aria-label={title}/></div>
      <div class="proof-row">{roll.map((frame,i)=><button key={frame.index} type="button" aria-label={'Review frame '+frame.index} aria-pressed={index===i}
        onClick={()=>pick(i)}><img src={frame.thumb} alt=""/></button>)}</div>
    </div>
    <section class="proof-settings">
      <div class="proof-place"><small>{person(w.lead).name} · {clock(w.now)}</small>
        <h3>{title}</h3></div>
      <div class="stock-pick" role="group" aria-label="Print finish">{filmStocks.map((name,i)=>
        <button type="button" aria-pressed={i===stock} key={name} onClick={()=>change(i)}>{name}</button>)}</div>
      {subject&&<div class="proof-album">
        <strong>{pageName(w,subject)}</strong>
        {full?<p>This page is full. You can still download any frame.</p>:<>
          <label><select value={to} onChange={e=>choose(Number(e.currentTarget.value))} aria-label="Send a copy">
            <option value={0}>Keep it for myself</option>
            {recipients(w).map(id=><option value={id} key={id}>Send a copy to {person(id).name}</option>)}
          </select></label>
          <button class="send-print" disabled={!!reason} onClick={print}>{to?<Send size={17}/>:<Check size={18}/>}{to?'Send & keep print':'Keep in bag'} · 2m</button>
        </>}
      </div>}
      <button class="download-original" onClick={download}><Download size={17}/>Download photo</button>
      {(warning||reason)&&<p role="status">{warning||reason}</p>}
    </section>
  </section>
}

export function Shutter({w,title,room,move,snap,finish}:CameraProps){
  const [roll,store]=useState<Roll[]>([])
  const [review,view]=useState(-1)
  const [level,scale]=useState(1)
  const [warning,warn]=useState('')
  const [gate,measure]=useState(()=>filmGate(room.renderer.domElement.clientWidth,room.renderer.domElement.clientHeight))
  const [label,setLabel]=useState('')
  const pivot=useRef<HTMLDivElement>(null)
  const frame=useRef(0)
  const device=useRef<Finder>({zoom:1,focus:0,review:false}).current
  const positions=useRef(new Map<number,{x:number;y:number}>()).current
  const mouse=(e:PointerEvent)=>{
    const el=e.currentTarget as HTMLElement
    if(e.type==='pointerdown'){
      positions.set(e.pointerId,{x:e.clientX,y:e.clientY})
      el.setPointerCapture(e.pointerId)
      return
    }
    const p=positions.get(e.pointerId)
    if(e.type!=='pointermove'){positions.delete(e.pointerId);return}
    if(!p)return
    const other=Array.from(positions.values()).find(u=>u!==p)
    if(other){
      const initial=Math.hypot(other.x-p.x,other.y-p.y)
      if(initial>5)setScale(device.zoom*Math.hypot(other.x-e.clientX,other.y-e.clientY)/initial)
    }else{
      const speed=Math.max(1.42/gate.height,.0038)/device.zoom
      move.pose.yaw-=(e.clientX-p.x)*speed
      move.pose.tilt=clamp(move.pose.tilt-(e.clientY-p.y)*speed,-1.28,1.2)
    }
    p.x=e.clientX;p.y=e.clientY
  }
  function setScale(n:number){
    device.zoom=clamp(n,1,4)
    scale(device.zoom)
  }
  function increment(d:number){
    const levels=d>0?scales:scales.slice().reverse()
    setScale(levels.find(n=>(n-device.zoom)*d>.01)??levels.at(-1)!)
  }
  function open(n:number){
    positions.clear()
    device.review=n>=0
    view(n)
    if(n<0)pivot.current?.focus({preventScroll:true})
  }
  function capture(){
    if(device.release||device.review)return
    warn('')
    device.release=()=>{
      snap()
      try{
        const photo=expose(w,room,title)
        const negative=document.createElement('canvas')
        const ratio=photo.pixels.width/photo.pixels.height
        negative.width=144;negative.height=Math.round(144/ratio)
        negative.getContext('2d')!.drawImage(photo.pixels,0,0,negative.width,negative.height)
        const shot={...photo,index:++frame.current,thumb:negative.toDataURL('image/jpeg',.812)}
        store([...roll.slice(-5),shot])
        open(Math.min(roll.length,5))
      }catch{warn('The shutter stuck. Try again.')}
    }
  }
  const control=useRef<(e:KeyboardEvent)=>void>()
  control.current=e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return
    if(e.code==='Escape'||e.code==='KeyV'){
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(device.review)open(-1)
      else finish()
      return
    }
    if(device.review)return
    if(!['Space','Equal','Minus','KeyC','KeyQ','Digit0','NumpadAdd','NumpadSubtract'].includes(e.code))return
    if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
    e.preventDefault();e.stopImmediatePropagation()
    if(e.code==='Digit0')setScale(1)
    else if(e.code==='Equal'||e.code==='NumpadAdd')increment(1)
    else if(e.code==='Minus'||e.code==='NumpadSubtract')increment(-1)
    else if(e.code==='KeyQ'){if(roll.length)open(roll.length-1)}
    else if(!e.repeat)capture()
  }
  useLayoutEffect(()=>{
    const el=pivot.current!
    el.focus({preventScroll:true})
    move.cancel()
    room.k.finder=device
    const observer=new ResizeObserver(()=>measure(filmGate(el.clientWidth,el.clientHeight)))
    observer.observe(el)
    const timer=window.setInterval(()=>{
      if(device.review)return
      const target=framed(w,room)
      device.focus=target.focus
      setLabel(target.subject?captions[target.subject]:title)
    },99)
    const keys=(e:KeyboardEvent)=>control.current?.(e)
    const wheel=(e:WheelEvent)=>{
      if(device.review)return
      e.preventDefault()
      setScale(device.zoom*Math.exp(-clamp(e.deltaY,-140,140)/448))
    }
    el.addEventListener('wheel',wheel,{passive:false})
    document.addEventListener('keydown',keys,true)
    return ()=>{
      clearInterval(timer)
      observer.disconnect()
      el.removeEventListener('wheel',wheel)
      document.removeEventListener('keydown',keys,true)
      device.release=undefined
      room.k.finder=undefined
      move.stick[0]=move.stick[1]=0
    }
  },[])
  return <div class="photography" tabIndex={-1} ref={pivot}>
    {review>=0?<ContactSheet w={w} roll={roll} first={review} end={finish} back={()=>open(-1)}/>:<>
      <div class="shutter-pan" onPointerDown={mouse} onPointerMove={mouse} onPointerUp={mouse} onLostPointerCapture={mouse} onPointerCancel={mouse}/>
      <div class="film-gate" style={{left:gate.x,top:gate.y,width:gate.width,height:gate.height}}>
        <div class="film-grid"/><div class="eye-stop"/>
      </div>
      <header><span><Camera size={16}/> {label||title}</span><button onClick={()=>finish()} aria-label="Put camera away"><X size={19}/></button></header>
      <div class="shoot-tools">
        <div class="zoom-level"><button onClick={()=>increment(-1)} aria-label="Zoom out"><Minus size={16}/></button>
          <button onClick={()=>setScale(1)} aria-label="Reset zoom">{scaleCaption(level)}</button>
          <button onClick={()=>increment(1)} aria-label="Zoom in"><Plus size={16}/></button></div>
        <button class="release" onClick={capture} aria-label="Take photograph" title="Take photograph · Space"><i/></button>
        {roll.length?<button class="see-roll" aria-label="Review shots" onClick={()=>open(roll.length-1)}>
          <img src={roll.at(-1)!.thumb} alt=""/><span>{roll.length}</span></button>:<span class="empty-roll"><Images size={20}/></span>}
      </div>
      <span class="finder-tip">{warning||<><span>WASD · Drag to aim · Space to shoot</span><b>Drag to aim · Pinch to zoom</b></>}</span>
    </>}
  </div>
}
