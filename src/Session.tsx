import {useEffect,useRef,useState} from 'preact/hooks'
import {Play,Square,Trash2,Send,X,Music2,Check,VolumeX,Volume2} from 'lucide-preact'
import {instrument,clipLimit,bassNames,bassKeys,drumNames,pianoNames,drumKeys,pianoKeys,readTake,encodeTake,memoFriend,type Instrument,type Note,type Take} from './tape'
import {person} from './people'
import {day,player,tapeAct,type Act,type World} from './world'
import {leadSheet} from './songbook'
import {songbook,lastDance} from './last-dance'
import './session.css'

export function MusicPage({signed}:{signed?:string}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{if(canvas.current)leadSheet(canvas.current.getContext('2d')!,signed)},[signed])
  return <canvas class="score-print" ref={canvas} width={1164} height={684} role="img" aria-label={'Last Dance, piano keys '+lastDance.keys.notes.map(n=>pianoKeys[n.key]).join(' ')+(signed?', signed for '+signed:'')}/>
}
function useVoice(){
  const voice=useRef<ReturnType<typeof instrument>>()
  const [offline,fail]=useState(false)
  const [on,active]=useState(false)
  const timers=useRef<number[]>([])
  function stop(){
    for(const t of timers.current)clearTimeout(t)
    timers.current=[]
    voice.current?.stop()
    active(false)
  }
  useEffect(()=>{
    const hide=()=>{if(document.hidden)stop()}
    document.addEventListener('visibilitychange',hide)
    return ()=>{
      document.removeEventListener('visibilitychange',hide)
      for(const t of timers.current)clearTimeout(t)
      voice.current?.destroy()
      voice.current=undefined
    }
  },[])
  function get(){
    if(offline)return
    try{return voice.current??=instrument()}catch{fail(true)}
  }
  function play(t:Take,lit?:(note:number)=>void,other?:Take){
    stop()
    if(on)return
    get()?.play(t,other)
    active(true)
    if(lit)for(const n of t.notes)timers.current.push(window.setTimeout(()=>lit(n.key),n.at))
    timers.current.push(window.setTimeout(()=>active(false),Math.max(t.notes.at(-1)?.at??0,other?.notes.at(-1)?.at??0)+(t.instrument==='keys'||other?.instrument==='keys'?1040:430)))
  }
  return {play,stop,get,on,offline}
}

function Tracks({take}:{take:Take}){
  const span=(take.notes.at(-1)?.at??0)+180
  return <svg class="ribbon" viewBox="0 0 162 32" aria-hidden="true" preserveAspectRatio="none">
    {Array.from({length:54},(_,i)=>{
      const p=i/54*span
      const high=Math.max(...take.notes.map(({at,key})=>(.39+((key+3)%7)*.09)*Math.exp(-Math.abs(at-p)*41/span)))
      return <rect key={i} x={i*3} y={15.5-high*15} width="2" rx="1" height={high*30+1.8}/>
    })}
  </svg>
}
export function TapePlayer({clip,other,title}:{clip:string;other?:string;title?:string}){
  const voice=useVoice()
  const t=readTake(clip)
  if(other)return <button class="listen-take duet" onClick={()=>voice.play(t,undefined,readTake(other))}>
    {voice.on?<Square size={16}/>:<Music2 size={16}/>}{voice.on?'Stop playback':title||'Play both parts'}
  </button>
  return <button class="listen-take" aria-label={voice.on?'Stop recording playback':'Play recording'} onClick={()=>voice.play(t)}>
    {voice.on?<Square size={14}/>:<Play size={17}/>}<Tracks take={t}/>
    <b>{voice.offline?'No audio':(t.notes.at(-1)!.at/1000+.5).toFixed(1)+'s'}</b>
  </button>
}

type Props={kind:Instrument;world:World;link:(handler?:(key:number)=>void)=>void;strike:(key:number)=>void;finish:(a?:Act)=>void;audible:boolean;toggle:()=>void}
export function Session({kind,world:w,link,strike,finish,audible,toggle}:Props){
  const keys=kind==='keys'?pianoKeys:kind==='bass'?bassKeys:drumKeys
  const labels=kind==='keys'?pianoNames:kind==='bass'?bassNames:drumNames
  const tones=useRef<Note[]>([])
  const [notes,change]=useState<Note[]>([])
  const [full,limit]=useState(false)
  const [last,glow]=useState(-1)
  const light=useRef(0),wait=useRef(0),start=useRef(0)
  const voice=useVoice()
  const other=memoFriend(w.lead)
  const prev=w.flags['take'+w.lead]
  const buddy=w.texts.findLast(t=>t.clip&&t.from===other&&t.to===w.lead)
  const t={instrument:kind,notes}
  const caption=kind==='keys'?'Piano':kind==='bass'?'Bass guitar':'Drum kit'
  function lit(n:number){
    strike(n)
    glow(n)
    clearTimeout(light.current)
    light.current=window.setTimeout(()=>glow(-1),174)
  }
  function hit(key:number){
    if(voice.on)voice.stop()
    const now=performance.now()
    if(audible)voice.get()?.hit(kind,key)
    lit(key)
    if(!tones.current.length){
      start.current=now
      wait.current=window.setTimeout(()=>limit(true),12015)
    }
    const at=now-start.current
    if(at>12000||tones.current.length>=clipLimit)return
    tones.current=tones.current.concat({key,at})
    if(tones.current.length===clipLimit)limit(true)
    change(tones.current)
  }
  function reset(){
    voice.stop()
    clearTimeout(wait.current)
    tones.current=[]
    change([])
    limit(false)
  }
  function replay(clip:Take){
    if(!audible)toggle()
    voice.play(clip,clip.instrument===kind?lit:undefined)
  }
  useEffect(()=>()=>{
    clearTimeout(light.current)
    clearTimeout(wait.current)
  },[])
  useEffect(()=>{
    link(hit)
    if(!audible&&voice.on)voice.stop()
    const press=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      const which=e.code.startsWith('Key')?keys.indexOf(e.code.slice(3)):-1
      if(which===-1&&!['Escape','Backspace','Space'].includes(e.code))return
      e.stopImmediatePropagation()
      e.preventDefault()
      if(e.repeat)return
      if(e.code==='Escape')finish()
      else if(e.code==='Backspace')reset()
      else if(e.code==='Space'){if(notes.length)replay(t)}
      else hit(which)
    }
    document.addEventListener('keydown',press,true)
    return ()=>{link();document.removeEventListener('keydown',press,true)}
  })
  const clip=encodeTake(t)
  const save=(share=false)=>{if(notes.length)finish(tapeAct(w,clip,share))}
  return <section class="jam" aria-label={caption}>
    <div class="jam-top">
      <div><b><Music2 size={18}/>{caption}</b><small>{voice.offline?'Audio unavailable':full?'Take full · Keep playing or clear':notes.length?notes.length+' of 32 notes · Up to 12s':'Play a few notes to start a take'}</small></div>
      <button class="jam-sound" onClick={toggle} title={audible?'Mute':'Turn sound on'}>{audible?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      <button onClick={()=>finish()} aria-label="Close instrument"><X size={18}/></button>
    </div>
    <div class="jam-console">
      {player(w).items.includes(songbook)&&<button class="song-part" onClick={()=>{
        if(!audible)toggle()
        voice.play(notes.length?t:lastDance[kind],lit,kind==='keys'?lastDance.bass:lastDance.keys)
      }}><Music2 size={14}/>{voice.on?'Stop playback':notes.length?'Play with Last Dance':'Hear Last Dance'}</button>}
      <div class="transport">
        <button disabled={!notes.length} onClick={()=>replay(t)} aria-label="Play take">{voice.on?<Square size={16}/>:<Play size={16}/>}</button>
        {notes.length?<Tracks take={t}/>:<span>Tap the {kind==='keys'?'keys':'pads'} or type {'A S D F'}…</span>}
        {buddy?.clip&&!notes.length&&<button onClick={()=>replay(readTake(buddy.clip!))}>Hear {person(other).name}</button>}
        {prev&&!notes.length&&<button onClick={()=>replay(readTake(prev))}>Last take</button>}
        <button disabled={!notes.length} onClick={reset} aria-label="Clear take"><Trash2 size={16}/></button>
      </div>
      <div class={'jam-pads '+kind}>
        {labels.map((label,i)=>{
          const accidental=kind==='keys'&&label.length===2
          const left=accidental?pianoNames.slice(0,i).filter(s=>s.length===1).length*12.5+'%':''
          return <button key={i} aria-label={kind==='drums'?label:caption+' '+label+(i===labels.length-1?' high':'')} class={(accidental?'black ':'')+(i===last?'hit':'')}
            style={{left}} onPointerDown={e=>{e.preventDefault();hit(i)}} onClick={e=>{if(!e.detail)hit(i)}}><b>{label}</b><kbd>{keys[i]}</kbd></button>
        })}
      </div>
      <div class="jam-finish">
        <button disabled={!notes.length} onClick={()=>save()}><Check size={16}/> Save · 10m</button>
        {!!other&&(player(w).marks.lastDemo!==day(w.now)?<button disabled={!notes.length} onClick={()=>save(true)}><Send size={15}/> Send to {person(other).name} · 15m</button>:<small>Sent today</small>)}
      </div>
    </div>
  </section>
}
