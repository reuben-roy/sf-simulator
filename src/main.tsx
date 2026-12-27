import { RenderSetting } from './RenderSetting'
import {WeddingCall,WeddingLink,TheInvitation} from './WeddingCall'
import {atWedding,weddingParty,burst,doors,lastSong,saturdayRun} from './saturday'
import {Keepsake} from './Keepsake'
import {earlierPictures} from './negatives'
import Sign from './Sign'
import CableRide from './CableRide'
import Departure from './Departure'
import {stations,stopAt,type Service} from './rail'
import {cableTrips} from './world'
import {CarFront,TramFront, Play} from 'lucide-preact'
import {incident,settleClaim} from './claims'
import { validPosition,rideAction,rateLabel } from './journey'
import type {Transport} from './driving'
import { render, type ComponentChildren } from 'preact'
import { useState, useLayoutEffect, useRef, useMemo } from 'preact/hooks'
import {
  ArrowRight,
  ChevronLeft,
  UsersRound,
  MapPin,
  Shuffle,
  Search,
  Wallet,
  Sun,
  Moon,
  Backpack,
  House,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  X,
  BookOpen,
  Map as MapIcon,
  MessageCircle,
  Menu,
  ArrowUpRight,
  Download,
  Upload,
  Trash2,
  Sunrise,
  Heart,
  Maximize2,
  Volume2,
  VolumeX,
  Footprints,
} from 'lucide-preact'
import { people, person, type Person } from './people'
import { place, work, same, destinations, close, roadside, type Place } from './places'
import {
  maxSteps,
  replay,
  day,
  tod,
  days,
  clock,
  dollars,
  duration,
  player,
  calendar,
  here,
  atHome,
  base,
  atWork,
  company,
  whereabouts,
  cityEvent,
  availableStory,
  localSpot,
  opportunities,
  arrivals,
  conversation,
  disabled as baseDisabled,relief,
  execute,
  bond,
  friends,
  upcoming,
  mails,
  type World,
  type Log,
  type Act,
  type Run,
} from './world'
import {
  readShelf,edition,lastPlayed,storeLast,continueLife,
  checkpoint,
  put,
  removeSlot,
  newKey,
  download,
  decode,
  type Slot,
} from './saves'
import { morningRun,harknessRun,windowRun,sunbreakRun,apartmentRun,greenRun } from './morning'
import { meeting } from './encounters'
import { pending } from './crossings'
import { invitationsFor } from './circles'
import { Avatar } from './Avatar'
import {stationByCode,type Station} from './fuel'
import {Pump} from './Pump'
import {HallDirectory} from './HallDirectory'
import {isStall} from './food-fronts'
import CityMap from './CityMap'
import Street from './Street'
import { createStreetSound } from './sound'
import { type Conditions } from './weather'
import { buildings } from './buildings'
import './style.css'
import './play.css'
import {TapePlayer,MusicPage} from './Session'
import {Postcard} from './PaintingTable'
import {BakersMark} from './BakeBread'
import {LatteCard} from './Latte'
import {milkSlip} from './milk'
import {PocketBook} from './BookClub'
import {spine} from './chapbooks'
import {recipeFor} from './bakebook'
import {sheetMusic,songbook,sheetBass} from './last-dance'
import {FilmStill} from './FilmViewer'
import Room from './Room'
import type {ThroughWindow} from './rooms'
import {roomKind,hasInterior as furnished} from './room-kit'
import {KiteGame} from './KiteGame'
import {launch,type Flight} from './flight'
import {borrow,type Scope} from './optics'
import {Binoculars} from './Binoculars'
import {DogRaces} from './DogRaces'
import {callRace,dogRace,packToss,type Challenge} from './fetch'
import {fieldPass,kiteAct,coveAct,arcadePass} from './world'
import {arcadeAct,toys,prizeName,nameplate,nextVisit} from './claw'
import {PocketPrize} from './Curio'
import {BirthdayColors} from './Polish'
import {keepsake as deePhoto} from './sisters'
import {Pottery,PotteryCard,forWheel} from './ThrowBowl'
import {ticket,vesselName} from './pottery'
import {PennyPalace} from './PennyPalace'
import './marquee.css'
import {Breakaway,BreakawayLink} from './breakaway/Breakaway'
import './breakaway/overlay.css'
import './structures/aftermath.css'
import {inAftermath} from './structures/ledger'
import {firstDrop} from './structures/access'
import {damage,readAftermath,type Incident} from './structures/city'
import {nearest as nearestRoad,along as roadPoint,onLand as isLand} from './terrain'
import {HardHat,ArrowLeft} from 'lucide-preact'
import {Instructions} from './Instructions'
import {counterActions} from './neighborhood-counter'
import type {ShopDoor} from './pathways'
import {Keyboard} from 'lucide-preact'
import {FastLinks,TripButton,quickThumb} from './QuickTravel'
import FindAddress, {useMatches} from './FindAddress'
import {type Listing,destinationQuery} from './directory'
import {project as streetPoint,unproject as streetLocation} from './terrain'
import {crossBay} from './routes'
import {positionOnMap,mapStop,travelOptions,fastTrip,mapPoint,listedPlace,type FastTrip} from './fast-travel'

const stamp = (t: number) => days[day(t) % 7].slice(0, 3) + ' · ' + clock(t)
const week = (t: number) => Math.floor(day(t) / 7) + 1
const tabs = [
  ['Today', Sun],
  ['City', MapIcon],
  ['Phone', MessageCircle],
  ['Plans', CalendarDays],
  ['Bag', Backpack],
  ['Journal', BookOpen],
] as const
type Tab = (typeof tabs)[number][0]
function Brand() {
  return (
    <span class="brand">
      Meanwhile, <i>SF</i>
      <b>.</b>
    </span>
  )
}
function Scenic({
  art,
  children,
}: {
  art: number
  children?: ComponentChildren
}) {
  return (
    <div class="scenic">
      <div
        class={'drawing' + (art >= 9 ? ' homes' : '')}
        style={{
          backgroundPosition:
            (art % 3) * 50 + '% ' + Math.floor((art % 9) / 3) * 50 + '%',
        }}
      />
      {children}
    </div>
  )
}
function FaceRow({ ids }: { ids: number[] }) {
  return (
    <span class="faces">
      {ids.slice(0, 4).map((n) => (
        <Avatar key={n} id={n} size={29} />
      ))}
    </span>
  )
}
function SearchBox({
  value,
  change,
  placeholder,
}: {
  value: string
  change: (v: string) => void
  placeholder: string
}) {
  return (
    <label class="search">
      <Search size={17} />
      <input
        type="search"
        placeholder={placeholder}
        aria-label={placeholder}
        value={value}
        onInput={(e) => change(e.currentTarget.value)}
      />
    </label>
  )
}
const featured = [
  2, 19, 3, 25, 13, 27, 15, 9, 18, 26, 1, 22, 42, 7, 6, 16, 21, 37,
]
const castOrder = [
  ...featured,
  ...people.filter((p) => !featured.includes(p.id)).map((p) => p.id),
]
function SelectLife({
  saturday,
  ride,
  start,
  menu,
  latest,
  resume,
}: {
  saturday: (id:number)=>void
  ride: () => void
  start: (id: number) => void
  menu: () => void
  latest?: Slot
  resume: () => void
}) {
  const [sat,invite]=useState(false)
  const [show, setShow] = useState(false),
    [q, setQ] = useState(''),
    [offset, setOffset] = useState(0)
  const [filter, setFilter] = useState('All')
  const options = [
    'All',
    'Under $500',
    'Self-employed',
    'Public figures',
    'Community',
    'Over $5,000',
  ]
  const groups = [
    [1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 12, 18, 19, 23, 29, 36, 42],
    [13, 14, 15, 16, 17, 37, 42],
    [25, 26, 27, 28, 29, 30, 31, 32, 37, 39, 40],
  ]
  const matches = (p: Person) =>
    [p.name, p.job, p.place, p.hood, p.skills.join(' '), p.intro]
      .join(' ')
      .toLowerCase()
      .includes(q.trim().toLowerCase()) &&
    (filter === 'All' ||
      (filter === options[1]
        ? p.cash < 500
        : filter === options[5]
          ? p.cash > 5000
          : groups[options.indexOf(filter) - 2].includes(p.id)))
  const cards = show
    ? castOrder.map(person).filter(matches)
    : castOrder.slice(offset, offset + 3).map(person)
  if(!show)return <main class="marquee">
    <Departure paused={sat}/>
    {sat&&<TheInvitation play={saturday} back={()=>invite(false)}/>}
    <div class="gilt" />
    <header class="title-bar">
      <div class="stamp"><Sunrise size={21} strokeWidth={1.35}/> San Francisco <span/> Monday</div>
      <button class="program" onClick={menu}><Menu size={17}/> Menu</button>
    </header>
    <section class="premiere">
      <h1>Meanwhile,<br/><i>SF<span>.</span></i></h1>
      <div class="title-actions">
        {latest&&<button class="rejoin" onClick={resume}>
          <Avatar size={34} id={latest.lead}/>Continue as {person(latest.lead).name}<ArrowRight size={18}/>
        </button>}
        <button class={'ride-now'+(latest?' alt':'')} onClick={ride}>
          <TramFront size={20}/>Ride with Zia<ArrowRight size={18}/>
        </button>
        <button class="ride-now alt" onClick={()=>invite(true)}><MessageCircle size={18}/>Play Saturday<ArrowRight size={18}/></button>
      </div>
    </section>
    <section class="opening">
      <div class="who">
        <h2>Whose day will you live?</h2>
        <div/>
        <button onClick={()=>setOffset((offset+3)%42)}><Shuffle size={16}/>Shuffle</button>
        <button onClick={()=>{setShow(true);window.scrollTo(0,0)}}>Browse all 42 <ChevronRight size={16}/></button>
      </div>
      <div class="select-role">
        {cards.map(p=><button key={p.id} class="role" onClick={()=>start(p.id)} aria-label={'Play as '+p.name}>
          <Avatar id={p.id} size={69}/>
          <span class="role-name"><b>{p.name}</b>
            <span>{p.job} <span> · </span> {dollars(p.cash)}</span>
            <small>{p.id===2?'Find your first customer.':p.id===19?'Trade a new sign for a dry place to paint.':p.id===3?'Get a reference without losing a friend.':p.desire}</small>
          </span>
          <span class="start-arrow"><Play size={14} fill="currentColor"/></span>
        </button>)}
      </div>
    </section>
  </main>
  return (
    <div class="start directory">
      <section class="hero small">
        <button class="pill settings" onClick={menu}>
          <Menu size={19} /> Menu
        </button>
        <div class="wrap">
          <button onClick={()=>setShow(false)} aria-label="Back to title"><h1><Brand /></h1></button>
        </div>
      </section>
      <main class="wrap choose">
        <div class="row title">
          <h2>All residents</h2>
          <button class="pill" onClick={()=>start(1+Math.floor(Math.random()*42))}><Shuffle size={16}/>Random life</button>
          <button class="pill solid" onClick={()=>{setShow(false);window.scrollTo(0,0)}}>Back<ChevronRight size={16}/></button>
        </div>
        {show && (
          <div class="filter">
            <SearchBox
              placeholder="Name, job or neighborhood"
              value={q}
              change={setQ}
            />
            <select
              aria-label="Filter residents"
              value={filter}
              onChange={(e) => setFilter(e.currentTarget.value)}
            >
              {options.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        )}
        <div class="cast">
          {cards.map((p) => (
            <button
              key={p.id}
              class="resident"
              aria-label={'Play as ' + p.name}
              onClick={() => start(p.id)}
            >
              <div class="row start-id">
                <Avatar id={p.id} size={84} />
                <div>
                  <h3>
                    {p.name} <small>{p.age}</small>
                  </h3>
                  <strong>{p.job}</strong>
                  <span class="location">
                    <MapPin size={14} />
                    {p.hood}
                  </span>
                </div>
              </div>
              <p>
                {p.id === 2
                  ? 'A club owner wants to be your first customer. You have $184 and until Sunday to prove the idea works.'
                  : p.id === 19
                    ? 'Another night in the Panhandle. Your brushes are damp, your phone is dying, and the grocer needs a sign.'
                    : p.intro}
              </p>
              <div class="row foot">
                <Wallet size={17} />
                <b>{dollars(p.cash)}</b>
                <span>on hand</span>
                <span class="play">
                  Play <ArrowRight size={18} />
                </span>
              </div>
            </button>
          ))}
        </div>
        {!cards.length && (
          <p>No residents match. Try a neighborhood or clear the filter.</p>
        )}
        <footer class="row">
          <span>42 lives in a 3D San Francisco</span>
          <button onClick={menu}>Saves & credits</button>
        </footer>
      </main>
    </div>
  )
}
function hasInterior(w:World,venue:boolean){
  return !damage?.has(here(w))&&furnished(w,venue)
}
function disabled(w:World,a:Act){
  return damage?.blocks(a,here(w),atHome(w),atWork(w))||baseDisabled(w,a)
}
function approach(call:Incident){
  let at=damage!.approach(call)
  if(!isLand(...at)){
    const {road,t}=nearestRoad(...call.at)
    at=roadPoint(road,t,road.width+1.58)
    if(!isLand(...at))at=roadPoint(road,t)
  }
  return at
}
function Game() {
  const [initial] = useState(readShelf)
  const [saves, setSaves] = useState(initial.saves)
  const [notice, setNotice] = useState(initial.alert)
  const [world, setWorld] = useState<World | null>(null)
  const [active, setActive] = useState('')
  const [tab, setTab] = useState<Tab>('Today')
  const [arrival,setArrival]=useState(0)
  const [outsideReady,setOutsideReady]=useState(false)
  const requestedMap=useRef(new URLSearchParams(location.search).get('to')?.trim())
  const freeze=useRef<()=>void>()
  const [focus, setFocus] = useState<string | null>(null)
  const [contact, setContact] = useState(0)
  const [menu, setMenu] = useState(false)
  const [instructions,showInstructions]=useState(false)
  const [hall,setHall]=useState<ShopDoor|null>(null)
  const [pump,setPump]=useState<{station:Station;available:boolean}|null>(null)
  const [service,setService]=useState<Service|null>(null)
  const [guide, setGuide] = useState('')
  const [departure,dispatch]=useState<{mode:Transport,stamp:number,stop?:boolean,chase?:boolean}|null>(null)
  const [wide, setWide] = useState(true),
    [flat, setFlat] = useState(false)
  const [conversing, converse] = useState(false)
  const [refocus, resetView] = useState(0)
  const [painting,paint]=useState(false)
  const [chase,setChase]=useState<Challenge|null>(null)
  const [scope,watch]=useState<Scope|null>(null)
  const [spa,polish]=useState<Act|'view'|null>(null)
  const [clay,setClay]=useState<Act|null>(null)
  const [palace,showPalace]=useState<'day'|'rina'|'practice'|null>(null)
  const [flight,flyKite]=useState<Flight|null>(null)
  const [expanded, setExpanded] = useState(false)
  const [currentRide,ridingNow]=useState<'foot'|Transport>('foot')
  const enRoute=!flat&&currentRide!=='foot'
  const [startAt,startActivity]=useState('')
  const [venue,visit]=useState(false)
  const [shop,stopIn]=useState<ShopDoor|null>(null)
  useLayoutEffect(()=>{if(!expanded){visit(false);stopIn(null);startActivity('')}},[expanded])
  const [roomFailed,unavailable]=useState(false)
  const windowView=useRef<ThroughWindow>()
  const walkIn=!!world&&!enRoute&&!flat&&!roomFailed&&(!!shop||hasInterior(world,venue))
  const [sound, setSound] = useState<ReturnType<
    typeof createStreetSound
  > | null>(null)
  const [weather,setWeather]=useState<Conditions>(0)
  const [radio,setRadio]=useState(false)
  const [muted,mute]=useState(()=>{
    try{return localStorage.getItem('sf.sound')==='off'}catch{return false}
  })
  useLayoutEffect(() => () => sound?.destroy(), [sound])
  useLayoutEffect(() => {
    sound?.pause(!world || instructions || flat || menu || (expanded?!walkIn:!wide) || painting)
  }, [sound, world, flat, menu, instructions,expanded, wide, painting,walkIn])
  function turnOn(){
    try {
      const engine=createStreetSound(()=>{
        setNotice('The street recording could not load. You can still play with sound off.')
        setSound(current=>current===engine?null:current)
      })
      setSound(engine)
    } catch {
      setNotice('Street sounds are unavailable in this browser.')
    }
  }
  function toggleSound() {
    const off=world?!!sound:!muted
    if (off) setSound(null)
    else if(world)turnOn()
    mute(off)
    try{localStorage.setItem('sf.sound',off?'off':'on')}catch{}
  }
  function toggleRadio(){
    if(!sound)toggleSound()
    setRadio(!radio||!sound)
  }
  const audible=world?!!sound:!muted
  const callDialog=useRef<HTMLDialogElement>(null)
  const [call,dial]=useState(false)
  const sceneDialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (expanded) sceneDialog.current?.showModal()
    else sceneDialog.current?.close()
  }, [expanded,walkIn])
  useLayoutEffect(()=>{
    const d=callDialog.current
    if(call&&d){
      if(d.open)d.close()
      d.showModal()
    }else d?.close()
  },[call,expanded,walkIn])
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<Log | null>(null)
  const [confirmDelete, setConfirmDelete] = useState('')
  const dialog = useRef<HTMLDialogElement>(null),
    panel = useRef<HTMLDivElement>(null)
  const guideOrigin = useRef('')
  const slot = saves.find((s) => s.key === active)
  function save(w: World, run: Run, key = newKey()) {
    const { entry, warning } = put(
      {
        key,
        label: person(w.lead).name,
        lead: w.lead,
        time: w.now,
        updated: Date.now(),
        run,
        revision: newKey(),
      },
      saves.find((s) => s.key === key),
    )
    setSaves([entry, ...saves.filter((s) => s.key !== entry.key)])
    if (warning) setNotice(warning)
    if (!world || active !== entry.key || here(w).key !== guideOrigin.current)
      setGuide('')
    guideOrigin.current = here(w).key
    setActive(entry.key)
    storeLast(entry.key)
    setWorld({ ...w })
  }
  function go(t: Tab, spot: string | null = null, o = 0) {
    if(wide&&!flat)freeze.current?.()
    converse(false)
    setWide(false)
    setFocus(spot)
    setQuery('')
    setContact(o)
    setTab(t)
    setResult(null)
    if (panel.current) panel.current.scrollTop = 0
  }
  function roam(home = false) {
    go('Today')
    if (!flat) setWide(true)
    if (home) resetView((n) => n + 1)
  }
  useLayoutEffect(()=>{
    if(tab!=='Phone'||!contact||!world)return
    const note=world.texts.findLast(t=>t.from===contact&&t.to===world.lead)
    if(note?.photo&&note.index===world.step-1){
      const prints=panel.current?.querySelectorAll('.bubble .small-print')
      prints?.[prints.length-1]?.scrollIntoView({block:'center'})
    }
  },[contact,tab,world?.step,world?.lead])
  function begin(run: Run, key?: string, automatic=false) {
    try {
      const w = replay(run)
      if(!sound&&!muted&&!flat&&!automatic)turnOn()
      setRadio(false)
      setWeather(0)
      setService(null)
      if(automatic&&key){
        setActive(key)
        setWorld(w)
        storeLast(key)
        guideOrigin.current=here(w).key
      }else save(w, run, key)
      dispatch(null)
      ridingNow('foot')
      visit(false)
      if(validPosition(run.street,w))setGuide(run.street.route)
      setMenu(false)
      roam(true)
      const reply=pending(w)
      const saturday=run.steps.at(-1)?.startsWith('saturday:')||run.steps.at(-1)?.startsWith('turn:')&&/^(saturday|trays|duet):/.test(run.steps.at(-2)??'')
      const incoming=!!saturday&&!!w.wedding&&atWedding(w)
      dial(incoming)
      if(incoming){
        if(!flat&&!roomFailed&&hasInterior(w,true)){startActivity('');visit(true);setExpanded(true)}
      }else if(reply?.place&&reply.index+1===w.step&&!flat&&!roomFailed&&localSpot(here(w))?.key===reply.place&&hasInterior(w,true)&&(reply.object||company(w).some(x=>x.id===reply.from))){
        startActivity(reply.object??'');visit(true);setExpanded(true)
      }else if(reply)converse(true)
      window.scrollTo(0, 0)
    } catch {
      setNotice('Couldn’t open this timeline. The original save is unchanged.')
    }
  }
  useLayoutEffect(()=>{
    const query=new URLSearchParams(location.search)
    const from=query.get('continue')
    const selection=(from||query.get('as'))?.trim().toLowerCase()
    if(query.has('choose'))return
    const checkpoints:Record<string,string>={
      '05-counter':'harkness','09-windows':'windows','10-sunbreak':'sunbreak','15-apartments':'apartments','16-green':'green',
      '17-embarcadero':'sunbreak',
    }
    const scene=query.get('scene')||checkpoints[edition]
    const market=scene==='market'&&!damage&&!flat&&!selection
    const example=selection?undefined:
      market?{first:19,steps:['travel:grove:bus']}:
      scene==='harkness'?harknessRun():
      scene==='windows'?windowRun():
      scene==='apartments'?apartmentRun():
      scene==='green'?greenRun():
      scene==='sunbreak'?sunbreakRun(query.get('view')==='cockpit'):undefined
    const morning=!example&&!selection&&(!edition||document.documentElement.dataset.seat==='29')
    const lead=selection?people.find(p=>p.name.toLowerCase()===selection||String(p.id)===selection)?.id:example?.first??(morning?29:Number(document.documentElement.dataset.seat))
    if(!lead)return
    const prior=example?initial.saves.find(s=>s.run.first===example.first&&(!market||s.run.steps.length===1)&&example.steps.every((step,i)=>s.run.steps[i]===step)):from?continueLife(lead,initial.saves):selection?initial.saves.find(s=>s.run.first===lead):lastPlayed(initial.saves)
    if(damage?.focus&&query.get('visit')==='latest'){
      const incident=damage.focus
      const [x,z]=approach(incident)
      const place=roadside([x,z]),yaw=Math.atan2(incident.at[0]-x,incident.at[1]-z)
      const first=prior?replay(prior.run).lead:lead
      const url=new URL(location.href)
      url.searchParams.delete('visit')
      history.replaceState(history.state,'',url)
      if(isLand(x,z)){
        const street={lead:first,step:1,place,x,z,yaw,mode:'foot' as const,eyes:false,route:'',metre:0}
        begin({first,steps:['visit:'+place],street},undefined,true)
        return
      }
    }
    if(prior){
      begin(prior.run,prior.key,true)
      if(!prior.key)setNotice('Copied this life into the new build. Your previous checkpoint is unchanged.')
    }
    else if(from){
      setNotice('No save for this resident in this browser. Open the same address you played on or import a save from Menu.')
      return
    }
    else if(example)begin(example,undefined,true)
    else if(morning)begin(morningRun(query.get('view')==='cockpit'),undefined,true)
    else{
      begin({first:lead,steps:[]},undefined,true)
      dispatch({stamp:1,mode:'car',chase:query.get('view')!=='cockpit'})
    }
    if(market){visit(true);setExpanded(true)}
    if(example&&(scene==='sunbreak'||scene==='apartments'||scene==='green'))setWeather(5)
    if(muted)return
    const stop=new AbortController()
    const wake=(e:Event)=>{
      const target=e.target as HTMLElement
      const code=e.type==='keydown'?(e as KeyboardEvent).code:''
      if(code!=='KeyK'&&!target?.closest?.('.audio-toggle')){
        // A cold AudioContext can block a first map gesture for hundreds
        // of milliseconds. Wake on a street gesture once play resumes.
        if(code==='KeyM'||code==='Digit2'||target?.closest?.('[aria-keyshortcuts~=M]')||document.querySelector('.atlas'))return
        turnOn()
      }
      stop.abort()
    }
    document.addEventListener('pointerdown',wake,{signal:stop.signal,capture:true})
    document.addEventListener('keydown',wake,{signal:stop.signal,capture:true})
    return ()=>stop.abort()
  },[])
  function remove(s: Slot) {
    if (s.key !== confirmDelete) {
      setConfirmDelete(s.key)
      return
    }
    const copy = saves.filter((x) => x.key !== s.key)
    if (removeSlot(s)) setSaves(copy)
    else {
      setMenu(false)
      setNotice(
        'This save has changed. Reload the game to see the latest copy.',
      )
    }
    setConfirmDelete('')
  }
  useLayoutEffect(() => {
    if (menu) {
      dialog.current?.showModal()
    } else {
      dialog.current?.close()
      setConfirmDelete('')
    }
  }, [menu])
  useLayoutEffect(() => {
    const key = (e: KeyboardEvent) => {
      if(hall||pump||instructions||e.defaultPrevented||e.isComposing)return
      const typing=(e.target as Element)?.closest?.('input,textarea,select,[contenteditable=true]')
      if(world&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!painting&&!service&&!chase&&!flight&&!scope&&!palace&&!clay&&!spa&&!call&&!document.querySelector('dialog.invitation[open]')){
        if(e.code==='KeyI'||e.key==='?'){
          if(expanded&&document.querySelector('.room-view[data-controls=busy]'))return
          e.preventDefault()
          if(!e.repeat)showInstructions(true)
          return
        }
        if(!menu&&!expanded&&!conversing&&(e.code==='KeyM'||/^Digit[1-6]$/.test(e.code))){
          e.preventDefault()
          if(e.repeat)return
          const next=e.code==='KeyM'?'City':tabs[Number(e.code.at(-1))-1][0]
          if(!wide&&tab===next&&!flat)roam()
          else go(next)
          return
        }
      }
      if (e.code==='KeyK'&&world&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target as Element)?.tagName)){
        toggleSound()
        e.preventDefault()
        return
      }
      if (e.repeat||e.key !== 'Escape'||service||chase||flight||scope||palace||clay||spa||call||document.querySelector('dialog.invitation[open]')) return
      if(painting){e.preventDefault();paint(false);return}
      if (menu || expanded) {
        e.preventDefault()
        setExpanded(false)
        setMenu(false)
        return
      }
      if (conversing) converse(false)
      else if (result) setResult(null)
      else if (!wide) roam()
      else {
        e.preventDefault()
        setMenu(true)
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [hall,pump,menu, instructions,tab,result, expanded, conversing, wide, flat,service,painting,sound,world,muted,chase,flight,scope,call,palace,clay,spa])
  const openMenu = () => setMenu(true)
  const overlay = (
    <>
      {notice && (
        <aside class="notice" role="alert">
          {notice}
          <button onClick={() => setNotice('')} aria-label="Dismiss">
            <X size={16} />
          </button>
        </aside>
      )}
      <dialog
        ref={dialog}
        onCancel={() => setMenu(false)}
        aria-label="Game menu"
      >
        <div class="row title">
          <h2>Game menu</h2>
          <button class="ico" onClick={() => setMenu(false)} aria-label="Close">
            <X />
          </button>
        </div>
        {world && (
          <button
            class="primary full"
            onClick={() => {
              setWorld(null)
              setMenu(false)
              setActive('')
              window.scrollTo(0, 0)
            }}
          >
            <UsersRound /> Choose another life
          </button>
        )}
        {!flat&&<BreakawayLink save={()=>freeze.current?.()}/>}
        {damage&&<a class="quiet" href="?scene=life" onClick={()=>freeze.current?.()}><ArrowLeft/> Return to the regular city</a>}
        {!flat && (
          <button
            class="quiet"
            aria-pressed={audible}
            aria-label="Street sounds"
            onClick={toggleSound}
          >
            {audible ? <Volume2 size={18} /> : <VolumeX size={18} />}
            Street sounds · {audible ? 'On' : 'Off'}
          </button>
        )}
        {world&&!flat&&<RenderSetting/>}
        {world&&<button class="quiet" onClick={()=>showInstructions(true)}><Keyboard size={18}/> Instructions &amp; camera <kbd>I</kbd></button>}
        {world&&!flat&&<button class="quiet" onClick={()=>begin(morningRun())}><CarFront size={18}/> New morning on California Street</button>}
        {world&&!flat&&<button class="quiet" onClick={()=>{begin(sunbreakRun());setWeather(5)}}><CarFront size={18}/> Drive the Embarcadero after rain</button>}
        <h4>Saved timelines</h4>
        <p class="fine">
          Your choices save in this browser. Download a copy before switching
          devices or moving this file.
        </p>
        {saves.map((s) => (
          <div class="row save" key={s.key}>
            <Avatar id={s.lead} size={38} />
            <button class="resume-link" onClick={() => begin(s.run, s.key)}>
              <b>
                {person(s.lead).name}
                {s.key === active ? ' · Here' : ''}
              </b>
              <small>
                Week {week(s.time)} · {stamp(s.time)} · {s.run.steps.length}{' '}
                moves
              </small>
            </button>
            <button
              class="ico"
              aria-label={'Download ' + s.label}
              onClick={() => download(s.run)}
            >
              <Download size={18} />
            </button>
            {s.key !== active && (
              <button
                class="ico"
                aria-label={'Delete ' + s.label}
                onClick={() => remove(s)}
              >
                {s.key === confirmDelete ? 'Delete?' : <Trash2 size={17} />}
              </button>
            )}
          </div>
        ))}
        <label class="import">
          <Upload size={18} /> Import a save
          <input
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const input = e.currentTarget
              const file = input.files?.[0]
              input.value = ''
              if (!file) return
              try {
                if (file.size > 1500000) throw Error()
                const restored = decode(await file.text())
                save(restored.world, restored.run)
                roam(true)
                if (pending(restored.world)) converse(true)
                setMenu(false)
              } catch {
                setMenu(false)
                setNotice('Invalid save file. No changes made.')
              }
            }}
          />
        </label>
        <details>
          <summary>How to play</summary>
          <p>
            Press M or tap the minimap. Type a street, address or business,
            or tap the map to drop a pin. Pick directions to make the trip
            yourself or use Quick travel. Press I for controls. Walk with WASD
            or the arrow keys, hold Shift to run, or tap the ground. Drag to
            look. Press E near someone or something to interact. R takes you
            back to your last destination. Walking around the block is free.
            Choosing an action or arriving at a new destination passes time.
            Earn your shift pay at work and come home to
            sleep. Share meals or rest when your meters run low. Check Phone for
            introductions and Plans for events. In Journal, follow a crossing
            into someone else’s life without losing your original save.
          </p>
        </details>
        <details>
          <summary>About the city</summary>
          <p>
            Fictional residents and finances on a map from the{' '}
            <a href="https://data.sfgov.org/" target="_blank" rel="noreferrer">
              City and County of San Francisco
            </a>
            . Streets guide all routes. Durations, stops and traffic are
            simulated. Muni uses a simplified $3 fare with transfers. All
            locations are illustrative.
          </p>
          <p>
            The map uses <a href="https://data.sf.gov/d/3mea-di5p" target="_blank" rel="noreferrer">DataSF addresses</a>
            {' '}and <a href="https://data.sf.gov/d/g8m3-pdis" target="_blank" rel="noreferrer">registered business locations</a>
            {' '}from December 2026. Pins use the nearest available sidewalk.
            A registration doesn’t guarantee a shop is still open. The buildings,
            interiors, menus and prices are fictional.
          </p>
          <p>
            3D streets use city building footprints, simplified facades and
            Mapzen terrain tiles. United States 3DEP and global GMTED2010 and
            SRTM terrain data courtesy of the U.S. Geological Survey. Global
            ETOPO1 terrain data from NOAA. Original illustrations produced with
            ImageGen. Type in Fraunces and DM Sans. Icons by Lucide.
          </p>
          <p>
            Street vehicles adapted from stock models by Comrade1280, Daniel Zhabotinsky,
            and Antonis_zks, via <a href="https://github.com/asadbekdev/ride-around-sf/blob/main/public/credits.json" target="_blank" rel="noreferrer">Ride Around SF</a>.
            {' '}<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>.
            New paint, wheels, materials, plates and handling. Full credits below.
          </p>
          <details>
            <summary>Vehicle artists and software licenses</summary>
            <pre>
              {
                (document.getElementById('licenses') as HTMLTemplateElement)
                  ?.content?.textContent
              }
            </pre>
          </details>
        </details>
      </dialog>
    </>
  )
  useLayoutEffect(()=>{
    const q=requestedMap.current
    if(!q||!world||!slot||(!flat&&!outsideReady)||expanded)return
    requestedMap.current=''
    const actual=positionOnMap(world,slot.run.street)
    const entry=destinationQuery(q,streetPoint(actual.xy))
    const target=entry?listedPlace(entry):undefined
    go('City',target?.key)
    if(!target)setQuery(q)
    try{
      const address=new URL(location.href)
      address.searchParams.delete('to')
      history.replaceState(history.state,'',address)
    }catch{}
  },[outsideReady,world,flat,expanded,slot])
  const pose=slot?.run.street
  const actual=useMemo(()=>world&&tab==='City'&&!flat?positionOnMap(world,pose):undefined,[world,pose,tab,flat])
  const directory=useMatches(world&&tab==='City'?actual??here(world):undefined,query)
  const preview=useMemo(()=>world&&tab==='City'&&focus&&!flat?fastTrip(world,place(focus),pose):undefined,[world,pose,tab,focus,flat])
  if (!world || !slot)
    return (
      <>
        <SelectLife
          menu={openMenu}
          saturday={(id)=>begin(saturdayRun(id))}
          ride={()=>{
            begin({first:15,steps:['travel:powell:walk']})
            if(!flat)setService({from:stopAt('powell')!,to:stopAt('drumm')!})
          }}
          latest={saves[0]}
          resume={() => begin(saves[0].run, saves[0].key)}
          start={(id) => begin({ first: id, steps: [] })}
        />
        {overlay}
      </>
    )
  const w = world,
    id = w.lead,
    l = player(w),
    p = person(id),
    loc = here(w),
    home = base(w),
    job = work(id),
    d = day(w.now)
  const nearby = company(w),
    site = localSpot(loc),
    acts = opportunities(w).filter(a=>!(a.group==='event'&&a.id.startsWith('event'+burst+'-')&&weddingParty.includes(id))),
    story = availableStory(w),
    event = cityEvent(w)
  const encounter = meeting(w)
  const pendingNote = pending(w)
  const group = (g: string) => acts.filter((a) => a.group === g)
  const inStory=(atWedding(w)&&weddingParty.includes(id)||group('wedding').length>0)&&!enRoute
  const invitationLink=inStory?<WeddingLink open={()=>{setResult(null);dial(true)}}/>:null
  const texts = mails(w)
  const news = texts.some((t) => t.to === id && t.due !== undefined)
  const travel = (s: Place) =>
    same(loc.xy, s.xy) ? go('Today') : go('City', s.key)
  const chat = (n: number) => go('Phone', null, n)
  function lookAcross(){
    if(here(w).key!=='pier'||enRoute)return
    setExpanded(false);roam(true);watch(borrow(player(w).marks.wave!==undefined))
  }
  function beginRace(){
    if(enRoute)return
    if(here(w).key!=='field'){travel(place('field'));return}
    const a=fieldPass(w)
    const reason=a&&disabled(w,a)
    if(reason){setNotice(reason);return}
    setExpanded(false);roam(true);setChase(dogRace(w,a))
  }
  function beginKite(){
    if(here(w).key!=='shore'||enRoute)return
    setExpanded(false);roam(true);flyKite(launch())
  }
  function startClaw(routine=false){
    if(enRoute||flat)return
    const a=arcadePass(w,routine)
    const reason=a&&disabled(w,a)
    if(reason){setNotice(reason);return}
    setExpanded(false)
    roam()
    showPalace(a?routine?'rina':'day':'practice')
  }
  function take(a: Act,arrived=false,entry?:'door'|FastTrip) {
    const closed=damage?.blocks(a,here(w),atHome(w),atWork(w))
    if(closed){setNotice(closed);return}
    if(enRoute&&a.group!=='road'&&a.group!=='incident'){setNotice('Finish your trip first.');return}
    if(!arrived&&!flat&&!roomFailed&&!expanded){
      const start={localmission:'set',localferry:'slips',localbread:'dough',localgrove:'boxes'}[a.id]
      if(start){roam();visit(true);startActivity(start);setExpanded(true);return}
    }
    if(!arrived&&!flat&&(id===1&&a.id==='routine'||a.id==='field-race')){beginRace();return}
    if(!arrived&&!flat&&id===2&&a.id==='routine'){
      if(disabled(w,a))return
      roam();polish(a);return
    }
    if(!arrived&&!flat&&forWheel(w,a)){
      if(disabled(w,a))return
      roam();setClay(a);return
    }
    if(!arrived&&!flat&&(a.id==='localyard'||a.id==='street:claw'||a.id==='routine'&&id===17)){startClaw(a.id==='routine');return}
    if(a.id==='localpier'&&!arrived&&!flat){lookAcross();return}
    if(a.id==='localshore'&&!arrived&&!flat){beginKite();return}
    if(a.group==='cable'&&!arrived&&!flat){
      const reason=disabled(w,a)
      if(reason){setNotice(reason);return}
      const from=stopAt(loc.key),to=stopAt(a.id.split(':')[1])
      if(from&&to){
        setGuide('')
        roam()
        setService({from,to})
      }
      return
    }
    if (w.step >= maxSteps) {
      setNotice(
        'This timeline has reached 15,000 moves. Save a copy or begin another life.',
      )
      return
    }
    try {
      execute(w, a.id)
      const run:Run = { first: slot!.run.first, steps: [...slot!.run.steps, a.id] }
      if(slot!.run.pictures)run.pictures=slot!.run.pictures
      if(a.picture&&a.id.startsWith('photo:'))run.pictures=[...(run.pictures??[]),{step:w.step,image:a.picture}]
      const pose=slot!.run.street
      if(pose&&pose.lead===w.lead){
        if(pose.place===here(w).key&&a.group!=='travel')run.street={...pose,step:w.step}
        else if(entry==='door'||a.group==='road'&&here(w).key.startsWith('street~')&&
          close(streetLocation(pose.x,pose.z),here(w).xy)<.022)run.street={...pose,place:here(w).key,route:'',step:w.step}
      }
      if(entry&&entry!=='door'){
        run.street=entry.arrival
        save(w,run,slot!.key)
        setGuide('')
        dispatch(null)
        ridingNow(entry.arrival?.mode??'foot')
        setArrival(value=>value+1)
        roam()
        return
      }
      save(w, run, slot!.key)
      if(a.group==='incident')return
      if (
        a.group === 'cable' ||
        a.group === 'road' ||
        a.group === 'travel' ||
        a.group === 'story' ||
        a.group === 'crossing' ||
        a.group === 'commission'||
        a.group === 'street'
      )
        roam()
      if(entry==='door'&&!flat&&!roomFailed&&hasInterior(w,true)){
        setResult(null)
        visit(true)
        setExpanded(true)
        return
      }
      if(a.id==='saturday:prep'){
        dial(true)
        if(!expanded&&!flat&&!roomFailed&&hasInterior(w,true)){visit(true);setExpanded(true)}
      }
      setResult(a.id.startsWith('saturday:')||a.group==='counter'||a.group==='road'&&here(w).key.startsWith('street~')?null:w.log.at(-1)!)
      if (panel.current) panel.current.scrollTop = 0
    } catch {
      setNotice('That action is no longer available. Please choose again.')
    }
  }
  function list(actions: Act[]) {
    return (
      <div class="choices">
        {actions.map((a) => {
          const reason = disabled(w, a)
          return (
            <button
              class="choice"
              key={a.id}
              onClick={() => take(a)}
              disabled={!!reason}
            >
              <span class="action-label">
                {a.label}
                {(reason || a.hint) && <small>{reason || a.hint}</small>}
              </span>
              <span class="price">
                {!!a.cost && (
                  <b class={a.cost > 0 ? 'gain' : ''}>
                    {a.cost > 0 ? '+' : ''}
                    {dollars(a.cost)}
                  </b>
                )}{' '}
                {duration(a.minutes)}
              </span>
              <ChevronRight size={17} />
            </button>
          )
        })}
      </div>
    )
  }
  const contacts = friends(w).sort(
    (a, b) =>
      Number(!!texts.find((t) => t.from === b.id && t.due)) -
      Number(!!texts.find((t) => t.from === a.id && t.due)),
  )
  function contactsList(persons: Person[]) {
    return persons.map((o) => (
      <button class="row friend" key={o.id} onClick={() => chat(o.id)}>
        <Avatar id={o.id} />
        <div>
          <b>{o.name}</b>
          <small>{o.job}</small>
        </div>
        {texts.some((t) => t.from === o.id && t.due) && <span class="dot" />}
        <ChevronRight size={17} />
      </button>
    ))
  }
  const viewStory = group('event').length>0
  const tone = event?.title || 'You made it'
  const offers = invitationsFor(w)
  const invitation = offers.find((inv) => inv.key === site?.key)
  const nextPlan = [
    ...upcoming(w).map((m) => ({
      time: m.start,
      spot: m.at,
      end: m.start + 90,
      title: 'Meet ' + person(m.a === id ? m.b : m.a).name,
    })),
    ...calendar(w),
  ]
    .filter(
      (e) =>
        e.end > w.now &&
        day(e.time) === d &&
        !w.flags['event' + e.time] &&
        !same(place(e.spot).xy, loc.xy),
    )
    .sort((a, b) => a.time - b.time)[0]
  function follow(entry: Log) {
    if (!entry.other || entry.index >= maxSteps) return
    begin({
      first: slot!.run.first,
      pictures:earlierPictures(slot!.run.pictures,entry.index),
      steps: slot!.run.steps
        .slice(0, entry.index)
        .concat('turn:' + entry.other),
    })
    if (/^(msg|record|print|card|photo|print-reply):/.test(slot!.run.steps[entry.index - 1])||w.texts.some(t=>t.index===entry.index&&t.from===entry.who&&t.to===entry.other&&(t.print!==undefined||t.from===26&&t.to===20)))
      go('Phone', null, id)
  }
  function inside() {
    const actsAtScene = [
      ...group('event'),
      ...group('here'),
      ...group('bag'),
      ...group('personal'),
      ...group('care'),
    ].filter((a) => !disabled(w, a))
    const hereChoices = actsAtScene.slice(0, 3)
    const spots = nearby.slice(0, 5)
    if(walkIn)return <dialog class="inside play-room" aria-label="Look around" ref={sceneDialog} onCancel={()=>setExpanded(false)}>
      {expanded&&<Room shop={shop} key={w.lead+':'+loc.key+':'+(shop?'shop'+shop.slot:roomKind(w,venue))+':'+Number(venue)+':'+(site&&['banquet','hall','mina'].includes(site.key)?w.now>=lastSong?0:w.now>=doors?2:w.now>=burst?1:0:0)+':'+(site?.key==='hall'?w.wedding?.photos??0:0)}
        call={!shop&&inStory?()=>{setResult(null);dial(true)}:undefined} onCall={call} instructions={instructions}
        venue={venue} startAt={startAt} started={()=>startActivity('')} sign={()=>{setExpanded(false);setResult(null);paint(true)}}
        before={venue&&site&&!pendingNote?.object&&pendingNote?.place===site.key&&pendingNote.index+1===w.step?pendingNote:undefined}
        outside={(k,eye,now,rain,t)=>windowView.current?.(k,eye,now,rain,t)}
        adjacent={!shop&&atHome(w)&&site&&hasInterior(w,true)?{
          label:venue?(id===18?'Return to the van':'Go upstairs to '+home.name):(id===18?'Enter ':'Go downstairs to ')+site.name,
          use:()=>visit(!venue)
        }:undefined} drive={()=>{setExpanded(false);roam();dispatch({mode:'car',stamp:performance.now()})}}
        world={w} acts={shop?counterActions(w,shop.slot,shop.listing):acts} take={take} sound={sound} toggleSound={toggleSound} weather={weather}
        exit={()=>{setExpanded(false);setResult(null)}}
        failure={()=>unavailable(true)}
        switchLead={()=>{setExpanded(false);setResult(null);follow(w.log.at(-1)!)}}
        more={id=>{setExpanded(false);chat(id)}}/>}
    </dialog>
    return (
      <dialog
        class="inside"
        aria-label="Look around"
        ref={sceneDialog}
        onCancel={() => setExpanded(false)}
      >
        <div class="row inside-title">
          <Avatar id={id} size={38} />
          <div>
            <h3>{loc.name}</h3>
            <small>
              {stamp(w.now)} · {p.name} · {dollars(l.cash)}
            </small>
          </div>
          <button
            class="ico"
            onClick={() => setExpanded(false)}
            aria-label="Close scene"
          >
            <X size={20} />
          </button>
        </div>
        {expanded && (
          <>
            <Scenic art={loc.art}>
              {hereChoices.map((a, i) => (
                <button
                  key={a.id}
                  class={'hot point' + i}
                  onClick={() => take(a)}
                >
                  {a.label}
                  <small>
                    {duration(a.minutes)}
                    {a.cost
                      ? ' · ' + (a.cost > 0 ? '+' : '') + dollars(a.cost)
                      : ''}
                  </small>
                </button>
              ))}
            </Scenic>
            <div class="inside-details">
              <p role="status">
                {result?.text || event?.detail || site?.about || p.intro}
              </p>
              {spots.length > 0 && (
                <div class="row visitors">
                  {spots.map((o) => (
                    <button
                      class="row"
                      key={o.id}
                      onClick={() => {
                        setExpanded(false)
                        chat(o.id)
                      }}
                    >
                      <Avatar id={o.id} size={36} />
                      {o.name}
                    </button>
                  ))}
                </div>
              )}
              <button
                class="quiet"
                onClick={() => {
                  setExpanded(false)
                  go('City')
                }}
              >
                <MapIcon size={16} /> Explore San Francisco
              </button>
            </div>
          </>
        )}
      </dialog>
    )
  }
  function today() {
    return (
      <>
        <div class="location-art">
          <Scenic art={loc.art}>
            <button class="enlarge" onClick={() => setExpanded(true)}>
              <Maximize2 size={15} /> Look around
            </button>
            <div class="caption">
              <div class="eyebrow">
                <MapPin size={13} />
                {loc.hood}
              </div>
              <h2>{loc.name}</h2>
            </div>
          </Scenic>
        </div>
        {damage?.has(loc)&&<section class="chapter closure"><div class="eyebrow"><HardHat size={16}/> Aftermath</div>
          <h3>{atHome(w)?'Home evacuated':atWork(w)?'Shift canceled':'Closed for repairs'}</h3>
          <p>Crews have closed this building. You can still reach the street outside.</p>
          {list(relief(w))}
        </section>}
        {invitationLink}
        {stopAt(loc.key)&&<section class="chapter"><div class="eyebrow"><TramFront size={16}/> California Street</div><h2>Board the cable car</h2>{list(cableTrips(w))}</section>}
        {group('commission').length>0&&<section class="chapter">
          <div class="eyebrow">Pilar’s Market</div>
          <h2>The missing F</h2>
          <p>Bea’s old sign needs one new letter. The order is worth $90.</p>
          <button class="primary full" onClick={()=>paint(true)}>Paint the letter</button>
        </section>}
        {viewStory ? (
          <section class="chapter">
            <div class="eyebrow">Happening here</div>
            <h2>{tone}</h2>
            <p>{event?.detail || 'A familiar face is waiting for you.'}</p>
            {list(group('event'))}
          </section>
        ) : null}
        {pendingNote && (
          <section class="chapter">
            <div class="eyebrow">From {person(pendingNote.from).name}</div>
            <h2>{pendingNote.title}</h2>
            <p>{pendingNote.text}</p>
            {flat ? (
              list(group('crossing'))
            ) : (
              <button
                class="quiet"
                onClick={() => {
                  roam()
                  converse(true)
                }}
              >
                Answer {person(pendingNote.from).name} <ArrowRight size={16} />
              </button>
            )}
          </section>
        )}
        {story && !pendingNote && (
          <section class="chapter">
            <div class="row eyebrow">
              <Avatar id={story.other} size={27} />
              With {person(story.other).name}
            </div>
            <h2>{story.title}</h2>
            <p>{story.text}</p>
            {flat ? (
              list(group('story'))
            ) : (
              <button
                class="primary full"
                onClick={() => (atHome(w) ? roam(true) : travel(home))}
              >
                <Footprints size={16} />
                {atHome(w)
                  ? 'Find ' + person(story.other).name + ' outside'
                  : 'Return to ' + home.name}
              </button>
            )}
          </section>
        )}
        {invitation && (
          <section class="chapter">
            <div class="eyebrow">Through your circle</div>
            <h2>{invitation.title}</h2>
            <p>{invitation.text}</p>
            {list(group('invitation'))}
          </section>
        )}
        {nextPlan && (
          <button
            class="row planlink"
            onClick={() => travel(place(nextPlan.spot))}
          >
            <CalendarDays size={18} />
            <div class="action-label">
              {nextPlan.title}
              <small>
                {nextPlan.time > w.now
                  ? clock(nextPlan.time)
                  : 'Until ' + clock(nextPlan.end)}{' '}
                · {place(nextPlan.spot).name}
              </small>
            </div>
            <ArrowRight size={17} />
          </button>
        )}
        {site && <p class="place-detail">{w.flags[site.key] || site.about}</p>}
        <h4>Right here</h4>
        {list(group('here'))}
        {!atWork(w) && (
          <button class="choice" onClick={() => travel(job)}>
            <BriefcaseBusiness size={17} />
            <span class="action-label">
              Go to work
              <small>
                {job.name} · {clock(p.shift[0] * 60)}
              </small>
            </span>
            <ArrowRight size={17} />
          </button>
        )}
        {!atHome(w) && (
          <button class="choice" onClick={() => travel(home)}>
            <House size={17} />
            <span class="action-label">
              Head home<small>{home.name}</small>
            </span>
            <ArrowRight size={17} />
          </button>
        )}
        <h4>On your own time</h4>
        {list(group('personal'))}
        {nearby.length > 0 && (
          <>
            <h4>Here with you</h4>
            {contactsList(nearby)}
          </>
        )}
        <h4>Food, rest & time</h4>
        {list(group('care'))}
      </>
    )
  }
  function jump(plan:FastTrip){
    if(plan.arrival&&plan.arrival.step!==w.step+1)return
    take(plan.action,true,plan)
  }
  function pickListing(item:Listing){
    const spot=listedPlace(item)
    if(!spot){setNotice('No clear sidewalk here. Try dropping a pin on a nearby street.');return}
    setNotice('')
    go('City',spot.key)
  }
  function city() {
    const points = [
      home,
      ...destinations(id).filter((s) => id===18||s.key !== 'h' + id),
    ].filter((s, i, all) => all.findIndex((y) => same(y.xy, s.xy)) === i)
    if (focus) {
      const spot = place(focus)
      const incident=damage?.byStop(spot.key)
      const crowd = company(w, spot)
      const hereNow = actual?same(mapStop(spot).xy,actual.xy):same(spot.xy,loc.xy)
      const isJob = same(spot.xy, job.xy)
      const crossing=crossBay((actual??loc).xy,spot.xy)
      return (
        <>
          <button class="back" onClick={() => go('City')}>
            <ChevronLeft size={17} /> All destinations
          </button>
          <h2>{spot.name}</h2>
          {damage?.has(spot)&&<p class="closure"><HardHat size={16}/> Closed for repairs. You can visit the street outside.</p>}
          {preview&&<TripButton trip={preview} go={jump} now={w.now}/>}
          <p class="map-copy">
            {incident?'Aftermath · '+(incident.site.kind==='mast'?'Utility pole':incident.site.kind)+' damage':spot.listing?[spot.listing.code?spot.listing.address:'',spot.hood,spot.listing.zip].filter(Boolean).join(' · '):spot.key.startsWith('street~')?'Dropped pin · '+spot.hood:localSpot(spot)?.about ||
              (isJob ? p.tasks.join(' · ') : spot.hood)}
          </p>
          {!damage?.has(spot)&&spot.listing?.kind==='food'&&<p class="fine">{isStall(spot.listing.code!)?'Walk-up counter':'Restaurant'} · {enRoute?'Park and press E at the entrance.':'Press E to order when you arrive.'}</p>}
          {!damage?.has(spot)&&spot.listing?.kind==='gas'&&<p class="fine">Pull up to a pump and get out to prepay for fuel or buy a snack.</p>}
          {isJob && (
            <p class="fine">
              Shift at {clock(p.shift[0] * 60)} · {p.shift[1]}h ·{' '}
              {p.income ? dollars(p.income) + ' base pay' : 'Unpaid care'}
            </p>
          )}
          {!enRoute&&stopAt(spot.key)&&stopAt(loc.key)&&list(cableTrips(w).filter(a=>hereNow||a.id==='cable:'+spot.key))}
          {hereNow ? (
            <button class="primary full" onClick={() => flat?go('Today'):roam()}>
              You’re here · Look around <ArrowRight size={17} />
            </button>
          ) : crossing?<><p class="fine">The bridge crossing uses quick travel. You can move freely on both sides.</p>
            {!enRoute&&list(travelOptions(w,spot,flat?undefined:pose).filter(a=>!a.id.includes(':walk')))}
          </>: enRoute?<button class="full trip-route primary" onClick={()=>{setGuide(spot.key);roam()}}><MapPin size={17}/> Start directions <ArrowRight size={17}/></button> : (
            <>
              <h4>How will you get there?</h4>
              {!flat&&<div class="road-choices">
                {(['car','bike'] as const).map(mode=><button class="choice" key={mode} onClick={()=>{
                  setGuide(spot.key)
                  dispatch({mode,stamp:performance.now()})
                  roam()
                }}>
                <span class="action-label">{mode==='car'?'Drive there':'Bike there'}<small>{mode==='car'?rateLabel(id):'Free · Uses energy'} · In 3D</small></span><ArrowRight size={18}/>
                </button>)}
              </div>}
              {list(travelOptions(w, spot,flat?undefined:pose))}
              {!flat && (
                <button
                  class="quiet"
                  onClick={() => {
                    setGuide(spot.key)
                    go('Today')
                    setWide(true)
                  }}
                >
                  <Footprints size={17} /> Guide me on foot in 3D
                </button>
              )}
              <p class="fine">
                Times are estimates. All modes use the street network.
              </p>
            </>
          )}
          {crowd.length > 0 && (
            <>
              <h4>There now</h4>
              <FaceRow ids={crowd.map((o) => o.id)} />{' '}
              <span class="fine">{crowd.map((o) => o.name).join(', ')}</span>
            </>
          )}
          {!spot.key.startsWith('street~')&&(quickThumb(spot)??<Scenic art={spot.art} />)}
        </>
      )
    }
    const matches = points.filter((s) =>
      (
        s.name +
        ' ' +
        s.hood +
        (s === home ? ' home' : s === job ? ' work' : '')
      )
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    )
    return (
      <>
        <h2>Explore the city</h2>
        <FindAddress {...directory} here={actual??loc} value={query} change={setQuery} select={pickListing} known={matches} open={key=>go('City',key)}/>
        {!query&&<p class="map-copy">Search or tap the map to drop a pin.</p>}
        {!query&&damage&&<section class="closure">
          <h3><HardHat size={17}/> Aftermath</h3>
          <p>{damage.routes.roads.size} road {damage.routes.roads.size===1?'section':'sections'} affected · {damage.dispatch.length} damaged {damage.dispatch.length===1?'site':'sites'}</p>
          {damage.dispatch.slice(0,4).map(call=><button key={call.id} class="quiet" onClick={()=>go('City',roadside(approach(call)))}>
            <MapPin size={15}/>{call.street} · {call.site.kind==='mast'?'utility pole':call.site.kind}<ArrowUpRight size={16}/>
          </button>)}
        </section>}
        {!flat&&!query&&<FastLinks world={w} pose={pose} go={jump}/>}
        {!query&&<h3 class="stops-label">All destinations</h3>}
        {!query&&!enRoute&&(stopAt(loc.key)?<section class="chapter"><div class="eyebrow"><TramFront size={16}/> California Street</div>{list(cableTrips(w))}</section>:<button class="choice cable-link" onClick={()=>go('City','powell')}><TramFront size={19}/><span class="action-label">California Street cable car<small>Board at Powell · Ride to Chinatown or the waterfront</small></span><ArrowRight size={16}/></button>)}

        {matches
          .sort(
            (a, b) =>
              Number(![home, job].includes(a)) -
                Number(![home, job].includes(b)) ||
              close(a.xy, actual?.xy??loc.xy) - close(b.xy, actual?.xy??loc.xy),
          )
          .map((s) => (
            <button
              class="row destination"
              onClick={() => go('City', s.key)}
              key={s.key}
            >
              {s === home ? (
                <House />
              ) : s === job ? (
                <BriefcaseBusiness />
              ) : (
                <MapPin />
              )}
              <span class="action-label">
                {s.name}
                <small>
                  {s === job ? 'Work · ' : s === home ? 'Home · ' : ''}
                  {s.hood}
                </small>
              </span>
              {(actual?same(mapStop(s).xy,actual.xy):same(s.xy,loc.xy)) && <small>Here</small>}
              <ChevronRight />
            </button>
          ))}
      </>
    )
  }
  function phone() {
    if (!contact)
      return (
        <>
          <h2>Phone</h2>
          {invitationLink}
          <p>
            Call a friend, ask for an introduction or arrange to meet. Other
            people keep their own hours.
          </p>
          <h4>Your contacts · {contacts.length}</h4>
          {contactsList(contacts)}
        </>
      )
    const o = person(contact),
      messages = texts.filter((t) => t.to === contact || t.from === contact)
    const options = conversation(w, contact),
      inPerson = nearby.some((n) => n.id === contact)
    const score = bond(w, contact)
    const outbox=messages.findLast(m=>m.from===id&&m.clip)?.clip
    const inbox=messages.findLast(m=>m.to===id&&m.clip)?.clip
    return (
      <>
        <button class="back" onClick={() => go('Phone')}>
          <ChevronLeft size={16} /> Contacts
        </button>
        <div class="row">
          <Avatar id={o.id} size={62} />
          <div>
            <h2>{o.name}</h2>
            <small>{o.job}</small>
          </div>
        </div>
        <div class="profile-meta">
          <Heart size={15} />{' '}
          {score >= 5
            ? 'Close'
            : score > 1
              ? 'Familiar'
              : score < 0
                ? 'Strained'
                : score === 1
                  ? 'Acquainted'
                  : 'New connection'}{' '}
          ·{' '}
          {inPerson
            ? 'Here with you'
            : same(whereabouts(w, o.id).xy, o.work)
              ? 'At work'
              : 'Out of office'}
        </div>
        {invitationLink&&weddingParty.includes(contact)&&invitationLink}
        {messages.slice(-6).map((m, i) => (
          <div key={i} class={'bubble' + (m.from === id ? ' sent' : '')}>
            <small>
              {m.from === id ? 'You' : o.name} · {stamp(m.time)}
            </small>
            {m.body}
            {m.clip&&<TapePlayer clip={m.clip}/>}
            {m.print!==undefined&&<FilmStill frame={m.print}/>}
            {m.photo&&<Keepsake run={slot!.run} w={w} step={m.index}/>}
            {m.card&&<Postcard code={m.card} painter={m.from} date={day(m.time)}/>}
          </div>
        ))}
        {list(group('picture').filter(a=>a.other===contact))}
        {pendingNote?.from===contact&&pendingNote.frame!==undefined&&<>
          <h4>{pendingNote.title}</h4><p>{pendingNote.text}</p>
          {list(group('crossing'))}
        </>}
        {inbox&&outbox&&<TapePlayer clip={outbox} other={inbox}/>}
        {!inPerson && !messages.length && (
          <p>Nothing in your thread yet. Reach out to {o.name}.</p>
        )}
        {options.length ? (
          list(options)
        ) : (
          <p>Message sent. Go about your day while you wait for a reply.</p>
        )}
        <button class="quiet" onClick={() => go('Today')}>
          Back to your day <ArrowRight size={15} />
        </button>
      </>
    )
  }
  function claims(){
    const {claimTotal,collisionBills=0}=l.marks
    if(!claimTotal)return null
    const latest=w.log.findLast(e=>e.who===id&&slot!.run.steps[e.index-1]?.startsWith('impact:'))
    const payment=settleClaim(w)
    return <article class="plan">
      <h4>Collision costs</h4>
      <p>{dollars(claimTotal-collisionBills)} paid · {dollars(collisionBills)} outstanding</p>
      {latest&&<>
        <div class="eyebrow">{stamp(latest.time)} · {latest.title}</div>
        <p>{latest.text}</p>
      </>}
      {collisionBills>0&&(enRoute?<p>Stop and get out to pay from Plans.</p>:l.cash>0?
        <button class="quiet" onClick={()=>take(payment)}>{payment.label}</button>:
        <p>Return here to make a payment once you have cash.</p>)}
    </article>
  }
  function plans() {
    return (
      <>
        <h2>Plans</h2>
        {invitationLink}
        <p>
          Week {week(w.now)} · {days[d % 7]} · {clock(w.now)}
        </p>
        {claims()}
        {upcoming(w).map((m) => {
          const o = person(m.a === id ? m.b : m.a)
          return (
            <article class="plan" key={m.start}>
              <div class="eyebrow">
                {stamp(m.start)} – {clock(m.start + 90)}
              </div>
              <h3>Meet {o.name}</h3>
              <button class="quiet" onClick={() => travel(place(m.at))}>
                {place(m.at).name} <ArrowRight size={16} />
              </button>
            </article>
          )
        })}
        <article class="plan">
          <div class="eyebrow">
            Work · {clock(p.shift[0] * 60)} –{' '}
            {clock((p.shift[0] + p.shift[1]) * 60)}
          </div>
          <h3>{job.name}</h3>
          <p>
            {l.marks.work === d
              ? 'Shift complete.'
              : (p.income
                  ? dollars(p.income) + ' for a full shift.'
                  : 'Unpaid family care.') +
                ' Arrive up to four hours early, or work the remaining hours.'}
          </p>
          <button class="quiet" onClick={() => travel(job)}>
            {atWork(w) ? 'Look around' : 'Plan the trip'}{' '}
            <ArrowRight size={16} />
          </button>
        </article>
        {offers.length > 0 && (
          <>
            <h4>Through your circle</h4>
            {offers.map((inv) => (
              <article class="plan" key={inv.key}>
                <h3>{inv.title}</h3>
                <p>{inv.text}</p>
                <button class="quiet" onClick={() => travel(place(inv.key))}>
                  <MapPin size={15} />
                  {place(inv.key).name} <ArrowRight size={15} />
                </button>
              </article>
            ))}
          </>
        )}
        <h4>Around the city</h4>
        {calendar(w)
          .filter((e) => e.end > w.now && !w.flags['event' + e.time])
          .map((e) => (
            <article class="plan" key={e.time}>
              <div class="eyebrow">
                {stamp(e.time)} – {clock(e.end)}
              </div>
              <h3>{e.title}</h3>
              <p>{e.detail}</p>
              <button class="quiet" onClick={() => travel(place(e.spot))}>
                <MapPin size={15} />
                {place(e.spot).name} <ArrowRight size={15} />
              </button>
            </article>
          ))}
        <h4>Housing</h4>
        <p>
          {home.name} · {dollars(l.hasRoom ? 1050 : p.rent)} every 30 days.{' '}
          {30 - (d % 30)} days until next payment.
          {l.debt > 0 ? ' Owed ' + dollars(l.debt) + '. Pay at home.' : ''}
        </p>
      </>
    )
  }
  function keepsake(item:string){
    if(id===2&&item===deePhoto&&w.flags.dee)return <button class="quiet" onClick={()=>polish('view')}>Look at Dee’s nails</button>
    const fired=w.pottery?.find(piece=>piece.potter===id&&(item===ticket(piece)||item===vesselName(piece)))
    if(fired)return <PotteryCard w={w} piece={fired}/>
    if(w.mascot&&item===nameplate(w.mascot)){
      const upcoming=nextVisit(w.mascot,w.now)
      const note=upcoming?person(upcoming.to).name+' gets the next visit on '+stamp(upcoming.at)+'.':
        w.mascot.choice===undefined?'Waiting for '+person(w.mascot.other).name+' to sign the paperwork.':'One week of joint custody served. Both names are on the tag.'
      return <PocketPrize index={w.mascot.serial} note={note}/>
    }
    const prize=toys.findIndex((_,i)=>item===prizeName(i))
    if(prize>=0)return <PocketPrize index={prize}/>
    if(item===milkSlip&&w.flags['latte'+id])return <LatteCard code={w.flags['latte'+id]} cups={l.marks.cups}/>
    const paperback=w.library?.bag[w.lead]
    if(paperback&&item===spine(paperback))return <PocketBook copy={paperback}/>
    const print=w.wedding?.prints?.find(p=>p.name===item&&(p.who===id||p.to===id))
    if(print)return <Keepsake w={w} run={slot!.run} step={print.step}/>
    if(item===songbook)return <div class="score-wrap"><MusicPage signed={l.marks.encore===undefined?undefined:p.name}/><TapePlayer clip={sheetMusic} other={sheetBass} title="Play Last Dance"/></div>
    const receipt=recipeFor(w,item)
    if(receipt)return <BakersMark name={p.name} date={stamp(receipt.when)} code={receipt.code}/>
    if(item==='Ferry Building watercolor'&&w.flags['card'+id])return <Postcard code={w.flags['card'+id]} painter={id} date={l.marks.postcard}/>
  }
  function bag() {
    return (
      <>
        <div class="row bio">
          <Avatar id={id} size={64} />
          <div>
            <h2>
              {p.name}, {p.age}
            </h2>
            <small>
              {p.job} · {home.hood}
            </small>
          </div>
        </div>
        <h4>On your mind</h4>
        <p>{p.desire}.</p>
        <h4>In your bag</h4>
        {l.items.map((s, i) => (
          <div class="item" key={i}>
            {s}
            {keepsake(s)}
            {i === 0 && list(group('bag'))}
          </div>
        ))}
        <h4>Personal story</h4>
        <p>
          {l.progress} of 3 chapters ·{' '}
          {story
            ? 'A decision is waiting in Today.'
            : l.progress < 3
              ? 'Next chapter on ' + days[l.marks.nextStory % 7] + '.'
              : 'Keep exploring, work on your relationships or try another life in Journal.'}
        </p>
        <h4>Experience</h4>
        <p>
          {p.skills.join(' · ')}. {l.practice} practice sessions. Every three
          sessions raise shift pay by 5% up to 40%.
        </p>
        <h4>Spending money</h4>
        <p>
          {dollars(l.cash)} on hand.{' '}
          {l.fare > w.now
            ? 'Muni transfer valid until ' + clock(l.fare) + '.'
            : 'No active Muni transfer.'}{' '}
          {l.marks.lead >= d ? 'A work referral is waiting in Today.' : ''}
        </p>
        <button class="quiet" onClick={() => go('Plans')}>
          Upcoming commitments <ArrowRight size={16} />
        </button>
      </>
    )
  }
  function journal() {
    const logs = w.log.filter((x) => x.who === id).reverse()
    return (
      <>
        <h2>Journal</h2>
        <p>
          Revisit a shared moment as someone else. Your current timeline stays
          saved.
        </p>
        {!logs.length && (
          <article class="plan">
            <h3>Monday morning</h3>
            <p>
              {p.id === 2
                ? 'A club owner wants to be your first customer. You have $184 and until Sunday to prove the idea works.'
                : p.id === 19
                  ? 'Another night in the Panhandle. Your brushes are damp, your phone is dying, and the grocer needs a sign.'
                  : p.intro}
            </p>
          </article>
        )}
        {logs.slice(0, 80).map((entry, i) => {
          const alternate =
            entry.active &&
            entry.other &&
            entry.index < maxSteps &&
            slot!.run.steps[entry.index - 1]?.startsWith('turn:') === false
          return (
            <article class="plan" key={i}>
              <div class="eyebrow">
                W{week(entry.time)} · {stamp(entry.time)}{' '}
                {entry.cash !== 0 &&
                  ' · ' + (entry.cash > 0 ? '+' : '') + dollars(entry.cash)}
              </div>
              <h3>{entry.title}</h3>
              <p>{entry.text}</p>
              {alternate && (
                <button class="quiet" onClick={() => follow(entry)}>
                  <Avatar id={entry.other!} size={26} /> Play as{' '}
                  {person(entry.other!).name} <ArrowUpRight size={15} />
                </button>
              )}
            </article>
          )
        })}
        {logs.length > 80 && <p>Showing your last 80 entries.</p>}
      </>
    )
  }
  function streetAction(token: string) {
    if(token.startsWith('impact:')){
      take(incident(w,token))
      return
    }
    if(token.startsWith('pump:')){
      const [,code,ready]=token.split(':')
      const station=stationByCode(code)
      if(station){freeze.current?.();setResult(null);setPump({station,available:ready==='car'})}
      return
    }
    if(token==='letter'){paint(true);return}
    if(token==='board:cable'){
      const to=loc.key==='drumm'?'vanNess':'drumm'
      const a=cableTrips(w).find(t=>t.id==='cable:'+to)
      if(a&&!disabled(w,a))take(a)
      else go('City',loc.key)
      return
    }
    if(token.startsWith('road:')){
      const [,mode,metres,dest,walk,hire]=token.split(':')
      take(rideAction(w,mode as Transport,Number(metres),dest,Number(walk??0),hire==='hire'))
      return
    }
    if (token === 'encounter' && encounter) {
      setResult(null)
      converse(true)
      return
    }
    if(token==='claw'||token==='inside'&&loc.key==='yard'){startClaw();return}
    if(token==='watch'){lookAcross();return}
    if(token==='fly'){beginKite();return}
    if(token==='race'){beginRace();return}
    if (token === 'inside'||token==='venue') {
      visit(token==='venue')
      setResult(null)
      setExpanded(true)
      return
    }
    if (token.startsWith('talk:')) {
      chat(Number(token.slice(5)))
      return
    }
    if (token.startsWith('enter:')||token.startsWith('front:')) {
      const dest = place(token.slice(6))
      const walk = arrivals(w, dest)[0]
      if (walk && !disabled(w, walk)) {
        setGuide('')
        take(walk,false,token.startsWith('front:')?'door':undefined)
      } else travel(dest)
      return
    }
    const action = acts.find((a) => a.id === token)
    if (action) {
      roam()
      const reason = disabled(w, action)
      if (reason) setNotice(reason)
      else take(action)
    }
  }
  const talk = conversing && !!encounter
  const isStoryResult =
    !!result && /^(story|crossing|supper:|plates:)/.test(slot.run.steps[result.index - 1] || '')
  function proceed() {
    if (id === 19) return travel(place('grove'))
    if (id === 2) return chat(1)
    if (id === 9) return travel(place('grove'))
    if (id === 12) return travel(place('night'))
    go('Plans')
  }
  function response() {
    if (!result) return null
    const token = slot!.run.steps[result.index - 1] || ''
    const gift =
      token === 'story0-0' && (id === 2 || id === 19)
        ? id === 2
          ? 'Two-band demo'
          : 'Measured string'
        : null
    return (
      <div
        role="status"
        class={'result' + (isStoryResult ? ' story-result' : '')}
      >
        <button
          class="ico"
          onClick={() => setResult(null)}
          aria-label="Dismiss"
        >
          <X size={16} />
        </button>
        <div class="eyebrow">
          {clock(result.time)} · {result.title}
        </div>
        {result.text}
        {gift && (
          <div class="reward">
            <Backpack size={15} /> {gift} added to your bag
          </div>
        )}
        <div class="result-actions">
          {group('commission').length>0&&<button class="quiet" onClick={()=>{setResult(null);paint(true)}}>Paint the missing F <ArrowRight size={16}/></button>}
          {isStoryResult && (
            <button class="quiet" onClick={proceed}>
              {id === 19 || id === 9
                ? 'Go to Pilar’s market'
                : id === 2
                  ? 'Call Theo'
                  : id === 12
                    ? 'Visit Half Step'
                    : 'Check plans'}{' '}
              <ArrowRight size={16} />
            </button>
          )}
          {result.other && result.index < maxSteps && (
            <button class="quiet" onClick={() => follow(result)}>
              <Avatar id={result.other} size={25} />
              See {person(result.other).name}’s side <ArrowUpRight size={15} />
            </button>
          )}
        </div>
      </div>
    )
  }
  const Icon = tod(w.now) >= 1140 || tod(w.now) < 375 ? Moon : Sun
  return (
    <div
      class={
        'game' +
        (flat ? ' fallback' : ' immersive') +
        (wide ? ' roaming' : ' panel-open') +
        (expanded&&walkIn?' indoors':'') +
        (chase||flight||scope||palace||clay||spa?' outing':'')+
        (tab === 'City' ? ' atlas' : '') +
        (talk ? ' dialogue-open' : '') +
        (Icon === Moon ? ' night' : '') +
        (result && wide ? ' showing-result' : '')
      }
    >
      {damage&&wide&&!expanded&&!menu&&!instructions&&!talk&&!result&&<button class="response-link" onClick={()=>go(damage!.has(loc)?'Today':'City')}>
        <HardHat size={17}/><span>Aftermath{damage.has(loc)?' · Building closed':''}</span>
      </button>}
      {chase&&<DogRaces game={chase} theo={id===1} sound={sound} toggle={toggleSound} end={done=>{
        setChase(null)
        if(done&&chase.act)take(callRace(w,chase.act,packToss(chase.toss)),true)
      }}/>}
      {spa&&<BirthdayColors w={w} play={spa==='view'?undefined:spa} remember={spa==='view'} sound={sound} toggleSound={toggleSound}
        finish={a=>{polish(null);if(a)take(a,true)}}/>}
      {clay&&<Pottery w={w} play={clay} sound={sound} toggleSound={toggleSound} finish={a=>{
        setClay(null)
        if(a)take(a,true)
      }}/>}
      {palace&&<PennyPalace play={palace} sound={sound} toggleSound={toggleSound}
        partner={!w.mascot? id===17?'Cal':id===14?'Rina':undefined:undefined}
        finish={(positions,share)=>{
          showPalace(null)
          if(positions&&palace!=='practice'){
            const a=arcadePass(w,palace==='rina')
            if(a)take(arcadeAct(w,a,positions,share),true)
          }
        }}/>}
      {scope&&<Binoculars view={scope} free={!acts.some(a=>a.id==='localpier')} close={done=>{
        watch(null)
        if(done&&acts.some(a=>a.id==='localpier'))take(coveAct(w,scope.waved,!!(scope.seen&2)))
      }}/>}
      {flight&&<KiteGame flight={flight} free={!acts.some(a=>a.id==='localshore')} end={done=>{
        flyKite(null)
        if(done&&acts.some(a=>a.id==='localshore'))take(kiteAct(w,flight.success))
      }}/>}
      {service&&<CableRide trip={service} world={w} sound={sound} toggleSound={toggleSound} weather={weather} setWeather={setWeather} off={stop=>{
        setService(null)
        if(!stop)return
        const action=cableTrips(w).find(a=>a.id==='cable:'+stop.key)
        if(action)take(action,true)
      }}/>}
      {painting&&group('commission').length>0&&<Sign world={w} jobs={group('commission')} close={()=>paint(false)} choose={a=>{
        paint(false)
        take(a)
      }}/>}
      {inside()}
      {hall&&<HallDirectory door={hall} close={()=>setHall(null)} choose={door=>{setHall(null);stopIn(door);visit(true);setExpanded(true)}}/>}
      {pump&&<Pump w={w} {...pump} close={()=>setPump(null)} buy={a=>{setPump(null);take(a,true)}}/>}
      {instructions&&<Instructions flat={flat} mode={expanded?'room':currentRide} close={()=>showInstructions(false)}/>}
      <dialog ref={callDialog} class="saturday-call" aria-label="Wedding messages" onCancel={()=>dial(false)}>
        {call&&w.wedding&&<WeddingCall world={w} run={slot.run} dance={!flat&&!roomFailed?()=>{dial(false);visit(true);startActivity('duet');setExpanded(true)}:undefined} acts={acts} take={a=>take(a,true)} token={slot.run.steps.at(-1)??''}
          change={()=>{setExpanded(false);setResult(null);follow(w.log.at(-1)!)}}
          close={()=>dial(false)} route={key=>{dial(false);setExpanded(false);go('City',key)}}/>}
      </dialog>
      <header class="bar row">
        <button
          class="brandBtn"
          aria-label="Saved timelines and menu"
          onClick={openMenu}
        >
          <Brand />
        </button>
        <button class="row identity" onClick={() => go('Bag')}>
          <Avatar id={id} size={46} />
          <div>
            <b>{p.name}</b>
            <small>{p.job}</small>
          </div>
        </button>
        <button class="row time" onClick={() => go('Plans')}>
          <Icon size={21} />
          <span>
            {days[d % 7]} <b>{clock(w.now)}</b>
          </span>
        </button>
        <button class="row wallet" onClick={() => go('Bag')}>
          <Wallet size={17} />
          {dollars(l.cash)}
        </button>
        <button
          class="meters"
          aria-label={
            'Energy ' +
            l.energy +
            ' and fullness ' +
            l.fullness +
            '. Food and rest'
          }
          onClick={() => {
            go('Today')
            requestAnimationFrame(() => {
              if (panel.current)
                panel.current.scrollTop = panel.current.scrollHeight
            })
          }}
        >
          {(['Energy', 'Fullness'] as const).map((name, i) => {
            const value = i ? l.fullness : l.energy
            return (
              <div key={i}>
                <span>{name}</span>
                <span class="track">
                  <i
                    style={{
                      width: value + '%',
                      background: value < 20 ? '#f18967' : undefined,
                    }}
                  />
                </span>
                {value}
              </div>
            )
          })}
        </button>
        <button class="ico" aria-label="Menu" onClick={openMenu}>
          <Menu />
        </button>
      </header>
      <nav aria-label="Game">
        {tabs.map(([t, Symbol],index) => (
          <button
            key={t}
            title={t==='City'?'Map (M)':t+' ('+(index+1)+')'}
            aria-keyshortcuts={t==='City'?'2 M':String(index+1)}
            aria-pressed={!wide && tab === t}
            onClick={() => (!wide && !flat && tab === t ? roam() : go(t))}
          >
            <Symbol size={22} strokeWidth={1.8} />
            {t==='City'?'Map':t}
            {t === 'Phone' && news && <span class="dot" />}
          </button>
        ))}
      </nav>
      {!flat && (
        <div
          class={'map-panel' + (tab === 'Today' ? ' street-open' : '')}
          hidden={tab === 'City'}
        >
          <Street
            key={active + ':' + id}
            world={w}
            mapReady={()=>setOutsideReady(true)}
            canEnter={walkIn}
            openShop={door=>{
              if(roomFailed){setNotice('The shop interior could not load. Reload the street to try again.');return}
              setResult(null)
              if(!door.listing&&door.tenants&&door.tenants.length>1)setHall(door)
              else {stopIn(door);visit(true);setExpanded(true)}
            }}
            flight={flight}
            scope={scope}
            chase={chase}
            transportState={ridingNow}
            windowView={windowView}
            resume={slot.run.street}
            departure={departure}
            checkpoint={pose=>checkpoint(slot,pose)}
            setGuide={setGuide}
            sound={sound}
            toggleSound={toggleSound}
            radio={radio&&!!sound}
            toggleRadio={toggleRadio}
            weather={weather}
            setWeather={setWeather}
            guide={guide}
            clearGuide={() => setGuide('')}
            full={wide}
            indoors={expanded}
            paused={!!hall||!!pump||instructions||!!spa||!!clay||!!palace||!!service||painting||menu || expanded || !wide}
            conversation={talk}
            freeze={freeze}
            arrival={arrival}
            refocus={refocus}
            act={streetAction}
            city={() => go('City')}
            plans={() => go('Plans')}
            help={()=>showInstructions(true)}
            maximize={() => go('Today')}
            fallback={() => {
              setFlat(true)
              converse(false)
              setWide(false)
              setNotice(
                '3D needs WebGL 2 and hardware acceleration. Map mode is active.',
              )
            }}
          />
        </div>
      )}
      {(tab === 'City' || flat) && (
        <div class={'map-panel' + (tab === 'City' ? ' open' : '')}>
          <CityMap
            incidents={damage}
            world={w}
            selected={tab === 'City' ? focus : null}
            position={actual}
            line={preview?.line}
            matches={directory.results}
            choose={pickListing}
            onSelect={(key) => key==='current'?roam():go('City',key)}
            drop={point=>{
              const spot=mapPoint(point)
              if(!spot){setNotice('Pick a street in San Francisco.');return}
              setNotice('')
              go('City',spot.key)
            }}
          />
        </div>
      )}
      <section
        class={'drawer' + (tab === 'City' ? ' map-open' : '')}
        ref={panel}
        aria-label={tab}
      >
        {!flat && (
          <button class="back-street" onClick={() => roam()}>
            <ChevronLeft size={17} /> Back to street
          </button>
        )}
        {!wide && response()}
        {enRoute&&tab!=='City'?
          <section class="chapter"><div class="eyebrow">{currentRide==='car'?'In the car':'On your bike'}</div>
          <h2>{guide?'Heading to '+place(guide).name:'Out in the city'}</h2>
          {tab==='Plans'&&claims()}
          <p>Your trip is paused. Get out to visit a place, make calls and settle the trip.</p>
          <button class="primary full" onClick={()=>go('City')}>Pick a destination <MapIcon size={18}/></button>
          <button class="quiet" onClick={()=>{roam();dispatch({mode:currentRide as Transport,stamp:performance.now(),stop:true})}}>Stop and get out here</button></section>:
          tab === 'Today'
          ? today()
          : tab === 'City'
            ? city()
            : tab === 'Phone'
              ? phone()
              : tab === 'Plans'
                ? plans()
                : tab === 'Bag'
                  ? bag()
                  : journal()}
      </section>
      {wide && !talk && response()}
      {talk && encounter && (
        <section
          class="conversation"
          role="dialog"
          aria-label={'With ' + person(encounter.other).name}
        >
          <button
            class="ico"
            aria-label="Leave conversation"
            onClick={() => converse(false)}
          >
            <X size={18} />
          </button>
          <div class="row speaker">
            <Avatar id={encounter.other} size={42} />
            <div>
              <strong>{person(encounter.other).name}</strong>
              <small>{person(encounter.other).job}</small>
            </div>
            <span class="snippet">{encounter.title}</span>
          </div>
          <p>{encounter.text}</p>
          {list(group(encounter.group))}
        </section>
      )}
      {overlay}
    </div>
  )
}
const stunt=firstDrop(new URLSearchParams(location.search))
const root=document.getElementById('app')!
if(!stunt&&inAftermath()){
  render(<div class="aftermath-loading" role="status"><HardHat size={29}/> Checking the streets…</div>,root)
  void readAftermath().then(()=>render(<Game/>,root)).catch(error=>{
    console.error(error)
    render(<div class="aftermath-loading" role="alert">Couldn’t open Aftermath.<a href="?scene=life">Return to the regular city</a></div>,root)
  })
}else render(stunt?<Breakaway/>:<Game/>,root)
if (document.getElementById('footprints')?.dataset.src)
  void buildings().catch(() => {
    // The street retries on entry and can fall back to the map.
  })
