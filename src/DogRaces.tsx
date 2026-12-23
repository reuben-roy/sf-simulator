import {useEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,ChevronLeft,ChevronRight,Volume2,VolumeX,X,RotateCcw,Check,ArrowUpRight,Pause,Play,Wind,Flag} from 'lucide-preact'
import {clamp,contest,cue,dogNames,goals,hz,limit,named,release,whistle,type Challenge} from './fetch'
import type {createStreetSound} from './sound'
import './races.css'

type Props={game:Challenge;theo:boolean;sound:ReturnType<typeof createStreetSound>|null;toggle:()=>void;end:(done:boolean)=>void}

export function DogRaces(props:Props){
  const {game:g,theo,sound,end,toggle}=props
  const {toss,shot,stage}=g
  const [,render]=useState(0)
  const current=useRef(props)
  current.current=props
  const active=useRef<number>()
  const ui=useRef<HTMLDivElement>(null)
  const update=()=>render(k=>k+1)
  const running=stage==='run'
  const pick=stage==='pick'
  const aim=stage==='aim'
  const won=stage==='home'
  const winner=named(toss,shot.lead)
  const pet=named(toss,toss.favorite)
  function pause(){g.paused=!g.paused;update()}
  function point(x:number){
    toss.aim=clamp(Math.round(x),-limit,limit)
    g.shot=contest(toss);update()
  }
  function power(i:number){
    toss.power=(i+goals.length)%goals.length
    point(toss.aim)
  }
  function choose(dog:number){
    if(toss.favorite!==dog){toss.favorite=dog;toss.nickname=0}
    update()
  }
  function label(step:number){
    const size=dogNames[toss.favorite].length
    toss.nickname=(toss.nickname+step+size)%size
    update()
  }
  function prepare(){
    g.stage='aim';g.t=0;g.elapsed=0;g.replay=false;toss.call=-1
    point(toss.aim)
  }
  function primary(){
    if(!g.ready)return
    if(g.paused){pause();return}
    if(g.stage==='pick')prepare()
    else if(g.stage==='aim')release(g)
    else if(g.stage==='home'){current.current.end(true);return}
    else{
      const before=toss.call
      whistle(g)
      if(toss.call!==before)current.current.sound?.dog('whistle')
    }
    update()
  }
  function select(){
    g.stage='pick';g.paused=false;g.replay=false;toss.call=-1;g.t=0
    update()
  }
  function drag(e:PointerEvent){
    const el=e.currentTarget as HTMLElement
    if(g.stage!=='aim'||g.paused)return
    if(e.type==='pointerdown'){
      if(e.button!==0||active.current!==undefined)return
      active.current=e.pointerId
      el.setPointerCapture(e.pointerId)
    }
    if(active.current!==e.pointerId)return
    point((e.clientX/innerWidth-.5)*limit*2.482)
    if(e.type!=='pointermove'&&e.type!=='pointerdown')active.current=undefined
  }
  useEffect(()=>{
    const loop=setInterval(update,61)
    ui.current?.focus()
    function key(e:KeyboardEvent){
      if(e.metaKey||e.altKey||e.ctrlKey||e.code==='Tab')return
      e.stopImmediatePropagation()
      const button=e.target instanceof HTMLButtonElement?e.target:null
      if((e.code==='Enter'||e.code==='Space')&&button&&button.matches(':focus-visible'))return
      e.preventDefault()
      const left=e.code==='KeyA'||e.code==='ArrowLeft'
      const right=e.code==='KeyD'||e.code==='ArrowRight'
      const x=+right-Number(left)
      const y=Number(e.code==='ArrowUp'||e.code==='KeyW')-Number(e.code==='ArrowDown'||e.code==='KeyS')
      if(e.repeat&&!((x||y)&&g.stage==='aim'))return
      if(e.code==='Escape'){
        if(g.stage==='pick'||g.paused)current.current.end(false)
        else if(g.stage==='aim')select()
        else if(g.stage==='home')current.current.end(true)
        else pause()
        return
      }
      if(e.code==='KeyK'){current.current.toggle();return}
      if(e.code==='KeyP'){pause();return}
      if(e.code==='Space'||e.code==='Enter'){primary();return}
      if(g.paused||!g.ready)return
      if(g.stage==='pick'){
        if(x)choose(x<0?0:1)
        if(y)label(y)
      }else if(g.stage==='aim'){
        if(x)point(toss.aim+x)
        if(y)power(toss.power+y)
      }else if(g.stage==='home'){
        if(e.code==='KeyR')release(g,true)
        if(e.code==='KeyT')prepare()
      }
    }
    window.addEventListener('keydown',key,true)
    return ()=>{clearInterval(loop);window.removeEventListener('keydown',key,true)}
  },[])
  const call=cue(toss,shot.first)
  const left=shot.first-g.t
  const finished=g.t>=shot.end
  const now=Math.abs(left)<=19
  const whistleVisible=running&&!finished&&!g.replay&&g.toss.call===-1&&left>=-31
  const called=call==='On the bounce'
  const line=pick?(g.returning?'“Your champion’s here!”':theo?'Your old roommate wants to know who you’re backing.':'Pick a runner and give her a racing name.'):
    aim?(toss.power===0?'A low bounce favors a quick start.':toss.power===1?'Whistle on the first bounce for a burst of speed.':'Blue has the legs for a long chase.'):
    won?(shot.lead===toss.favorite?'She’s brought the ball straight to you.':pet+' would like another go.'):
    finished?(shot.gap<.28?'“By a nose!”':'“Here she comes!”'):
    !g.replay&&call?(called?pet+' heard you!':call+'. She’s on her own.'):
    g.t<0?'“Ready… ”':left>19?'Whistle when the ball hits the grass.':now?'Now!':'“Look at those ears!”'
  const title=pick?'Pick a favorite':aim?'Line up the throw':won?'A wet tennis ball':g.replay?'Instant replay':'On the grass'
  const countdown=Math.max(0,left/hz)
  const dismiss=()=>{if(won)end(true);else if(running)pause();else end(false)}
  return <div ref={ui} role="dialog" aria-modal="true" aria-label="Call the dog races" class="races" tabIndex={-1} data-phase={stage} data-ready={g.ready} data-tip={call} data-favorite={pet} data-winner={won?winner:''}>
    <div class="race-sky" onPointerDown={drag} onPointerMove={drag} onPointerUp={drag} onPointerCancel={drag} onLostPointerCapture={()=>active.current=undefined}/>
    <section class="race-top">
      <div class="race-name"><small><Flag size={14}/>Crissy Field</small><strong>{title}</strong></div>
      <div class="race-switch">
        <button aria-label={sound?'Mute':'Sound on'} onClick={toggle}>{sound?<Volume2/>:<VolumeX/>}</button>
        <button aria-label={won?'Take the ball back':running?'Pause the race':'Leave the grass'} onClick={dismiss}>{won?<Check/>:running?<Pause/>:<X/>}</button>
      </div>
    </section>
    {pick&&g.ready&&g.pins.map(([x,y],i)=><button class="race-pin" aria-label={i?'Back the blue collar':'Back the red collar'} aria-pressed={toss.favorite===i}
      style={{left:x*100+'%',top:y*100+'%'}} onClick={()=>choose(i)}><i/>{named(toss,i)}</button>)}
    <section class="race-controls">
      {!g.ready?<div class="race-entry">{g.missed?'The dogs didn’t load. Close and try again.':'Looking for the terriers…'}</div>:
      <>
        <div class="race-entry">
          <div class="race-speech"><b>{pick?toss.favorite?'Blue collar · Long strides':'Red collar · Fast starter':aim?pet+' · '+goals[toss.power]:finished?winner+' wins':g.replay?'Call it again':theo?'Your old roommate':'From the sideline'}</b>
          <span>{g.replay&&!finished?'Watch the catch in slow motion.':line}</span></div>
          {pick&&<div class="race-pair">
            <button onClick={()=>choose(0)} aria-pressed={toss.favorite===0}>Red</button>
            <button onClick={()=>choose(1)} aria-pressed={toss.favorite===1}>Blue</button>
          </div>}
          {aim&&<button onClick={select} aria-label="Change dog"><ArrowLeft/>Choose again</button>}
        </div>
        {pick&&<div class="race-actions">
          <div class="race-words"><button onClick={()=>label(-1)} aria-label="Previous racing name"><ChevronLeft/></button>
          <strong aria-live="polite">{pet}</strong>
          <button onClick={()=>label(1)} aria-label="Next racing name"><ChevronRight/></button></div>
          <button class="race-go" onClick={primary}>Take the ball <ArrowRight/></button>
        </div>}
        {aim&&<div class="race-actions">
          <div class="race-words">
            <button onClick={()=>point(toss.aim-3)} aria-label="Aim left"><ArrowLeft/></button>
            {goals.map((n,i)=><button onClick={()=>power(i)} aria-pressed={i===toss.power}>{n}</button>)}
            <button onClick={()=>point(toss.aim+3)} aria-label="Aim right"><ArrowRight/></button>
          </div>
          <button class="race-go" onClick={()=>{ui.current?.focus();primary()}}>Let fly <ArrowUpRight/></button>
        </div>}
        {won&&<div class="race-actions">
          <div class="race-words"><button onClick={()=>release(g,true)}><Play/>Replay</button>
          <button onClick={select}><RotateCcw/>Another throw</button></div>
          <button class="race-go" onClick={primary}>{g.act?'Keep the name':'Back to Crissy'} <Check/></button>
        </div>}
        {whistleVisible&&<button class="race-go whistle" data-now={now} disabled={g.t<0} onClick={primary}>
          <Wind/>Whistle <kbd>Space</kbd><span>{now?'Now':countdown.toFixed(1)+' s'}</span>
          <i style={{width:clamp(1-left/shot.first,0,1)*100+'%'}}/>
        </button>}
        {pick&&<small class="race-price">{g.act?g.act.minutes+' min · Free':'Play again · No time passes'}</small>}
      </>}
    </section>
    {g.paused&&<div class="race-pause"><div><strong>On the sideline</strong>
      <button class="race-go" onClick={pause}><Play/>Continue</button>
      <button onClick={select}>New throw</button>
      <button onClick={()=>end(false)}>Leave without saving</button>
    </div></div>}
  </div>
}
