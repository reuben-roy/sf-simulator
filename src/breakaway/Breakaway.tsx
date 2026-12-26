import { RenderSetting } from '../RenderSetting'
import {useEffect,useRef,useState} from 'preact/hooks'
import type {JSX} from 'preact'
import {ArrowLeft,ArrowRight,Award,Camera,Check,ChevronRight,CircleHelp,CloudSun,
  Crosshair,Feather,Focus,Gamepad2,Map as MapIcon,Maximize2,Menu,MousePointer2,Navigation,
  Pause,Play,RotateCcw,ScanLine,Shield,Target,Volume2,VolumeX,Wind,X,Zap} from 'lucide-preact'
import {arsenal,weaponsList,type Weapon} from './loadout'
import {brief} from './score'
import {stops} from './backlot'
import {cityMap,fromMap} from './charts'
import {play,type Command,type Control,type Controls,type View,type Panel} from './run'

export function breakawayURL(){
  const url=new URL(location.href)
  url.search='?scene=breakaway';url.hash=''
  return url.href
}
function returnURL(visit=false){
  const url=new URL(location.href)
  url.search=visit?'?scene=life&city=aftermath&visit=latest':'?scene=life';url.hash=''
  return url.href
}

function Badge({size=34}:{size?:number}){
  return <svg width={size} height={size} viewBox="0 0 42 42" fill="currentColor" aria-hidden="true">
    <path d="M0 5h9l12 10L33 5h9L21 24Z"/><path d="m5 19 16 12 16-12-5 12-11 8-11-8Z"/>
  </svg>
}
export function BreakawayLink({save}:{save:()=>void}){
  return <button class="bw-entry" onClick={()=>{save();location.assign(breakawayURL())}}>
    <Badge size={29}/><span><strong>Breakaway · Play as Vale</strong><small>Grapple, fly and bring down the city</small></span><ChevronRight size={19}/>
  </button>
}

const keys=[
  ['W A S D','Move or steer'],['Drag','Aim the camera'],['R','Fire · or click a target'],['Q','Grapple or cut the line'],
  ['1','Rocket launcher'],['2','Machine gun'],['3','Scattergun'],['B','Cycle weapons'],
  ['Space','Jump · deploy or cut chute'],['C','Open or fold wingsuit'],['E','Use or leave a turret'],['F','Drive, exit or eject'],
  ['G','Aim at the next target'],['V','Level view, yard overview or free aim in car'],['Shift','Sprint or handbrake'],['Z','Hold to zoom'],['L','Lock mouse to aim'],['↑ ↓ ← →','Drive in chase view · fine aim otherwise'],
  ['X','Airdrop here'],['M','Choose a drop point'],['H','Hide the HUD'],['P','Save a photo'],['T','Change weather'],['K','Sound on or off'],
]

function Drops({v,c}:{v:View;c:Controls}){
  const map=useRef<HTMLCanvasElement>(null)
  const [bad,wrong]=useState(false)
  useEffect(()=>{if(map.current)cityMap(map.current,v.x,v.z)},[])
  return <>
    <p>Pick a launch point or tap land on the map to drop in from above. Wreckage stays until you reset.</p>
    <canvas ref={map} class="bw-map" aria-label="Drop anywhere on land in San Francisco" onClick={e=>{
      const b=e.currentTarget.getBoundingClientRect()
      const at=fromMap((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
      wrong(!c?.drop(...at))
    }}/>
    {bad&&<div role="status" class="bw-warning">Choose a point on land.</div>}
    <div class="bw-places">{stops.map((s,i)=>
      <button key={s.label} onClick={()=>c?.travel(i)}>
        <i>{i+1}</i><span><strong>{s.label}</strong><small>{s.sub}</small></span><ArrowRight size={17}/>
      </button>)}</div>
  </>
}
function Guide({v}:{v:View}){
  return <>
    <p>Vale’s stunts take place in a cleared city. Damage carries into Aftermath. Your regular city stays separate.</p>
    <h3>Stunts <b>{v.accomplished.length} / {brief.length}</b></h3>
    {brief.map(([id,name,hint])=><div class={'bw-task'+(v.accomplished.includes(id)?' done':id===v.stunt?' active':'')} key={id}>
      {v.accomplished.includes(id)?<Check size={18}/>:<Target size={18}/>}<div><strong>{name}</strong><small>{hint}</small></div>
    </div>)}
    <h3>Vale’s weapons</h3>
    <p>Press 1 for rockets, 2 for the machine gun or 3 for the scattergun. You can also tap a weapon above Fire. Hold R, hold Fire or press and hold a target to keep shooting.</p>
    <p>The machine gun chips away at a single spot. The scattergun sprays a wider area within 48 m. Both reload automatically. Rockets blow open larger sections.</p>
    <h3>Bringing down a building</h3>
    <p>At Breakwater Yard, choose Next target once to aim at the base. Hold Fire, then choose Wide view to follow the fall. Move or aim to take back control. On 23rd Street, hit the exposed supports or break up fallen sections.</p>
    <p>To see the damage from the street, open Pause and choose Visit Aftermath as a resident.</p>
    <h3>Getting airborne</h3>
    <p>Point at a rooftop and grapple. As the cable pulls you up, open the chute. Switch to the wingsuit and dive to gain speed. Look up to trade speed for height. The chute never runs out.</p>
    <h3>On the street</h3>
    <p>Walk up to a parked car to drive it. Brake with Space, or eject at speed with F. All three weapons work in flight and from the car. Hold fire at a turret, then let the barrels cool.</p>
    <p>Keep a chain going by hitting another target within six seconds. Each hit in the air earns a bonus. There’s no timer on the run itself.</p>
    <div class="bw-legend"><span>Water tower</span><span>Fuel stop</span><span>Turret</span></div>
    <h3>Controls</h3>
    <div class="bw-keys">{keys.map(([key,action])=><div key={key}><kbd>{key}</kbd>{action}</div>)}</div>
    <p>Use Next target to cycle through visible targets. Right-click a target to grapple. On a touch screen, move with the left stick. Drag to aim, then tap fire, or tap a target directly.</p>
  </>
}
function MenuPanel({name,v,c}:{name:Panel;v:View;c:NonNullable<Controls>}){
  const [confirm,set]=useState(false)
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
  const nested=name!=='menu'
  return <dialog class="bw-panel" ref={ref} aria-label="Breakaway menu" onCancel={e=>{e.preventDefault();c.pause('')}} onClick={e=>{
    if(e.target===e.currentTarget){const b=e.currentTarget.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)c.pause('')}
  }}>
    <header>
      {nested?<button aria-label="Back to menu" onClick={()=>c.pause('menu')}><ArrowLeft/></button>:<Badge/>}
      <div><span>VALE &nbsp; / &nbsp; BREAKAWAY</span><h2>{name==='travel'?'Drop points':name==='guide'?'Stunts & controls':'Run paused'}</h2></div>
      <button aria-label="Close and resume" onClick={()=>c.pause('')}><X/></button>
    </header>
    <section>
      {name==='travel'?<Drops v={v} c={c}/>:name==='guide'?<Guide v={v}/>:<>
        <div class="bw-record"><div>Score<strong>{v.points.toLocaleString('en-US')}</strong></div><div>Best<strong>{v.best.toLocaleString('en-US')}</strong></div><div>Stunts<strong>{v.accomplished.length} / {brief.length}</strong></div></div>
        <button class="bw-primary" onClick={()=>c.pause('')}><Play size={19} fill="currentColor"/> Resume</button>
        <RenderSetting/>
        <button onClick={()=>c.pause('guide')}><Gamepad2/> Stunts &amp; controls <kbd>I</kbd></button>
        <button onClick={()=>c.pause('travel')}><MapIcon/> Drop points <kbd>M</kbd></button>
        <button onClick={()=>{c.pause('');c.act('recover')}}><Wind/> Airdrop here <kbd>X</kbd></button>
        <button onClick={()=>{c.pause('');c.act('weather')}}><CloudSun/> {v.weather} <kbd>T</kbd></button>
        <button onClick={()=>{c.pause('');c.act('lock')}}><MousePointer2/> Lock mouse to aim <kbd>L</kbd></button>
        <button onClick={()=>{c.pause('');c.act('hide')}}><Focus/> {v.hidden?'Show':'Hide'} HUD <kbd>H</kbd></button>
        {c.savedDistrict()&&<a class="bw-city-link" href={returnURL(true)}><Navigation/> Visit Aftermath as a resident <ArrowRight/></a>}
        <button onClick={()=>set(!confirm)}><RotateCcw/> Reset stunt run</button>
        {confirm&&<div class="bw-reset"><p>Clear the damage in Breakaway and Aftermath and restart at South Park with zero points? Your best score and resident journals stay intact.</p>
          <button class="bw-primary" onClick={()=>c.travel(0,true)}>Reset and play</button></div>}
        <a href={returnURL()}><ArrowLeft/> Return to 42 lives</a>
        <p>Damage carries over to Aftermath until you reset. Your regular city and its saves stay separate.</p>
      </>}
    </section>
  </dialog>
}

function HoldButton({control,controls,children,className,label}:{control:Control;controls:NonNullable<Controls>;children:JSX.Element|JSX.Element[];className:string;label:string}){
  return <button class={className} aria-label={label}
    onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);controls.hold(control,true)}}
    onLostPointerCapture={()=>controls.hold(control,false)}
    onClick={e=>{if(e.detail===0)controls.act(control as Command)}}>{children}</button>
}
function Stick({c}:{c:NonNullable<Controls>}){
  const ref=useRef<HTMLDivElement>(null)
  function drag(e:JSX.TargetedPointerEvent<HTMLDivElement>){
    const g=e.currentTarget
    if(!g.hasPointerCapture(e.pointerId))return
    const b=g.getBoundingClientRect(),x=(e.clientX-b.left-b.width*.5)/(.34*b.width),y=(e.clientY-b.top-b.height*.5)/(.34*b.height)
    const n=Math.max(1,Math.hypot(x,y))
    c.stick(x/n,-y/n)
    ref.current!.style.transform='translate('+x/n*b.width*.31+'px,'+y/n*b.height*.31+'px)'
  }
  return <div class="bw-stick" aria-label="Movement stick" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);drag(e)}}
    onPointerMove={drag} onLostPointerCapture={()=>{c.stick(0,0);ref.current!.style.transform=''}}><div ref={ref}/></div>
}

function Silhouette({weapon}:{weapon:Weapon}){
  return <svg viewBox="0 0 52 22" fill="currentColor" aria-hidden="true">
    {weapon==='rocket'?<path d="M1 5l6 2h8V4h9v3h11V5h5l10 5-10 5h-5v-2h-6v6h-3l-1-6h-6l-2 6h-4l1-6H7l-6 2zm16 1v1h5V6z" fill-rule="evenodd"/>:
      weapon==='machine'?<path d="M1 9h10l3-3h4V3h7v3h10v2h5V7h2v2h8v3H36l-2 5h-3v-5h-2v8H18v-7h-2l-2 6h-4l1-7H8l-7 4z"/>:
      <path d="M2 11l13-5h8V4h4v2h21V4h2v8H38v2H28v-2h-3a5 5 0 1 1-10 0h-3l-9 6z"/>}
  </svg>
}
function WeaponBar({v,c}:{v:View;c:NonNullable<Controls>}){
  const mounted=v.mode==='turret'
  const name=mounted?'Heavy turret':arsenal[v.weapon].name
  return <div class={'bw-rack'+(mounted?' mounted':'')+(v.reloading?' loading':'')}>
    <div class="bw-readout">
      {mounted&&<Zap size={17}/>}
      <strong>{v.cooling?'Cooling':v.reloading?'Reloading':name}</strong>
      <b>{mounted||!Number.isFinite(v.rounds)?'∞':v.rounds}</b>
    </div>
    <div class="bw-charge"><i style={{width:(v.ammo*100)+'%'}}/></div>
    {!mounted&&<div class="bw-slots" role="group" aria-label="Weapons">
      {weaponsList.map(id=>{
        const {slot,name}=arsenal[id]
        return <button key={id} class="bw-weapon" title={name+' ('+slot+')'} aria-label={name}
          aria-keyshortcuts={String(slot)} aria-pressed={id===v.weapon} onClick={()=>c.act(id)}>
          <span>{slot}</span><Silhouette weapon={id}/>
        </button>
      })}
    </div>}
  </div>
}

const activity={foot:'On foot',car:'Driving',turret:'Mounted',hook:'Grappling',chute:'Parachute',suit:'Wingsuit',fall:'Free fall'}
function HUD({v,c}:{v:View;c:NonNullable<Controls>}){
  const gun=v.mode==='turret',car=v.mode==='car',foot=v.mode==='foot'
  const badge=(key:string,label:string,act:Command,icon:JSX.Element)=><button class="bw-key" onClick={()=>c.act(act)}>{icon}<span>{label}</span><kbd>{key}</kbd></button>
  const pitch=v.mode==='chute'?'Cut chute':foot||gun?'Jump':'Chute'
  const dir=['N','NE','E','SE','S','SW','W','NW'][(Math.round((Math.PI-v.heading)*4/Math.PI)%8+8)%8]
  return <>
    <div class="bw-top">
      <button class="bw-title" aria-label="Stunts and controls" onClick={()=>c.pause('guide')}>
        <Badge size={39}/><span><small>VALE &nbsp; / &nbsp; BREAKAWAY</small><strong>{v.points.toLocaleString('en-US')} <em>PTS</em></strong></span>
        {v.multi>1&&<i style={{'--time':v.remaining/6}}>×{v.multi}</i>}
      </button>
      <button class="bw-goal" onClick={()=>c.pause('guide')}><Award size={16}/><b>{v.accomplished.length}/{brief.length}</b> {v.goal}</button>
    </div>
    <div class="bw-options">
      <button title="Stunts and controls (I)" aria-label="How to play" onClick={()=>c.pause('guide')}><CircleHelp/></button>
      <button title="Sound (K)" aria-label="Sound" aria-pressed={v.audible} onClick={()=>c.act('mute')}>{v.audible?<Volume2/>:<VolumeX/>}</button>
      <button title="Save photo (P)" aria-label="Save photo" onClick={()=>c.act('photo')}><Camera/></button>
      <button title="Pause (Esc)" aria-label="Pause" onClick={()=>c.pause('menu')}><Pause fill="currentColor"/></button>
    </div>
    {(v.feedback||v.message)&&<div class="bw-note" role="status">{v.feedback&&<strong>{v.feedback}</strong>}{v.message&&<span>{v.message}</span>}</div>}
    {!v.wide&&<div class={'bw-reticle'+(v.aim?' ready':'')+(v.hit?' hit':'')}>
      <svg viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="2" fill="currentColor"/>
        <path d="M30 5v9M5 30h9M55 30h-9M30 55v-9" stroke="currentColor" strokeWidth="2.3" fill="none"/>
        {v.weapon==='scatter'&&!gun?<circle cx="30" cy="30" r="24" fill="none" stroke="currentColor" strokeWidth="1.45" strokeDasharray="12 6.85"/>:
          v.aim&&<circle cx="30" cy="30" r="16" fill="none" stroke="currentColor" strokeWidth="1.25" strokeDasharray="17.1 8.03" strokeDashoffset="-4.01"/>}
        {v.hit&&<path d="M12 12l9 9M48 12l-9 9M48 48l-9-9M12 48l9-9" fill="none" stroke="currentColor" strokeWidth="3"/>}
      </svg>
      {v.aim&&<div>{v.aim} <b>{v.distance} m</b></div>}
    </div>}
    <button class="bw-location" onClick={()=>c.pause('travel')}><span><Navigation size={15} fill="currentColor"/>{dir} &nbsp; {v.area}</span><small>{car?v.ride:activity[v.mode]}{!foot&&!gun?'  ·  '+v.speed+' mph':''}{!car&&v.height>0?'  ·  '+v.height+' m':''}</small></button>
    <div class="bw-arm">
      {v.overview&&<button class="bw-scan bw-wide" title="Wide view (V)" aria-pressed={v.wide} onClick={()=>c.act('look')}><Maximize2 size={16}/> Wide view <kbd>V</kbd></button>}
      <button class="bw-scan" title="Next target (G)" onClick={()=>c.act('scan')}><ScanLine size={16}/> Next target <kbd>G</kbd></button>
      {v.action&&<button class="bw-use" onClick={()=>c.act(v.actionKey==='E'?'interact':'drive')}><kbd>{v.actionKey}</kbd>{v.action}</button>}
      <WeaponBar v={v} c={c}/>
    </div>
    <div class="bw-commands">
      {badge('Q',v.mode==='hook'?'Release':'Grapple','hook',<Crosshair/>)}
      {car?<HoldButton control="brake" controls={c} label="Brake" className="bw-key"><Shield/><span>Brake</span><kbd>Space</kbd></HoldButton>:badge('Space',pitch,'space',<Feather/>)}
      {badge('C',v.mode==='suit'?'Fold wings':'Wingsuit','suit',<Wind/>)}
      <HoldButton control="fire" controls={c} label="Fire" className="bw-key bw-fire"><Target/><span>Fire</span><kbd>R</kbd></HoldButton>
    </div>
    <div class="bw-first">{!v.fired&&!v.points&&foot&&!v.feedback&&!v.message&&<span><MousePointer2 size={15}/>{v.locked?'Move to aim · Click to fire':'Click a target to fire · Drag to aim'}</span>}</div>
    <Stick c={c}/>
  </>
}

export function Breakaway(){
  const ref=useRef<HTMLCanvasElement>(null),radar=useRef<HTMLCanvasElement>(null)
  const control=useRef<Controls>()
  const [v,update]=useState<View>(),[dialog,setDialog]=useState<Panel>(''),[error,fail]=useState('')
  useEffect(()=>{
    document.title='Breakaway · Meanwhile, SF'
    const stop=new AbortController()
    play(ref.current!,radar.current!,stop.signal,update,setDialog).then(c=>{
      if(!c)return
      control.current=c;ref.current?.focus({preventScroll:true})
      update(old=>old&&{...old})
    }).catch(err=>{console.error(err);fail(String(err.message||err))})
    return ()=>stop.abort()
  },[])
  const c=control.current
  return <div class={'bw'+(v?.hidden?' bw-hidden':'')} data-panel={dialog}>
    <canvas class="bw-world" ref={ref} tabIndex={0} aria-label="Breakaway. Move with WASD, hold to fire, 1 to 3 for weapons, Q to grapple, Space for parachute, C for wingsuit. I for controls."/>
    <span class="sf-meter" />
    <div class="bw-overlay">
      <button class="bw-radar" aria-label="Open drop map" title="Drop points (M)" onClick={()=>c?.pause('travel')}>
        <canvas ref={radar} width="282" height="282"/><span><MapIcon size={14}/> <kbd>M</kbd></span>
      </button>
      {v&&c&&<HUD v={v} c={c}/>}
    </div>
    {v&&c&&dialog&&<MenuPanel key={dialog} name={dialog} v={v} c={c}/>}
    {v?.hidden&&!dialog&&<button class="bw-return" aria-label="Restore controls" onClick={()=>c?.act('hide')}><Menu/></button>}
    {(!v||error)&&<div class="bw-loading">
      <Badge size={47}/><small>MEANWHILE, SF</small><h1>BREAKAWAY</h1>
      {error?<><p role="alert">{error}</p><a href={returnURL()}>Return to 42 lives</a></>:<><i/><p>Loading Breakaway…</p></>}
    </div>}
  </div>
}
