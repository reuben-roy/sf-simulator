import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Camera, ChevronRight, ChevronsRight, FastForward, BellRing, X, CloudSun, RotateCcw, TramFront, Volume2, VolumeX } from 'lucide-preact'
import { railway, type CameraView } from './cable-scene'
import { atPlatform, cableFare, depart, lineTime, requestStop, roll, stations, type Service, type Station } from './rail'
import { clock, type World } from './world'
import { person } from './people'
import { conditions, type Conditions } from './weather'
import type { createStreetSound } from './sound'
import './cable.css'

const angles:CameraView[]=['running board','salon','roof']
const cameras=['Running board','Inside','Chase']
const limit=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x))
type Props={
  trip:Service
  world:World
  off:(at:Station|null)=>void
  sound:ReturnType<typeof createStreetSound>|null
  toggleSound:()=>void
  weather:Conditions
  setWeather:(c:Conditions)=>void
}
export default function CableRide(props:Props){
  const dialog=useRef<HTMLDialogElement>(null)
  const canvas=useRef<HTMLCanvasElement>(null)
  const train=useRef(depart(props.trip)).current
  const look=useRef({pan:0,tilt:0,angle:0,weather:props.weather,rate:1,zoom:1}).current
  const [,setFrame]=useState(0)
  const [failed,fail]=useState(false)
  const [ready,load]=useState(false)
  const [note,flash]=useState('')
  const [boarded,setBoarded]=useState(false)
  const [view,changeView]=useState(false)
  const boarding=props.trip.from
  const live=useRef(props)
  live.current=props
  function stop(){
    const current=atPlatform(train)
    if(current&&current!==boarding)live.current.off(current)
    else{
      live.current.sound?.ring()
      requestStop(train)
      flash('Stopping at '+train.target.name)
      setFrame(n=>n+1)
    }
  }
  function switchView(){
    look.angle=(look.angle+1)%angles.length
    look.pan=look.tilt=0
    look.zoom=1
    flash(cameras[look.angle])
  }
  function faster(){
    look.rate=look.rate===1?4:look.rate===4?12:1
    setFrame(n=>n+1)
    flash(look.rate===1?'Street speed':look.rate+'× speed')
  }
  function weather(){
    look.weather=((look.weather+1)%conditions.length) as Conditions
    props.setWeather(look.weather)
    flash(conditions[look.weather])
  }
  useEffect(()=>{
    if(!note)return
    const t=setTimeout(()=>flash(''),2200)
    return ()=>clearTimeout(t)
  },[note])
  useLayoutEffect(()=>{
    const d=dialog.current!
    d.showModal()
    d.focus()
    return ()=>d.close()
  },[])
  useEffect(()=>{
    const film=canvas.current!
    const c=new AbortController()
    const keys=new Set<string>()
    const event={signal:c.signal}
    let last=0,time=0,tick=0,id=0
    let ptr=-1,x=0,y=0
    const turn=(u:number,v:number)=>{
      look.pan+=u
      look.tilt=limit(look.tilt+v,-.89,1.31)
    }
    document.addEventListener('keydown',e=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
      if(['KeyE','KeyC','KeyR','KeyT','KeyG','KeyH','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(e.code)){
        e.preventDefault()
        e.stopImmediatePropagation()
        keys.add(e.code)
        if(e.code==='KeyE')stop()
        if(e.code==='KeyC')switchView()
        if(e.code==='KeyR')live.current.off(train.target)
        if(e.code==='KeyG')faster()
        if(e.code==='KeyT')weather()
        if(e.code==='KeyH')changeView(s=>!s)
      }
    },{capture:true,...event})
    document.addEventListener('keyup',e=>keys.delete(e.code),event)
    window.addEventListener('blur',()=>keys.clear(),event)
    film.addEventListener('pointerdown',e=>{
      ptr=e.pointerId
      film.setPointerCapture(ptr)
      x=e.clientX;y=e.clientY
    },event)
    film.addEventListener('pointermove',e=>{
      if(ptr!==e.pointerId||!film.hasPointerCapture(ptr))return
      turn((x-e.clientX)*.0055,(e.clientY-y)*.0047)
      x=e.clientX;y=e.clientY
    },event)
    film.addEventListener('wheel',e=>{
      e.preventDefault()
      look.zoom=limit(look.zoom+e.deltaY*.001,.51,1.28)
    },{...event,passive:false})
    railway(film,train.x,train.dir,c.signal,innerWidth<800?1.21:1.33,props.world.lead,props.world.flags.dee).then(line=>{
      if(!line)return
      function run(now:number){
        if(c.signal.aborted)return
        if(document.hidden){last=0;id=requestAnimationFrame(run);return}
        const dt=last?Math.min(.13,(now-last)/1000):0
        if(last&&dt<.014){id=requestAnimationFrame(run);return}
        last=now
        time+=dt
        const side=Number(keys.has('ArrowLeft')||keys.has('KeyA'))-Number(keys.has('ArrowRight')||keys.has('KeyD'))
        const up=Number(keys.has('ArrowUp')||keys.has('KeyW'))-Number(keys.has('ArrowDown')||keys.has('KeyS'))
        turn(side*dt*1.62,up*dt*1.13)
        const dwelling=train.dwell>0
        roll(train,dt*look.rate)
        if(dwelling&&train.dwell<=0&&Math.abs(train.x-boarding.x)>10)live.current.sound?.ring()
        if(train.done){live.current.off(train.target);return}
        const portrait=film.clientWidth<film.clientHeight
        const zoom=limit((portrait?80:look.angle===2?51:look.angle===0?64:68)*look.zoom,33,93)
        const progress=(train.x-boarding.x)/(train.target.x-boarding.x)
        const when=live.current.world.now+Math.round(progress*lineTime(boarding,train.target))
        live.current.sound?.update({mode:'rail',speed:train.speed,wet:look.weather===2||look.weather===4,cabin:look.angle===1,night:look.weather===4||when%1440>=1140||when%1440<375})
        const swing=.0033*train.speed
        try{
          line!.draw(train.x,60+time,{
            view:angles[look.angle],pan:look.pan+Math.sin(time*.46)*swing,
            tilt:look.tilt+Math.sin(time*.77)*swing,zoom
          },look.weather,when)
        }catch{
          fail(true)
          return
        }
        if(!tick)load(true)
        if(time-tick>.12||!tick){tick=time||.0001;setFrame(n=>n+1)}
        if(time>6&&time-dt<=6)setBoarded(true)
        id=requestAnimationFrame(run)
      }
      id=requestAnimationFrame(run)
    }).catch(e=>{if(!c.signal.aborted){console.warn('Cable car view',e);fail(true)}})
    return ()=>{c.abort();cancelAnimationFrame(id)}
  },[])
  const platform=atPlatform(train)
  const here=platform&&platform!==boarding?platform:null
  const east=train.dir===1
  const route=(east?stations:[...stations].reverse()).filter(s=>(s.x-boarding.x)*train.dir>=0&&(s.x-train.target.x)*train.dir<=0)
  const progress=(train.x-boarding.x)/(train.target.x-boarding.x)
  const now=props.world.now+Math.round(progress*lineTime(boarding,train.target))
  const exit=here||train.next
  const bell=exit===train.target&&!here
  return <dialog class={'cable'+(view?' photo-view':'')} aria-label="California Street cable car" ref={dialog} onCancel={e=>{e.preventDefault();props.off(null)}}>
    <canvas ref={canvas} data-ready={ready||undefined} aria-label="View from the cable car"/>
    {(!ready||failed)&&<div class="rail-wait">{failed?'The 3D view is unavailable. Skip to your stop or return to the platform.':'Boarding at '+boarding.name+'…'}</div>}
    <div class="rail-head">
      <div class="rail-ident">
        <span class="rail-id"><TramFront size={18}/> C</span>
        <div><b>California Street</b><small>{east?'Eastbound':'Westbound'} · {person(props.world.lead).name} · {clock(now)} · ${cableFare}</small></div>
      </div>
      <div class="rail-tools">
        <button title="Change view (C)" aria-label="Change view" onClick={switchView}><Camera size={19}/></button>
        <button title="Weather (T)" aria-label="Weather" onClick={weather}><CloudSun size={20}/></button>
        <button title="Street sound" aria-label={props.sound?'Mute':'Sound on'} onClick={props.toggleSound}>{props.sound?<Volume2 size={19}/>:<VolumeX size={19}/>}</button>
        <button title="Return to platform (Esc)" aria-label="Return to platform" onClick={()=>props.off(null)}><X size={21}/></button>
      </div>
    </div>
    {ready&&!failed&&(note||!boarded)&&<div class="rail-hint" role="status">{note||(matchMedia('(pointer:coarse)').matches?'Drag to look around · Tap the camera to change seats':'Drag to look around  ·  C changes seats  ·  H hides controls')}</div>}
    <div class="rail-stop">
      <div class="rail-progress">
        <small>{here?'Now at':'Next stop'}</small>
        <b>{exit.name}</b><span>{here?'Doors open':Math.ceil(Math.abs(train.x-exit.x)*1.014)+' m'}</span>
      </div>
      <div class="rail-line" aria-label={'From '+boarding.name+' to '+train.target.name}>
        <div style={{width:(progress*100)+'%'}}/>
        {route.map(s=><span key={s.key} class={s===exit?'lit':''} style={{left:((s.x-boarding.x)/(train.target.x-boarding.x)*100)+'%'}}>{s.name}</span>)}
      </div>
      <div class="rail-controls">
        <button class="speed" onClick={faster} title="Change speed (G)" aria-label="Change speed"><FastForward size={16}/>{look.rate}×</button>
        <button class="skip" title="Skip ride (R)" onClick={()=>props.off(train.target)}>Skip to {train.target.name} <ChevronsRight size={16}/></button>
        {bell&&train.target!==props.trip.to?<button onClick={()=>{train.target=props.trip.to;flash('Staying on to '+props.trip.to.name)}}><RotateCcw size={17}/> Stay aboard</button>:<button disabled={bell} class="bell" onClick={stop} title="Request next stop (E)">{here?<ChevronRight size={16}/>:<BellRing size={17}/>}{here?'Get off':bell?'Stopping here':'Next stop'}<kbd>E</kbd></button>}
      </div>
    </div>
    {view&&<button class="show-ride" onClick={()=>changeView(false)}>Show controls</button>}
  </dialog>
}
