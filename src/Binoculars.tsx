import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Aperture,Camera,Check,ChevronLeft,ChevronRight,Hand,Minus,Plus,ScanEye,X,Download,Move} from 'lucide-preact'
import {adjust,follow,greet,pan,targets,type Scope} from './optics'
import './binoculars.css'

type Props={view:Scope;free:boolean;close:(finish:boolean)=>void}
type Photo={url:string;label:string}

export function Binoculars({view:s,free,close}:Props){
  const [,tick]=useState(0)
  const [photo,show]=useState<Photo>()
  const [tip,warn]=useState('')
  const [album,setAlbum]=useState(false)
  const fresh=useRef(close)
  fresh.current=close
  const aiming=useRef<HTMLElement>(null)
  const drag=useRef({id:-1,x:0,y:0,moved:0}).current
  const cache=useRef<Photo[]>([]).current
  const dead=useRef(false)
  const transition=useRef(0)
  const next=(step=1)=>{
    const a=s.lock>=0?s.lock:s.center>=0?s.center:step>0?-1:0
    follow(s,(a+targets.length+step)%targets.length)
  }
  const capture=()=>{
    if(s.shot)return
    const label=targets[s.center]??'Aquatic Park'
    s.shot=canvas=>{
      try{
        canvas.toBlob(blob=>{
          if(dead.current)return
          if(!blob){warn('This browser could not take the photo.');return}
          const frame={url:URL.createObjectURL(blob),label}
          cache.push(frame)
          if(cache.length>6)URL.revokeObjectURL(cache.shift()!.url)
          show(frame)
          warn('')
        },'image/jpeg',.946)
      }catch{warn('This browser could not take the photo.')}
    }
    transition.current=performance.now()
  }
  useLayoutEffect(()=>{
    const pressed=new Set<string>()
    const timer=setInterval(()=>tick(n=>n+1),74)
    const wheel=(e:WheelEvent)=>{
      if(s.pause)return
      e.preventDefault()
      adjust(s,Math.exp(Math.max(-.52,Math.min(.52,-e.deltaY/255))))
    }
    const keys=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      const k=e.code,down=e.type==='keydown'
      if(!/^(Arrow(Up|Down|Left|Right)|Key[WASDCEZ]|Space|Escape|Enter|Equal|Minus|Digit[1-5]|Bracket(Left|Right))$/.test(k))return
      if((k==='Space'||k==='Enter')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
      e.stopImmediatePropagation()
      e.preventDefault()
      if(k==='Escape'&&down&&!e.repeat){
        if(s.pause){s.pause=false;setAlbum(false)}
        else fresh.current(false)
        return
      }
      if(s.pause){pressed.clear();return}
      if(down){
        pressed.add(k)
        if(k==='Minus')adjust(s,.832)
        if(k==='Equal'||k==='KeyZ')adjust(s,1.21)
        if(!e.repeat){
          if(k==='BracketLeft')next(-1)
          if(k==='BracketRight')next()
          if(k.startsWith('Digit'))follow(s,Number(k.slice(-1))-1)
          if(k==='KeyE'||k==='Space'){
            if(s.center===0&&s.ready>.45)greet(s)
            else if(s.lock<0&&s.center>=0)follow(s,s.center)
            else next()
          }
          if(k==='KeyC')capture()
          if(k==='Enter')fresh.current(true)
        }
      }else pressed.delete(k)
      const on=(a:string,b:string)=>Number(pressed.has(a)||pressed.has(b))
      s.dx=on('ArrowRight','KeyD')-on('ArrowLeft','KeyA')
      s.dy=on('ArrowUp','KeyW')-on('ArrowDown','KeyS')
    }
    const clear=()=>{pressed.clear();s.dx=s.dy=0;drag.id=-1}
    const field=aiming.current!
    field.addEventListener('wheel',wheel,{passive:false})
    window.addEventListener('keydown',keys,true)
    window.addEventListener('keyup',keys,true)
    window.addEventListener('blur',clear)
    return ()=>{
      dead.current=true
      clearInterval(timer)
      for(const frame of cache)URL.revokeObjectURL(frame.url)
      field.removeEventListener('wheel',wheel)
      window.removeEventListener('keydown',keys,true)
      window.removeEventListener('keyup',keys,true)
      window.removeEventListener('blur',clear)
    }
  },[s])
  const down=(e:PointerEvent)=>{
    if(drag.id>=0)return
    const el=e.currentTarget as HTMLElement
    el.setPointerCapture(e.pointerId)
    Object.assign(drag,{id:e.pointerId,x:e.clientX,y:e.clientY,moved:0})
  }
  const move=(e:PointerEvent)=>{
    if(drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    drag.x=e.clientX;drag.y=e.clientY
    drag.moved+=Math.abs(dx)+Math.abs(dy)
    const scale=Math.min(innerHeight,innerWidth)
    if(drag.moved>2)pan(s,-dx/scale*.987,-dy/scale*.987)
  }
  const up=(e:PointerEvent)=>{
    if(drag.id!==e.pointerId)return
    if(e.type==='pointerup'&&drag.moved<6){
      if(s.center>=0&&s.lock!==s.center)follow(s,s.center)
      else if(!greet(s))adjust(s,s.desired>17?.378:1.916)
    }
    drag.id=-1
  }
  const current=s.lock>=0?s.lock:s.center
  const locked=s.ready===1&&s.center>=0
  const open=()=>{if(s.shot)return;s.pause=true;s.dx=s.dy=0;setAlbum(true)}
  const back=()=>{s.pause=false;setAlbum(false)}
  return <section class="scope" aria-label="Watch Aquatic Park">
    <main ref={aiming} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up} aria-label="Pan across the cove">
      <div class="fieldglass"/>
      <div class={'rangefinder'+(locked?' found':'')}><i/><i/></div>
    </main>
    <div class="sight-controls" inert={album}>
      <div class="sight-top">
        <button onClick={()=>close(false)} aria-label="Leave without spending time" title="Leave without spending time · Esc"><X size={19}/></button>
        <div class="look-title"><strong>Aquatic Park</strong><small>{tip||'San Francisco Bay'}</small></div>
        <button class="return" onClick={()=>close(true)}><Check size={16}/>{free?'Done':'Hand back · 35m'}</button>
      </div>
      <div class="sight-zoom">
        <button onClick={()=>adjust(s,1.686)} aria-label="Zoom in"><Plus size={18}/></button>
        <span>{s.zoom.toFixed(1)}×</span>
        <button onClick={()=>adjust(s,.616)} aria-label="Zoom out"><Minus size={18}/></button>
      </div>
      <div class="sight-bottom">
        <div class="spot">
          {s.greeting>0&&s.center===0?<span class="hello"><Hand size={17}/>{s.greeting>3.9?'You wave from the steps':'They wave back!'}</span>:
          s.center===0&&s.ready>.45?<button class="hello" onClick={()=>greet(s)}><Hand size={16}/>{s.waved?'Wave again':s.welcome>0?'Wave back':'Wave to the swimmer'}<kbd>E</kbd></button>:
          current<0?<span class="lens-help"><Move size={15}/>Drag to look around or choose a subject</span>:
          <span class="lens-help"><ScanEye size={16}/>{locked?['Red swim cap','Harbor seal on the float','The Sandpiper','Alcatraz lighthouse','Sloop under sail'][s.center]:(s.lock>=0?'Following ':'Sighted ')+targets[current]}</span>}
        </div>
        <div class="sight-strip" aria-label="Follow a subject">
          {targets.map((label,i)=><button aria-pressed={s.lock===i} class={s.seen&(1<<i)?'seen':''} onClick={()=>follow(s,i)} key={label}><kbd>{i+1}</kbd><span>{label}</span></button>)}
        </div>
        <div class="sight-bar">
          {photo?<button aria-label="View photos" class="thumb" onClick={open}><img src={photo.url} alt=""/></button>:
          <span class="empty-roll"><Aperture size={19}/></span>}
          <div>
            <button onClick={()=>next(-1)} aria-label="Previous subject"><ChevronLeft size={20}/></button>
            <button class="shutter" aria-label="Take photo" title="Take photo · C" onClick={capture}><Camera size={23}/></button>
            <button onClick={()=>next()} aria-label="Next subject"><ChevronRight size={20}/></button>
          </div>
          <small>{cache.length?cache.length+' / 6':'C'}</small>
        </div>
      </div>
    </div>
    {transition.current>0&&performance.now()-transition.current<132&&<div class="shutter-blink"/>}
    {photo&&album&&<section class="filmstrip" aria-label="Waterfront photos">
      <div class="frames">
        <header><b>{photo.label}</b><button aria-label="Back to binoculars" onClick={back}><X size={19}/></button></header>
        <img src={photo.url} alt={photo.label+' seen from Aquatic Park'}/>
        <div class="negatives">{cache.map((frame,i)=><button key={frame.url} aria-label={'Photo '+(i+1)} aria-pressed={frame===photo} onClick={()=>show(frame)}><img src={frame.url} alt=""/></button>)}</div>
        <footer><span>Keep a copy before returning the binoculars. Only your last six shots stay on this roll.</span>
          <a href={photo.url} download={'Meanwhile SF - '+photo.label+'.jpg'}><Download size={17}/>Save photo</a></footer>
      </div>
    </section>}
  </section>
}
