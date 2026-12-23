import {useEffect,useRef,useState} from 'preact/hooks'
import {Clapperboard,Play,Pause,StepBack,StepForward,Send,X,Volume2,VolumeX,RotateCcw} from 'lucide-preact'
import {frames,fps,exposure,frameNumber} from './film'
import {print,type Viewer} from './prints'
import {disabled,filmAct,player,type World,type Act} from './world'
import './film.css'

export function FilmStill({frame}:{frame:number}){
  const [url,set]=useState('')
  const [missing,failed]=useState(false)
  useEffect(()=>{
    let path='',gone=false
    print(frame).then(file=>{
      if(!gone)set(path=URL.createObjectURL(file))
    }).catch(()=>{if(!gone)failed(true)})
    return ()=>{gone=true;if(path)URL.revokeObjectURL(path)}
  },[frame])
  return <figure class="print" data-print={frame}>
    {url?<img alt={exposure(frame).scene} width="576" height="432" src={url}/>:missing?exposure(frame).scene:'Developing…'}
    <figcaption>Geary · 1978 <span>Frame {frameNumber(frame)}</span></figcaption>
  </figure>
}
type Props={reel:Viewer;world:World;actions:Act[];finish:(a?:Act)=>void;audible:boolean;toggle:()=>void}

export function Film({reel,world:w,actions,finish,audible,toggle}:Props){
  const [running,motor]=useState(!matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [state,refresh]=useState({shown:-1,failed:false})
  const [frame,set]=useState(Number(w.flags.geary??0))
  const desired=useRef(frame)
  const ready=frame===state.shown
  const preview=actions.find(a=>a.id==='story0-1'&&w.lead===20)
  const canSend=!!preview&&player(w).progress===0
  const pausedAtEnd=frame>=frames-1&&!running
  function wind(n:number){
    desired.current=Math.max(0,Math.min(n,frames-1))
    reel.set(desired.current)
    set(desired.current)
  }
  function stopAt(n:number){motor(false);wind(n)}
  function play(){
    if(running)stopAt(reel.showing>=0?reel.showing:frame)
    else{if(pausedAtEnd)wind(0);motor(true)}
  }
  useEffect(()=>{
    if(w.flags.geary!==undefined)motor(false)
    reel.set(desired.current)
    let id=0,last=-2,fail=false
    function monitor(){
      if(last!==reel.showing||fail!==reel.failed){
        last=reel.showing;fail=reel.failed
        refresh({shown:last,failed:fail})
        if(fail)motor(false)
      }
      id=requestAnimationFrame(monitor)
    }
    monitor()
    const hide=()=>{if(document.hidden)motor(false)}
    document.addEventListener('visibilitychange',hide)
    return ()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',hide);reel.running=false}
  },[])
  useEffect(()=>{
    if(!running||state.failed){reel.running=false;return}
    let id=0,next=performance.now()+(desired.current===0?500:1000/fps)
    function expose(t:number){
      if(t>=next&&reel.showing===desired.current){
        if(desired.current===frames-1){motor(false);return}
        reel.running=true
        wind(desired.current+1)
        next=Math.max(t,next+1000/fps)
      }
      id=requestAnimationFrame(expose)
    }
    id=requestAnimationFrame(expose)
    return ()=>{reel.running=false;cancelAnimationFrame(id)}
  },[running,state.failed])
  useEffect(()=>{
    function press(e:KeyboardEvent){
      if(e.ctrlKey||e.altKey||e.metaKey||!['ArrowLeft','ArrowRight','Home','End','Space','Escape'].includes(e.code))return
      e.stopImmediatePropagation()
      e.preventDefault()
      if(e.repeat&&(e.code==='Space'||e.code==='Escape'))return
      if(e.code==='Escape')finish()
      else if(e.code==='Space')play()
      else if(e.code==='Home')stopAt(0)
      else if(e.code==='End')stopAt(frames-1)
      else stopAt(desired.current+(e.code==='ArrowLeft'?-1:1))
    }
    document.addEventListener('keydown',press,true)
    return ()=>document.removeEventListener('keydown',press,true)
  })
  return <div class="movie" data-frame={state.shown} data-running={running}>
    <div class="movie-glass" onClick={play}/>
    <div class="movie-bar">
      <div class="movie-title"><Clapperboard size={20}/><div><b>Geary, 1978</b><span>Howard’s film · 8 mm</span></div></div>
      <button aria-label={audible?'Mute projector':'Projector sound on'} onClick={toggle}>{audible?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      <button aria-label="Put away film" onClick={()=>finish()}><X size={19}/></button>
    </div>
    <div class="movie-controls">
      <div class="strip">
        <button aria-label={running?'Pause film':pausedAtEnd?'Replay film':'Play film'} onClick={play}>{running?<Pause/>:pausedAtEnd?<RotateCcw/>:<Play/>}</button>
        <button aria-label="Previous frame" onClick={()=>stopAt(frame-1)} disabled={!frame}><StepBack/></button>
        <button aria-label="Next frame" onClick={()=>stopAt(frame+1)} disabled={frame===frames-1}><StepForward/></button>
        <input type="range" aria-label="Film frame" min="1" max={frames} value={frame+1} onPointerDown={()=>motor(false)} onInput={e=>stopAt(Number(e.currentTarget.value)-1)}/>
        <span>{frameNumber(frame)}<i> / {frames}</i></span>
      </div>
      {state.failed?<button class="repair-film" onClick={()=>wind(frame)}>Frame unavailable · Try again</button>:running?
        <button class="hold-still" onClick={play}>{canSend?'Pause to choose a still':'Pause film'}<kbd>Space</kbd></button>:
        canSend?<div class="film-choices">
          <button onClick={()=>finish(preview)} disabled={!!disabled(w,preview)}>Invite June instead <span>10m</span></button>
          <button class="send-print" onClick={()=>finish(filmAct(w,frame))} disabled={!ready||!!disabled(w,actions.find(a=>a.id==='story0-0')!)}><Send/>Send still <span>30m</span></button>
        </div>:<div class="strip-label">{w.flags.geary!==undefined?'Sent June frame '+frameNumber(Number(w.flags.geary)):exposure(frame).scene}</div>}
    </div>
  </div>
}
