import { useEffect, useRef, useState } from 'preact/hooks'
import type {Transport} from './driving'
import {rateLabel,nearVan} from './journey'
import { meeting } from './encounters'
import { dollars,here } from './world'
import type {CollisionNotice} from './claims'
import {Fare} from './Fare'
import {morningChoice} from './morning'
import { place } from './places'
import {
  X,
  Map,
  MoveUp,
  Camera,
  CloudSun,CircleHelp,TriangleAlert,ChevronRight,
  LocateFixed,
  Plus,
  Minus,
  Navigation2,
  RotateCcw,
  RotateCw,
  Footprints,Download,EyeOff,
  Eye,
  DoorOpen,Volume2,VolumeX,Radio,CarFront,Bike,LogOut,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,
} from 'lucide-preact'
import {
  explore,
  type Interact,
  type Controls,
  type StreetInputs,
} from './explore'

export default function Street(
  props: StreetInputs & {
    freeze:{current:Controls['savePosition']|undefined}
    windowView:{current:Controls['windowView']|undefined}
    clearGuide: () => void
    full: boolean
    maximize: () => void
    city: () => void
    plans: () => void
    help:()=>void
    fallback: () => void
    mapReady:()=>void
  },
) {
  const canvas = useRef<HTMLCanvasElement>(null),
    marker = useRef<HTMLButtonElement>(null),
    compass = useRef<HTMLSpanElement>(null)
  const mini = useRef<HTMLCanvasElement>(null),
    meters = useRef<HTMLSpanElement>(null)
  const live = useRef(props)
  live.current = props
  const control = useRef<Controls | null>(null)
  const [street, setStreet] = useState(''),
    [hood,setHood]=useState(''),
    [action, setAction] = useState<Interact | null>(null),
    [ready, setReady] = useState(false)
  const [mode,setMode]=useState<'foot'|Transport>('foot')
  const [message,setMessage]=useState('')
  const [bill,report]=useState<CollisionNotice|null>(null)
  useEffect(()=>{
    if(!bill)return
    const close=window.setTimeout(()=>report(null),6300)
    return ()=>window.clearTimeout(close)
  },[bill])
  const speed=useRef<HTMLSpanElement>(null)
  const turn=useRef<HTMLDivElement>(null)
  const [following,setFollowing]=useState(false)
  const [hint, setHint] = useState(true)
  const [touch] = useState(() => matchMedia('(pointer: coarse)'))
  const [compact,collapse]=useState(false)
  const [dismissed,dismiss]=useState(false)
  const offer=morningChoice(props.world)&&here(props.world).key==='powell'
  const [cameraTools, showCamera] = useState(false)
  const encounter = meeting(props.world)
  const status = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    const error = () => {
      if (!controller.signal.aborted) props.fallback()
    }
    explore(
      canvas.current!,
      () => live.current,
      {
        mini: mini.current!,
        meters: meters.current!,
        marker: marker.current!,
        status: status.current!,
        prompt:turn.current!,assist:setFollowing,
        speed:speed.current!,
        message:setMessage,report,
        transport:m=>{setMode(m);live.current.transportState(m);if(m!=='foot')setHint(false)},
        compass: compass.current!,
        action: setAction,
        street: (name,area)=>{setStreet(name);setHood(area)},
        ready: () => {setReady(true);live.current.mapReady()},
        error,
      },
      controller.signal,
    )
      .then((c) => {
        if (c&&!controller.signal.aborted){
          control.current = c
          props.windowView.current=c.windowView
          props.freeze.current=c.savePosition
        }
      })
      .catch((e) => {
        console.warn('Street mode unavailable', e)
        error()
      })
    const key = (e: KeyboardEvent) => {
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
        ].includes(e.code)
      ){
        setHint(false)
        collapse(true)
      }
    }
    window.addEventListener('keydown', key, { signal: controller.signal })
    return () => {
      controller.abort()
      if(props.windowView.current===control.current?.windowView)props.windowView.current=undefined
      if(props.freeze.current===control.current?.savePosition)props.freeze.current=undefined
      control.current?.destroy()
      control.current = null
    }
  }, [])
  function stick(e: PointerEvent, stop = false) {
    const ctrl = control.current
    if (!ctrl) return
    const el = e.currentTarget as HTMLButtonElement
    if (e.type === 'pointerdown') {
      el.setPointerCapture(e.pointerId)
      setHint(false)
    }
    if (!stop && !el.hasPointerCapture(e.pointerId)) return
    const rect = el.getBoundingClientRect()
    const x = stop ? 0 : e.clientX - rect.left - rect.width / 2,
      y = stop ? 0 : e.clientY - rect.top - rect.height / 2
    const r = Math.max(Math.hypot(x, y), 26)
    ctrl.stick[0] = x / r
    ctrl.stick[1] = -y / r
    el.style.setProperty(
      '--offset',
      'translate(' + (x / r) * 25 + 'px,' + (y / r) * 25 + 'px)',
    )
  }
  function pedal(key:'throttle'|'turn'|'brake'|'handbrake',v:number){
    const toggle=key==='handbrake'||key==='brake'
    function release(){
      const ctl=control.current?.pedal
      if(ctl)Object.assign(ctl,{[key]:toggle?false:0})
    }
    return {onPointerDown:(e:PointerEvent)=>{
      const ctl=control.current?.pedal;if(!ctl)return
      collapse(true)
      e.preventDefault()
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      Object.assign(ctl,{[key]:toggle?true:v})
    },onPointerUp:release,onPointerCancel:release,onLostPointerCapture:release}
  }
  return (
    <div ref={status} class="street" aria-label="Explore in 3D">
      <canvas
        ref={canvas}
        tabIndex={0}
        aria-label="3D San Francisco. Move with WASD or arrow keys. Drag to look around, E to interact, M for map and I for instructions."
        onPointerDown={() => setHint(false)}
      />
      {!ready && (
        <div class="building">
          <Footprints size={24} /> Stepping outside…
        </div>
      )}
      <button
        class="street-name"
        aria-label="Open street map"
        onClick={props.city}
      >
        <span ref={compass}>
          <Navigation2 size={15} fill="currentColor" />
        </span>
        <div>
          {street || 'San Francisco'}
          <small>{hood||here(props.world).hood}</small>
        </div>
      </button>
      <button
        class="glass camera-toggle"
        aria-pressed={cameraTools}
        aria-label="Camera controls"
        onClick={() => showCamera(!cameraTools)}
      >
        <Camera size={19} />
      </button>
      <button class="glass weather-toggle" aria-label="Change weather and lighting" title="Weather and lighting (T)" onClick={()=>control.current?.weather()}>
        <CloudSun size={19}/>
      </button>
      <button class="glass weather-toggle help-toggle" aria-label="Instructions" title="Instructions (I)" aria-keyshortcuts="I" onClick={props.help}><CircleHelp size={19}/></button>
      <button class="glass weather-toggle audio-toggle" aria-label={props.sound?'Mute':'Sound on'} title="Sound (K)" onClick={props.toggleSound}>
        {props.sound?<Volume2 size={18}/>:<VolumeX size={18}/>}
      </button>
      <button
        class="street-point"
        ref={marker}
        onPointerDown={() => setHint(false)}
      />
      <button
        class={'radar' + (props.guide ? ' following' : '')}
        aria-label="Plan a trip" aria-keyshortcuts="M" title="Map (M)"
        onClick={props.city}
      >
        <canvas ref={mini} width={288} height={288} />
      </button>
      <button class="walkto" hidden={!props.guide} onClick={props.clearGuide}>
        {props.guide && place(props.guide).name}
        <span ref={meters} />
        <X size={15} />
      </button>
      <div class="view-controls" hidden={!cameraTools}>
        <button title="Switch camera (C)" aria-label="Switch camera" onClick={()=>control.current?.camera()}><Eye size={18}/></button>
        <button
          title="Return to your location (R)"
          aria-label="Return to location"
          onClick={() => control.current?.home()}
        >
          <LocateFixed size={18} />
        </button>
        <button
          aria-label="Closer"
          onClick={() => control.current?.zoom(-1.65)}
        >
          <Plus size={18} />
        </button>
        <button
          aria-label="Further"
          onClick={() => control.current?.zoom(1.65)}
        >
          <Minus size={18} />
        </button>
        <button
          aria-label="Turn left"
          onClick={() => control.current?.orbit(0.52)}
        >
          <RotateCcw size={17} />
        </button>
        <button
          aria-label="Turn right"
          onClick={() => control.current?.orbit(-0.52)}
        >
          <RotateCw size={17} />
        </button>
        <button title="Save a clean photograph (P)" aria-label="Save street photo" onClick={()=>{showCamera(false);control.current?.photograph()}}><Download size={18}/></button>
        <button title="Hide controls (H). Tap to bring them back." aria-label="Hide controls" onClick={()=>{showCamera(false);control.current?.hide()}}><EyeOff size={18}/></button>
      </div>
      {offer&&ready&&!dismissed&&mode==='car'&&!props.guide&&!props.paused&&
        <Fare guide={props.setGuide} city={props.city} help={props.help} compact={compact} hide={()=>dismiss(true)}/>}
      <div class="turn" ref={turn}/>
      <div class="rides">
        <span ref={speed} class="mph" />
        {mode==='foot'?<>
          {props.canEnter&&<button aria-label="Go inside" title="Go inside (Enter)" onClick={()=>control.current?.enter()}><DoorOpen size={17}/><span>{nearVan(props.world)&&!props.world.people[18].hasRoom?'Van':props.world.lead===19&&here(props.world).key==='h19'?'Bench':'Inside'}</span><kbd>Enter</kbd></button>}
          <button aria-label="Drive a car" title={rateLabel(props.world.lead===18&&!nearVan(props.world)?2:props.world.lead)} onClick={()=>control.current?.board('car')}><CarFront size={18}/><span>Drive</span><kbd>F</kbd></button>
          <button aria-label="Ride a bike" title="Bicycle · Free" onClick={()=>control.current?.board('bike')}><Bike size={18}/><span>Bike</span><kbd>B</kbd></button>
        </>:<>
        {mode==='car'&&<button class="radio" aria-label="Car radio" aria-pressed={props.radio} title="Radio · Sunday, Side A (J)" onClick={props.toggleRadio}><Radio size={18}/><kbd>J</kbd></button>}
        <button class="follow" aria-label={following?'Take control':props.guide?'Follow route':offer?'Route to the Ferry Building':'Route to work or home'} aria-pressed={following} onClick={()=>control.current?.assist()}>
          <Navigation2 size={16}/>{following?'Take control':props.guide?'Follow route':'Directions'}<kbd>G</kbd>
        </button>
        <button aria-label="Park and exit" onClick={()=>control.current?.board(mode)}><LogOut size={17}/> Get out <kbd>F</kbd></button></>}
      </div>
      {bill&&<button class="collision-note" onClick={()=>{report(null);props.plans()}} aria-label="Review collision costs in Plans">
        <TriangleAlert size={21}/>
        <span aria-live="polite"><b>{bill.label}</b>
          <span>{dollars(bill.paid)} paid{bill.owed>0?' · '+dollars(bill.owed)+' owed':''}</span>
        </span>
        <span><b>{dollars(bill.owed+bill.paid)}</b><span>Plans <ChevronRight size={13}/></span></span>
      </button>}
      {message&&!bill&&<div class="hud-note">{message}</div>}
      {mode!=='foot'&&<div class="pedals">
        <button aria-label="Steer left" {...pedal('turn',-1)}><ArrowLeft/></button>
        <button aria-label="Steer right" {...pedal('turn',1)}><ArrowRight/></button>
        {mode==='car'&&<button aria-label="Handbrake" {...pedal('handbrake',1)}>Slide</button>}
        <button aria-label="Brake" {...pedal('brake',1)}>Brake</button>
        <button aria-label="Reverse" {...pedal('throttle',-1)}><ArrowDown/></button>
        <button aria-label="Accelerate" {...pedal('throttle',1)}><ArrowUp/></button>
      </div>}
      <button
        class="joy"
        aria-label="Drag to move"
        onPointerDown={(e) => stick(e)}
        onPointerMove={(e) => stick(e)}
        onPointerUp={(e) => stick(e, true)}
        onPointerCancel={(e) => stick(e, true)}
      >
        <MoveUp size={16} />
        <i />
      </button>
      {action && (
        <button
          class="interact"
          aria-label={'Interact · ' + action.label}
          onClick={() => control.current?.interact()}
        >
          <kbd>E</kbd>
          <span>
            {action.label}
            <small>{action.sub}</small>
          </span>
        </button>
      )}
      {ready && hint && !props.guide && !action && encounter && (
        <div class="hook">{encounter.hint}</div>
      )}
      {ready && hint && !props.guide && !action && (
        <button class="street-help" onClick={() => setHint(false)}>
          {touch.matches ? <><b>Stick</b> to walk · <b>Drag</b> to look</> : <>
            <span>
              <kbd>W A S D</kbd> Walk <kbd>⇧</kbd> Run ·{' '}
            </span>
            <b>Drag</b> to look · <kbd>M</kbd> Map · <kbd>I</kbd> Instructions
          </>}
        </button>
      )}
    </div>
  )
}
