import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,CheckCheck,ChevronRight,MapPin,MessageCircle,X} from 'lucide-preact'
import {partner} from './turns'
import {Keepsake} from './Keepsake'
import {Avatar} from './Avatar'
import {person} from './people'
import {place} from './places'
import {clock,day,days,disabled,dollars,duration,here,localSpot,type Act,type World} from './world'
import {activityPhone,doors,lastSong,nextDay,weddingIntro,weddingParty} from './saturday'
import './wedding.css'

const snapshot:Record<number,string>={
  23:'Eighty hot meals. This is your first solo order.',
  18:'Your home is parked outside the gig.',
  25:'You have the one key to a dry room.',
  28:'Your oldest partner dances for the last time.',
  22:'You can cover a deposit. You barely know the couple.',
  10:'Tonight you’d like to put the camera down.',
  41:'One wedding would pay for a semester of film.'
}
export function TheInvitation({play,back}:{play:(id:number)=>void,back:()=>void}){
  const sheet=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{sheet.current?.showModal()},[])
  return <dialog class="invitation" aria-label="Choose a life for Saturday" ref={sheet} onCancel={back}>
    <div class="invited">
      <section>
        <button type="button" onClick={back}><ArrowLeft size={17}/> Back</button>
        <div class="savethedate">
          <div>Saturday at 3:40 pm</div>
          <h1>Eighty for<br/><i>dinner<span>.</span></i></h1>
          <p>A pipe bursts at a wedding hall on 24th Street. The guests arrive at six.</p>
        </div>
      </section>
      <section class="guest-list">
        <h2>Whose phone rings?</h2>
        <p>Play their side. Switch lives when your paths cross.</p>
        {weddingParty.map(id=><button type="button" key={id} onClick={()=>play(id)}>
          <Avatar id={id} size={49}/><span><b>{person(id).name}</b><small>{snapshot[id]}</small></span><ChevronRight size={17}/>
        </button>)}
      </section>
    </div>
  </dialog>
}

type Props={
  world:World
  run:import('./world').Run
  dance?:()=>void
  acts:Act[]
  token:string
  take:(a:Act)=>void
  close:()=>void
  change:()=>void
  route:(key:string)=>void
}
function Receipt({read,sent}:{read?:number,sent:boolean}){
  const [arrived,deliver]=useState(!sent)
  useLayoutEffect(()=>{
    if(!sent||arrived)return
    const timer=setTimeout(()=>deliver(true),1150)
    return ()=>clearTimeout(timer)
  },[sent,arrived])
  return <div class="message-receipt" aria-live="polite">{arrived&&read!==undefined?<><CheckCheck size={14}/>Read {clock(read)}</>:'Delivered'}</div>
}
export function WeddingCall({world:w,run,dance,acts,token,close,take,change,route}:Props){
  const lead=w.lead,b=w.wedding!
  const location=localSpot(here(w))??here(w)
  const log=w.log.at(-1)!
  const reply=(token.startsWith('saturday:')&&token!=='saturday:prep')||token.startsWith('trays:')||token.startsWith('print-reply:')||token.startsWith('photo:')
  const other=reply&&log.active&&log.who===lead&&log.other
  const options=acts.filter(a=>a.group==='wedding'||a.group==='picture')
  const photos=activityPhone(w)
  const signup=w.now<doors
  const address=b.ceremony==='restaurant'?'mina':'hall'
  const destination=b.ceremony&&location.key!==address&&w.now<lastSong&&!(lead===18&&b.reply!=='lift')?address:''
  const later=w.now>=nextDay
  const body=useRef<HTMLDivElement>(null)
  const [history,all]=useState(false)
  useLayoutEffect(()=>{
    if(body.current)body.current.scrollTop=0
    all(false)
  },[w.step])
  const now=photos.at(-1)
  const subject=reply&&token!=='saturday:ask'?log.text:weddingIntro(w)
  return <div class="call-underlay" onClick={close}>
    <div class="call-scenery">
      <div><MapPin size={15}/>{location.name}</div>
      <b>{person(lead).name}</b>
      <p>{subject}</p>
    </div>
    <section class="wedding-line" onClick={e=>e.stopPropagation()}>
      <header>
        <Avatar id={lead} size={39}/>
        <div><b>{person(lead).name}</b><small>{days[day(w.now)%7]} · {clock(w.now)} · {dollars(w.people[lead].cash)}</small></div>
        <button aria-label="Put phone away" onClick={close}><X size={18}/></button>
      </header>
      <div class="line-content" ref={body}>
        <div class="line-small">{subject}</div>
        <div class="call-context">
          <b>{later?'After the wedding':signup?'Dinner at six':'The reception'}</b>
          <small>{signup?duration(doors-w.now)+' left':b.plates+' dinners served'}</small>
        </div>
        {photos.length>2&&<button class="older-calls" onClick={()=>all(!history)}>{history?'Show latest':'Earlier messages · '+(photos.length-2)}</button>}
        {photos.slice(history?0:-2).map((m,i)=>{
          const mine=m.from===lead
          const ask=m.from===23&&m.to===18&&b.asked===m.time
          const from=mine?m.to:m.from
          return <div key={m.time+'-'+m.index+'-'+i} class={'call-bubble'+(mine?' mine':'')}>
            <span>{mine?'To ':''}{person(from).name} · {day(m.time)!==day(w.now)?days[day(m.time)%7]+' ':''}{clock(m.time)}</span>
            <div>{!mine&&<Avatar id={from} size={26}/>}<p>{m.body}</p></div>
            {m.photo&&<Keepsake w={w} run={run} step={m.index}/>}
            {ask&&(mine||b.read!==undefined)&&<Receipt read={b.read} sent={now===m&&token==='saturday:ask'}/>}
          </div>
        })}
        {other&&<button class="other-end" onClick={change}>
          <Avatar id={other} size={34}/><span>Play as {person(other).name}<small>New save · Same moment</small></span>
          <ArrowRight size={17}/>
        </button>}
        <div class="wedding-options">
          {dance&&!!partner(w)&&<button onClick={dance}><span>Dance with {person(partner(w)).name}<small>The surprise duet · 10m</small></span><ChevronRight size={16}/></button>}
          {options.map(a=>{
            const reason=disabled(w,a)
            return <button onClick={()=>take(a)} disabled={!!reason} key={a.id} data-choice={a.id}>
              <span>{a.label}<small>{reason||[duration(a.minutes),a.cost&&(a.cost>0?'+':'−')+dollars(Math.abs(a.cost)),a.hint].filter(Boolean).join(' · ')}</small></span>
              <ChevronRight size={16}/>
            </button>
          })}
          {destination&&<button onClick={()=>route(destination)}><MapPin size={17}/><span>Get directions<small>{place(destination).name} · {place(destination).hood}</small></span><ChevronRight size={16}/></button>}
        </div>
      </div>
      <button class="line-return" onClick={close}>{signup?'Look around':'Back to '+location.name}<ArrowRight size={16}/></button>
    </section>
  </div>
}
export function WeddingLink({open,small=false}:{open:()=>void,small?:boolean}){
  return <button type="button" class={small?'reopen-call':'choice wedding-link'} onClick={open}>
    <MessageCircle size={17}/><span>Eighty for dinner{!small&&<small>Wedding messages & arrangements</small>}</span><ChevronRight size={15}/>
  </button>
}
