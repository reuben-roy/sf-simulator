import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Bike,CarFront,DoorOpen,Footprints,X,MousePointer2,Keyboard} from 'lucide-preact'
import {lookOptions,setLook,type Look} from './look'
import './instructions.css'

export type Context='foot'|'car'|'bike'|'room'
const chapters={
  foot:{icon:Footprints,label:'On foot',tip:'Tap a spot to walk there. Drag to look around. The camera eases back behind you in third person. Face a person or door to interact.',rows:[
    ['W A S D','Move'],['Shift','Hold to run'],['E','Interact'],['Enter','Go inside'],['F','Get in a car'],['B','Ride a bike'],['C','Change camera'],['R','Return to location']
  ]},
  car:{icon:CarFront,label:'Driving',tip:'Tap to change lanes. Hold to turn and the driver eases off the gas. Brake before a tight corner. Use S to reverse at a stop.',rows:[
    ['W S / ↑ ↓','Gas · Brake or reverse'],['A D / ← →','Steer'],['Space','Brake'],['Shift','Handbrake'],['F','Park and get out'],['C','Cockpit or chase'],['G','Directions or route assist'],['J','Car radio']
  ]},
  bike:{icon:Bike,label:'Cycling',tip:'Slow down before a sharp bend. Pick a destination on the map, then use G to follow your route.',rows:[
    ['W S','Pedal · Slow down'],['A D','Steer'],['Space','Brake'],['F B','Dismount'],['G','Directions or route assist'],['C','Handlebars or chase'],['Q','Glance left'],['R','Return to location']
  ]},
  room:{icon:DoorOpen,label:'Indoors',tip:'Point at a marker or choose from Things to do. Walk to the exit or press Esc to go outside.',rows:[
    ['W A S D','Walk'],['↑ ← ↓ →','Look around'],['E','Use an object'],['L','Things to do'],['H','Hide or show controls'],['R','Return to the door'],['K','Sound'],['Esc','Back or go outside']
  ]}
}
const worldKeys=[['M','City map'],['I','Instructions'],['H','Hide controls'],['P','Save a photo'],['T','Weather and light'],['K','Sound'],['1 – 6','Open a game tab'],['Esc','Back or menu']]
const mapKeys=[['M','Close map'],['I','Instructions'],['Esc','Back or menu'],['1 – 6','Open a game tab']]

export function Instructions({mode,close,flat}:{mode:Context;close:()=>void;flat:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  const [page,select]=useState(mode)
  const [look,update]=useState(lookOptions)
  useLayoutEffect(()=>{
    const prompt=ref.current!
    prompt.showModal()
    const onKey=(event:KeyboardEvent)=>{
      if(event.altKey||event.metaKey||event.ctrlKey)return
      event.stopPropagation()
      if(event.code==='KeyI'||event.key==='?'||event.key==='Escape'){
        event.preventDefault()
        if(!event.repeat)close()
      }
    }
    window.addEventListener('keydown',onKey,true)
    return ()=>{window.removeEventListener('keydown',onKey,true);prompt.close()}
  },[])
  function toggle(axis:keyof Look){
    const next={...look,[axis]:!look[axis]}
    setLook(next);update(next)
  }
  function rows(group:string[][]){
    return group.map(([keys,text])=><div class="binding" key={keys}>
      <span>{text}</span><span>{keys.split(' ').map(key=>key==='–'?'–':<kbd key={key}>{key}</kbd>)}</span>
    </div>)
  }
  const list=chapters[page]
  return <dialog class="instructions" aria-label="Instructions" ref={ref} onCancel={close} onClick={e=>{
    if(e.target===ref.current){const b=ref.current!.getBoundingClientRect()
      if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}
  }}>
    <header>
      <Keyboard size={22}/><h2>Instructions</h2>
      <button type="button" onClick={close} aria-label="Close instructions"><kbd>Esc</kbd><X size={19}/></button>
    </header>
    {!flat&&<div class="contexts">
      {(Object.keys(chapters) as Context[]).map(key=>{
        const {icon:Icon,label}=chapters[key]
        return <button key={key} aria-pressed={page===key} onClick={()=>select(key)}><Icon size={17}/>{label}</button>
      })}
    </div>}
    <section class="bindings">
      {!flat&&<article>
        <h3>{list.label}</h3>{rows(list.rows)}
        <p>{list.tip}</p>
      </article>}
      <article>
        <h3>{flat?'Map':'Around the city'}</h3>
        {rows(flat?mapKeys:worldKeys)}
        <p>Press M or tap the minimap. Search for an address or business, or tap a street to drop a pin. Keys 1 to 6 open Today, Map, Phone, Plans, Bag and Journal.</p>
      </article>
    </section>
    {!flat&&<footer>
      <h3><MousePointer2 size={15}/> Mouse &amp; trackpad</h3>
      <div>{(['horizontal','vertical'] as const).map(axis=><button role="switch" type="button" aria-checked={look[axis]} key={axis} onClick={()=>toggle(axis)}>
        <span><b>Invert {axis}</b><small>{axis==='horizontal'?'Drag right to look '+(look.horizontal?'left':'right'):'Drag down to look '+(look.vertical?'up':'down')}</small></span>
        <i/>
      </button>)}</div>
    </footer>}
  </dialog>
}
