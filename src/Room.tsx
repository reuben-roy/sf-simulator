import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {LastNumber} from './LastNumber'
import {partner} from './turns'
import {Shutter} from './Shutter'
import {Camera,ChevronRight,DoorOpen,Hand,Volume2,VolumeX,Move,Eye,Navigation,Utensils,Check,X,Map,RotateCcw,Music2} from 'lucide-preact'
import {buildRoom,type ThroughWindow} from './rooms'
import {walkIn,type Meal,type WalkIn} from './room-move'
import type {Spot} from './room-kit'
import {here,localSpot,base,disabled,dollars,clock,duration,player,company,type World,type Act} from './world'
import {type Conditions} from './weather'
import type {createStreetSound} from './sound'
import {WaitingTables} from './WaitingTables'
import {restaurantShift} from './world'
import {Watercolor} from './PaintingTable'
import {BakeBread} from './BakeBread'
import {BirthdayColors} from './Polish'
import {Pottery,forWheel} from './ThrowBowl'
import {Latte} from './Latte'
import {BookClub} from './BookClub'
import {FruitCrates} from './FruitCrates'
import {TableEight} from './TableEight'
import {lesson} from './mahjong'
import {day} from './world'
import {Film} from './FilmViewer'
import {Session} from './Session'
import {PlayAlong} from './PlayAlong'
import {asInstrument,type Instrument} from './tape'
import {person} from './people'
import {Avatar} from './Avatar'
import {Rescue} from './Rescue'
import {kitchenOpen} from './packing'
import {WeddingLink} from './WeddingCall'
import './room.css'
import {LunchMenu} from './LunchMenu'
import {shopTitle} from './shop-access'
import type {ShopDoor} from './pathways'

type RoomProps={
  world:World
  acts:Act[]
  take:(a:Act)=>void
  exit:()=>void
  outside?:ThroughWindow
  venue?:boolean
  startAt?:string
  started:()=>void
  sign:()=>void
  before?:import('./crossings').Crossing
  adjacent?:{label:string;use:()=>void}
  drive:()=>void
  failure:()=>void
  call?:()=>void
  onCall?:boolean
  instructions?:boolean
  shop?:ShopDoor|null
  switchLead:()=>void
  more:(id:number)=>void
  weather:Conditions
  sound:ReturnType<typeof createStreetSound>|null
  toggleSound:()=>void
}
const signs:Record<Meal,string>={
  warming:'Watch the edges',runny:'The white is setting',ready:'Flip now for over easy',set:'Firm yolk',turn:'In the air',serve:'Breakfast is ready'
}
function price(a:Act){
  return [duration(a.minutes), a.cost?(a.cost<0?'−':'+')+dollars(Math.abs(a.cost)):'', a.hint].filter(Boolean).join(' · ')
}
export default function Room(props:RoomProps) {
  const {world:w}=props
  const loc=here(w),l=player(w)
  const title=props.shop?shopTitle(props.shop):props.venue?(localSpot(loc)?.name??loc.name):props.adjacent?base(w).name:loc.name
  const canvas=useRef<HTMLCanvasElement>(null)
  const room=useRef<WalkIn|null>(null)
  const move=useRef<ReturnType<typeof walkIn>|null>(null)
  const [ready,setReady]=useState(false)
  const [spots,setSpots]=useState<Spot[]>([])
  const [selected,point]=useState('')
  const [cooking,cook]=useState<Meal|null>(null)
  const [list,open]=useState(false)
  const tap=useRef<(key:number)=>void>()
  const [shift,serveTables]=useState<Act|null>(null)
  const [rescue,rescuing]=useState(false)
  const [duet,dance]=useState(false)
  const [camera,shoot]=useState(false)
  function useCamera(){
    if(!room.current||!move.current)return
    say('');hint(false);open(false);choose('');recording(0);conceal(false)
    move.current.cancel();shoot(true)
  }
  const [nails,polish]=useState<Act|null>(null)
  const [wheel,spin]=useState(false)
  const [pouring,pour]=useState(false)
  const [reading,read]=useState(false)
  const [baking,bake]=useState(false)
  const [weighing,weigh]=useState(false)
  const [drawing,paint]=useState(false)
  const [sitting,sit]=useState(false)
  const [movie,watch]=useState(false)
  const [jam,perform]=useState<Instrument|null>(null)
  const [set,join]=useState(false)
  const [eating,order]=useState(false)
  const inActivity=eating||!!nails||wheel||duet||camera||rescue||!!props.onCall||set||!!jam||movie||drawing||sitting||weighing||baking||reading||pouring
  const [recipient,recording]=useState(0)
  const [inspection,inspect]=useState('')
  const [message,say]=useState('')
  const [reply,response]=useState(props.before)
  const [intro,hint]=useState(true)
  const [hide,conceal]=useState(false)
  const [prompt,choose]=useState('')
  const pick=(id:string)=>props.acts.find(a=>a.id===id)
  const offered=(s:Spot)=>s.ids[0]==='@events'?props.acts.filter(a=>a.group==='event'||a.group==='invitation'):s.ids.map(pick).filter((a):a is Act=>!!a)
  const allowed=spots.filter(s=>s.key==='program'&&room.current?.k.performance&&partner(w)?false:s.ids[0]==='@duet'?!!partner(w):s.ids[0]==='@trays'?kitchenOpen(w):s.key==='exit'||(s.ids[0]?.startsWith('@')&&s.ids[0]!=='@events')||offered(s).length)
  const mode=room.current?.k.kind
  const extra=props.shop?[]:company(w)
  const play=l.marks.playing>w.now
  function doIt(a:Act){
    const reason=disabled(w,a)
    if(reason){say(reason);return}
    if(a.id==='needle'&&!props.sound)props.toggleSound()
    props.take(a)
    open(false);choose('');hint(false)
    say(w.log.at(-1)?.text||a.outcome)
  }
  function useSpot(spot:Spot,a?:Act){
    const key=spot.key
    say('');hint(false);open(false);choose('');recording(0)
    if(key==='exit'){props.exit();return}
    if(spot.ids[0]==='@menu'&&room.current?.k.serving){
      move.current?.examine(spot);order(true);return
    }
    if(spot.ids[0]==='@duet'&&partner(w)){
      move.current?.examine(spot);dance(true);return
    }
    if(spot.ids[0]==='@trays'&&room.current?.k.trays&&kitchenOpen(w)){
      move.current?.examine(spot);rescuing(true);return
    }
    if(spot.ids[0]==='@set'&&room.current?.k.band){
      move.current?.examine(spot);join(true);return
    }
    if(!a&&spot.ids[0]==='@inspect'){move.current?.examine(spot);inspect(key);return}
    if(spot.ids[0]==='@wheel'){spin(true);return}
    if(spot.ids[0]==='@latte'&&room.current?.k.counter){move.current?.examine(spot);pour(true);return}
    if(spot.ids[0]==='@books'&&room.current?.k.books){move.current?.examine(spot);read(true);return}
    if(spot.ids[0]==='@bread'&&room.current?.k.bench){move.current?.examine(spot);bake(true);return}
    if(spot.ids[0]==='@peaches'&&room.current?.k.scale){
      move.current?.examine(room.current.k.hot.get('balance')!)
      weigh(true);return
    }
    if(spot.ids[0]==='@watercolor'&&room.current?.k.easel){move.current?.examine(spot);paint(true);return}
    if(spot.ids[0]==='@tiles'&&room.current?.k.tiles){
      const tiles=room.current.k.tiles
      tiles.active=true
      tiles.deal(lesson(w.lead,day(w.now),tiles.round=pick('localmina')?0:1))
      move.current?.examine(spot);sit(true)
      return
    }
    if(spot.ids[0]==='@film'&&room.current?.k.reel){move.current?.examine(spot);watch(true);return}
    const kind=asInstrument(spot.ids[0])
    if(kind){
      move.current?.examine(spot)
      if(room.current)room.current.k.performing=kind
      perform(kind)
      return
    }
    if(spot.ids[0]==='@drive'){props.drive();return}
    if(spot.ids[0]==='@actor'){props.more(Number(key.slice(6)));return}
    const choices=offered(spot)
    if(!choices.length)return
    if(!a&&(choices.length>1||choices[0].minutes>100||choices[0].id.startsWith('job'))){choose(key);return}
    const action=a||choices[0]
    const reason=disabled(w,action)
    if(reason){say(reason);return}
    if(action.id==='routine'&&w.lead===2){polish(action);return}
    if(forWheel(w,action)){spin(true);return}
    if(action.id===restaurantShift(w.lead)&&room.current?.k.service){
      move.current?.cancel()
      serveTables(action)
      return
    }
    if(action.id==='breakfast'&&room.current?.pan){
      cook('warming')
      move.current?.examine(spot,true)
      return
    }
    const guest=action.group==='event'&&action.other?room.current?.k.hot.get('actor-'+action.other):undefined
    move.current?.examine(guest??spot)
    doIt(action)
    if(action.group==='event'&&action.other)recording(action.other)
  }
  function go(key:string){
    const spot=allowed.find(m=>m.key===key)
    if(spot)useSpot(spot)
  }
  const live=useRef({world:w,weather:props.weather,audio:props.sound,covered:false,busy:false,use:go,center:point,meal:cook,serve:(_id:string)=>{}})
  live.current={world:w,weather:props.weather,audio:props.sound,covered:!!props.instructions||wheel||!!nails,busy:!!props.instructions||list||!!inspection||!!prompt||inActivity||!!reply,use:go,center:point,meal:cook,serve:id=>{const a=pick(id);if(a)doIt(a)}}
  useEffect(()=>{
    const k=room.current?.k
    if(!k?.arrange)return
    k.arrange(w)
    setSpots([...k.hot.values()])
  },[w.step,ready])
  useEffect(()=>{
    if(!message||recipient)return
    const timer=setTimeout(()=>say(''),5800)
    return ()=>clearTimeout(timer)
  },[message,recipient])
  useEffect(()=>{
    const c=new AbortController(),film=canvas.current!
    let frame=0,t=0
    buildRoom(film,w,props.weather,c.signal,Math.min(1.34,devicePixelRatio||1),props.venue,props.outside,props.shop).then(r=>{
      if(!r||c.signal.aborted)return
      room.current=r
      setSpots([...r.k.hot.values()])
      move.current=walkIn(film,r,()=>live.current,c.signal)
      if(props.shop&&!props.shop.stall||r.k.front&&['market','bakery','cafe'].includes(r.k.kind))live.current.audio?.shopbell()
      const activity=props.shop?.stall?r.k.hot.get('order'):props.startAt&&r.k.hot.get(props.startAt)
      if(activity&&activity.key!=='duet')useSpot(activity)
      const guest=reply&&r.k.hot.get('actor-'+reply.from)
      if(guest){move.current.examine(guest);hint(false)}
      frame=requestAnimationFrame(()=>{
        setReady(true)
        t=window.setTimeout(()=>hint(false),7100)
      })
    }).catch(e=>{if(!c.signal.aborted){console.warn('Room unavailable',e);props.failure()}})
    return ()=>{c.abort();cancelAnimationFrame(frame);clearTimeout(t);move.current=null;room.current=null}
  },[])
  useLayoutEffect(()=>{
    if(!ready||props.startAt!=='duet')return
    props.started()
    const step=room.current?.k.hot.get('duet')
    if(step&&partner(w))useSpot(step)
  },[props.startAt,ready])
  useLayoutEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(inActivity||shift||reply)return
      if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
      if(inspection){
        if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();inspect('');move.current?.cancel()}
        return
      }
      if(e.key==='Escape'&&(list||prompt||hide)){
        e.preventDefault()
        e.stopImmediatePropagation()
        open(false);choose('');conceal(false)
      }
      if(!cooking&&e.code==='KeyV'){e.preventDefault();e.stopImmediatePropagation();useCamera()}
      if(!cooking&&e.code==='KeyH')conceal(!hide)
      if(!cooking&&e.code==='KeyL'){open(!list);choose('')}
    }
    document.addEventListener('keydown',handle,true)
    return ()=>document.removeEventListener('keydown',handle,true)
  },[hide,list,cooking,inspection,prompt,inActivity,shift,reply])
  const stick=(e:PointerEvent)=>{
    const ctrl=move.current
    if(!ctrl)return
    const el=e.currentTarget as HTMLButtonElement
    if(e.type==='pointerdown'){el.setPointerCapture(e.pointerId);ctrl.cancel()}
    const rect=el.getBoundingClientRect()
    const up=e.type!=='pointerdown'&&e.type!=='pointermove'
    if(!up&&!el.hasPointerCapture(e.pointerId))return
    const dx=up?0:e.clientX-rect.x-rect.width/2,dy=up?0:e.clientY-rect.y-rect.height/2
    const m=Math.max(28,Math.hypot(dx,dy))
    ctrl.stick[0]=dx/m;ctrl.stick[1]=dy/m
    el.style.setProperty('--u',dx/m*25+'px');el.style.setProperty('--v',dy/m*25+'px')
  }
  const display=room.current?.k.exhibits.get(inspection)
  const selectedChoice=allowed.find(s=>s.key===prompt)
  const options=selectedChoice?offered(selectedChoice):[]
  const special=(s:Spot)=>{
    switch(s.ids[0]){
      case '@menu':return 'See the menu'
      case '@duet':return 'The surprise duet · 10m'
      case '@trays':return 'Shut off the water · 7–14m'
      case '@set':return pick('localmission')?'Last Dance · 35m':'Play again'
      case '@inspect': return room.current?.k.exhibits.get(s.key)?.label
      case '@watercolor': return pick('localferry')?'Send a watercolor · 35m':'Practice'
      case '@tiles': return pick('localmina')?'Table eight · 35m':'Practice'
      case '@wheel': return w.lead===6&&pick('routine')?'Clay class · 55m':pick('studio-class')?'Clay class · $6 · 55m':'Free practice'
      case '@latte':return 'Try the milk pitcher · Free practice'
      case '@books':return pick('localcafe')?'Trade a book · 35m':'Read a story'
      case '@bread': return pick('localbread')?'Fold, score and bake · 35m':'Practice'
      case '@peaches': return pick('localgrove')?'Weigh peaches · 35m':'Practice'
      case '@film': return 'Geary, 1978 · Choose a still'
    }
  }
  return <div class={'room-view'+(hide?' room-hide':'')+(prompt||list?' tray-open':'')} data-kind={mode} data-controls={!inActivity&&!shift&&!cooking&&!reply&&!inspection?'available':'busy'}>
    <canvas ref={canvas} aria-label="Look around the room. Walk with WASD. Drag to look or tap an object." onPointerDown={e=>{hint(false);say('');if(jam&&tap.current)move.current?.play(e.clientX,e.clientY,tap.current)}}/>
    {!ready&&<div class="room-wait"><DoorOpen size={22}/>Going inside…</div>}
    {!list&&!prompt&&!display&&!shift&&!inActivity&&<header class="room-top">
      <div class="room-location"><b>{mode==='camp'?'Bea’s bench':mode==='van'?'Ray’s van':title}</b><span>{clock(w.now)} · {dollars(l.cash)}{play&&' · Sunday, Side A'}</span></div>
      {ready&&!cooking&&!reply&&<button class="room-camera" onClick={useCamera} title="Camera · V" aria-label="Use camera"><Camera size={18}/><span>Camera</span></button>}
      <button onClick={props.toggleSound} aria-label={props.sound?'Mute room':'Room sound on'}>{props.sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      <button aria-label="Close scene" title="Leave (Esc)" onClick={props.exit}><DoorOpen size={19}/><span>Leave</span></button>
    </header>}
    {eating&&props.shop&&room.current?.k.serving&&<LunchMenu w={w} stall={props.shop.stall} name={shopTitle(props.shop)} slot={props.shop.slot} menu={props.acts}
      table={room.current.k.serving} buy={props.take} sound={what=>props.sound?.table(what)} close={()=>{
        move.current?.cancel();order(false)
        if(props.shop?.stall)props.exit()
      }}/>}
    {duet&&room.current?.k.performance&&room.current.k.band&&<LastNumber w={w} band={room.current.k.band} routine={room.current.k.performance} audible={!!props.sound} toggle={props.toggleSound} finish={a=>{
      move.current?.cancel();dance(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {camera&&room.current&&move.current&&<Shutter w={w} room={room.current} move={move.current} title={title} snap={()=>props.sound?.shutter()} finish={a=>{
      shoot(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {rescue&&room.current?.k.trays&&<Rescue w={w} room={room.current} counter={room.current.k.trays} sound={i=>props.sound?.clack(i)} finish={a=>{
      rescuing(false);move.current?.cancel()
      if(a){props.take(a);if(props.call)props.call();else say(a.outcome)}
    }}/>}
    {set&&room.current?.k.band&&<PlayAlong w={w} band={room.current.k.band} audible={!!props.sound} toggle={props.toggleSound} shake={()=>props.sound?.jingle()} play={pick('localmission')} finish={a=>{
      join(false);move.current?.cancel()
      if(a)doIt(a)
    }}/>}
    {jam&&<Session kind={jam} world={w} link={f=>tap.current=f} audible={!!props.sound} toggle={props.toggleSound} strike={n=>room.current?.k.trigger[jam]?.(n)} finish={action=>{
      if(room.current)room.current.k.performing=null
      perform(null);move.current?.cancel()
      if(action){doIt(action);recording(action.other||0)}
    }}/>}
    {movie&&room.current?.k.reel&&<Film reel={room.current.k.reel} world={w} actions={props.acts} audible={!!props.sound} toggle={props.toggleSound} finish={a=>{
      move.current?.cancel()
      watch(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {drawing&&room.current?.k.easel&&<Watercolor world={w} room={room.current} board={room.current.k.easel} play={pick('localferry')} finish={a=>{
      move.current?.cancel();paint(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {nails&&<BirthdayColors w={w} play={nails} sound={props.sound} toggleSound={props.toggleSound} finish={a=>{
      polish(null);move.current?.cancel()
      if(a)doIt(a)
    }}/>}
    {wheel&&<Pottery w={w} play={props.acts.find(a=>forWheel(w,a))} sound={props.sound} toggleSound={props.toggleSound} finish={a=>{
      spin(false);move.current?.cancel()
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {pouring&&room.current?.k.counter&&<Latte world={w} room={room.current} bar={room.current.k.counter} sound={()=>props.sound?.bread(1)} finish={a=>{
      move.current?.cancel();pour(false)
      if(a)doIt(a)
    }}/>}
    {reading&&room.current?.k.books&&<BookClub world={w} room={room.current} stand={room.current.k.books} play={pick('localcafe')} turn={()=>props.sound?.bread(1)} finish={a=>{
      move.current?.cancel();read(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {baking&&room.current?.k.bench&&<BakeBread world={w} bench={room.current.k.bench} room={room.current} play={pick('localbread')} sound={n=>props.sound?.bread(n)} finish={a=>{
      move.current?.cancel();bake(false)
      if(a)doIt(a)
    }}/>}
    {weighing&&room.current?.k.scale&&<FruitCrates world={w} room={room.current} scale={room.current.k.scale} play={pick('localgrove')} sound={n=>props.sound?.clack(n+4)} finish={a=>{
      move.current?.cancel();weigh(false)
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {sitting&&room.current?.k.tiles&&<TableEight world={w} tiles={room.current.k.tiles} play={pick('localmina')} sound={n=>props.sound?.clack(n)} finish={a=>{
      if(room.current?.k.tiles)room.current.k.tiles.active=false
      move.current?.cancel();sit(false)
      if(a)doIt(a)
    }}/>}
    {shift&&room.current&&move.current&&<WaitingTables room={room.current} move={move.current} world={w} job={shift} sound={()=>props.sound?.clack(13)} finish={a=>{
      serveTables(null)
      move.current?.cancel()
      if(a){doIt(a);recording(a.other||0)}
    }}/>}
    {ready&&reply&&<div class="room-back dinner-party room-crossing">
      <section class="room-tray" aria-label={reply.title}>
        <div class="row">
          <Avatar id={w.lead} size={28}/>
          <b>As {person(w.lead).name} · {clock(w.now)}</b>
          <button aria-label="Answer later" onClick={()=>{response(undefined);move.current?.cancel()}}><X size={18}/></button>
        </div>
        <h3>{reply.title}</h3>
        <p>{reply.text}</p>
        {props.acts.filter(a=>a.group==='crossing').map(a=><button key={a.id} class="indoor-action" disabled={!!disabled(w,a)} onClick={()=>{
          response(undefined)
          doIt(a)
          recording(a.other||0)
        }}><span><b>{a.label}</b><small>{disabled(w,a)||price(a)}</small></span><ChevronRight size={16}/></button>)}
      </section>
    </div>}
    {ready&&display&&<aside class="exhibit-panel">
      <header><b>{spots.find(s=>s.key===inspection)?.title}</b>
        <button aria-label="Stop examining" onClick={()=>{inspect('');move.current?.cancel()}}><X size={18}/></button></header>
      <p>{display.text(w)}</p>
      {!!display.extra?.(w)&&<button class="exhibit-link" onClick={props.sign}>{display.extra(w)}<ChevronRight size={17}/></button>}
      {props.acts.filter(a=>display.select?.(w,a)).map(a=><button class="exhibit-link" key={a.id} onClick={()=>{
        inspect('')
        if(inspection==='polish'){polish(a);return}
        doIt(a);recording(a.other||0)
      }} disabled={!!disabled(w,a)}><b>{a.label}</b><small>{disabled(w,a)||price(a)}</small></button>)}
    </aside>}
    {ready&&!list&&!prompt&&!display&&!reply&&!shift&&!inActivity&&!cooking&&<>
      {allowed.map(s=>{
        const actions=offered(s),a=actions[0]
        return <button key={s.key} type="button" class={'room-pin'+(selected===s.key?' center-pin':'')} data-spot={s.key} aria-label={actions.length===1?a.label:s.title} onClick={()=>useSpot(s)}>
          <i/><span><b>{actions.length===1?a.label:s.title}</b>
          <small>{actions.length===1?disabled(w,a)||price(a):actions.length?'Choose an action':s.key==='exit'?'Back outside':s.ids[0]==='@drive'?'Drive the van':s.ids[0]==='@actor'?'Talk':special(s)??'Play and record'}</small>
          {selected===s.key&&<kbd>E</kbd>}</span>
        </button>
      })}
      {props.call&&<WeddingLink small open={props.call}/>}
      {props.adjacent&&<button class="room-adjacent" onClick={props.adjacent.use}><DoorOpen size={16}/>{props.adjacent.label}</button>}
      <div class="room-nav">
        <button class="room-reset" title="Back to entrance (R)" aria-label="Reset room view" onClick={()=>move.current?.reset()}><RotateCcw size={18}/></button>
        <button class="room-list" aria-label="Room actions" onClick={()=>{open(true);hint(false);say('')}}><Hand size={18}/><span>Things to do</span><kbd>L</kbd></button>
      </div>
      <button class="inside-stick" onPointerDown={stick} onPointerMove={stick} onPointerUp={stick} onPointerCancel={stick} onLostPointerCapture={stick} aria-label="Walk inside"><Move size={23}/><i/></button>
      {intro&&!message&&<div class="room-tip"><span>WASD to walk · E to interact · </span>Drag to look · Tap a dot</div>}
    </>}
    {shift&&<button class="inside-stick" onPointerDown={stick} onPointerMove={stick} onPointerUp={stick} onPointerCancel={stick} onLostPointerCapture={stick} aria-label="Walk inside"><Move size={23}/><i/></button>}
    {cooking&&<div class="sizzle">
      <div class="kitchen-readout">
        <span><Utensils size={16}/> Breakfast · 20m · $2</span>
        <b>{signs[cooking]}</b>
        <div class={'doneness tone-'+cooking}><i/></div>
      </div>
      <div class="sizzle-btns">
        <button class="skip-egg" onClick={()=>{move.current?.cancel();const a=pick('breakfast');if(a)doIt(a)}}>Quick cook</button>
        <button aria-label={cooking==='serve'?'Eat breakfast':'Flip the egg'} disabled={cooking==='turn'} class="flip" onClick={()=>move.current?.serve()}>{cooking==='serve'?'Eat breakfast':'Flip the egg'}<kbd>Space</kbd></button>
      </div>
    </div>}
    <div class={'inside-details'+(recipient&&message?' playback':'')} role="status">{message||cooking&&'Fry the egg, then flip when the edges turn golden.'||''}
      {!!recipient&&!!message&&<div class="row"><button onClick={props.switchLead}><Avatar id={recipient} size={24}/>Play as {person(recipient).name}</button><button aria-label="Dismiss recording" onClick={()=>{recording(0);say('');move.current?.cancel()}}><X size={18}/></button></div>}
    </div>
    {hide&&!shift&&!inActivity&&<button class="show-room" aria-label="Show room controls" onClick={()=>conceal(false)}><Eye size={18}/></button>}
    {(list||prompt)&&<div class="room-back" onClick={()=>{open(false);choose('')}}>
      <section class="room-tray" onClick={e=>e.stopPropagation()}>
        <div class="row"><h3>{selectedChoice?.title||'Things to do'}</h3><button aria-label="Close actions" onClick={()=>{open(false);choose('')}}><X size={20}/></button></div>
        {(selectedChoice?options:[...new Set(allowed.flatMap(s=>offered(s)))]).map(a=>{
          const spot=selectedChoice??allowed.find(s=>offered(s).includes(a))
          if(!spot)return null
          return <button class="indoor-action" key={a.id} disabled={!!disabled(w,a)} onClick={()=>useSpot(spot,a)}>
            <span><b>{a.label}</b><small>{disabled(w,a)||price(a)}</small></span><ChevronRight size={18}/>
          </button>
        })}
        {list&&<button class="indoor-action" onClick={useCamera}><span><b>Take a photograph</b><small>Frame the room · V</small></span><Camera size={17}/></button>}
        {list&&allowed.filter(s=>s.key!=='balance'&&special(s)).map(s=><button key={s.key} class="indoor-action" onClick={()=>useSpot(s)}><span><b>{s.title}</b><small>{special(s)}</small></span><ChevronRight size={18}/></button>)}
        {list&&allowed.filter(s=>asInstrument(s.ids[0])).map(s=><button key={s.key} class="indoor-action" onClick={()=>useSpot(s)}><span><b>{s.title}</b><small>Play and record</small></span><Music2 size={17}/></button>)}
        {list&&pick('saturday:prep')&&<button class="indoor-action" onClick={()=>doIt(pick('saturday:prep')!)}>{pick('saturday:prep')!.label}<ChevronRight size={18}/></button>}
        {list&&props.adjacent&&<button class="indoor-action" onClick={props.adjacent.use}>{props.adjacent.label}<DoorOpen size={18}/></button>}
        {list&&mode==='van'&&<button class="indoor-action" onClick={props.drive}>Get behind the wheel<ChevronRight size={18}/></button>}
        {list&&extra.length>0&&<div class="room-visitors">
          {extra.map(p=><button key={p.id} onClick={()=>props.more(p.id)}><Avatar id={p.id} size={31}/>{p.name}</button>)}
        </div>}
      </section>
    </div>}
  </div>
}
