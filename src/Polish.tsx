import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Bird,Brush,Check,Flower,Hand,PaintBucket,RotateCcw,Sun,Sunset,Undo2,Volume2,VolumeX,Waves,X} from 'lucide-preact'
import {bottle,capacity,digits,swatches,bottleNames,enamel,unit,simplifyMark,polish,manicure,type Brushwork} from './sisters'
import {manicureSpace,type PaintView} from './manicure'
import type {Act,World} from './world'
import type {createStreetSound} from './sound'
import type {XY} from './terrain'
import './polish.css'

type Props={w:World;play?:Act;remember?:boolean;finish:(a?:Act)=>void;sound:ReturnType<typeof createStreetSound>|null;toggleSound:()=>void}
function Span(){
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round">
    <path d="M1 16h22M5 4v17M19 4v17M1 12l4-6q7 12 14 0l4 6M9 11v5m6-5v5"/>
  </svg>
}
const drawing=[Sunset,Sun,Span,Flower,Waves,Brush,PaintBucket,Bird]
const hints=['Place the sun anywhere.','Tap to add a sun.','Tap to place the towers.','Dot flowers along the edge.','Tap to move the waterline.','Hold and drag to draw.','Tap to cover the nail.','Dot in three gulls.']
const chooseInk=[1,2,0,3,4,3,0,7]

export function BirthdayColors(props:Props){
  const {w,remember,sound,toggleSound,play}=props
  const dialog=useRef<HTMLDialogElement>(null),surface=useRef<HTMLCanvasElement>(null),panel=useRef<HTMLDivElement>(null)
  const active=useRef(props);active.current=props
  const [state]=useState<PaintView>(()=>({
    finger:4,close:false,ink:1,tool:0,height:130,last:-2000,
    saved:remember?polish(w.flags.dee):[]
  }))
  const box=useRef<ReturnType<typeof manicureSpace>>()
  const history=useRef<{work:Brushwork[];finger:number}[]>([]).current
  const track=useRef<{id:number;path:XY[]}>()
  const [rev,set]=useState(0),[failed,fail]=useState(false),[confirm,ask]=useState(false)
  const [flash,say]=useState('')
  const filled=state.saved.length>0
  const repeat=!!w.flags.dee
  const remaining=capacity-bottle(state.saved).length
  const refresh=()=>{set(a=>a+1);say('')}
  function point(finger:number){
    state.close=finger>=0
    if(finger>=0)state.finger=finger
    state.pointer=undefined;state.sample=undefined;track.current=undefined
    refresh()
  }
  function select(tool:number){
    if(tool===7&&!repeat){say('Dee is bringing a toothpick next time.');return}
    state.tool=tool;state.ink=chooseInk[tool]
    sound?.clack(5)
    refresh()
  }
  function changeInk(i:number){
    state.ink=i;sound?.clack(2+i%4)
    refresh()
  }
  const valid=()=>state.saved.length&&play&&!remember&&!confirm&&!failed
  function close(){
    if(!remember&&filled&&!failed)ask(true)
    else active.current.finish()
  }
  function finish(){
    if(!valid())return
    active.current.finish(manicure(w,play,bottle(state.saved)))
  }
  function replace(next:Brushwork[]){
    if(bottle(next).length>capacity){say('Out of space. Undo a mark or wipe a nail.');return}
    if(history.length>=100)history.shift()
    history.push({work:state.saved,finger:state.finger});state.saved=next
    sound?.bread(1);refresh()
  }
  function wipe(){
    const rest=state.saved.filter(s=>s.finger!==state.finger)
    if(rest.length!==state.saved.length)replace(rest)
  }
  function undo(){
    if(!history.length)return
    const last=history.pop()!
    state.saved=last.work
    point(last.finger)
  }
  function stamp(mark:Brushwork){
    const prior=mark.tool===6||mark.tool===0?state.saved.filter(p=>p.finger!==mark.finger):state.saved
    replace([...prior,mark])
    state.last=performance.now()
  }
  const make=(path:XY[]):Brushwork=>({finger:state.finger,tool:state.tool,ink:state.ink,path})
  function pointer(e:PointerEvent){
    const canvas=surface.current
    if(!box.current||!canvas||confirm||failed)return
    const xy=box.current.hit(e.clientX,e.clientY,state.close?state.finger:-1)
    if(e.type==='pointerdown'){
      if(track.current||e.button!==0)return
      if(!state.close){
        if(xy)point(xy.index)
        else say('Tap a nail, or pick a finger below.')
        return
      }
      if(remember){point(-1);return}
      if(!xy){say('Aim for the polished part of the nail.');return}
      say('')
      canvas.setPointerCapture(e.pointerId)
      canvas.focus()
      track.current={id:e.pointerId,path:[]}
    }
    const t=track.current
    if(!t||!xy||t.id!==e.pointerId)return
    const next:XY=[unit(xy.uv[0]),unit(xy.uv[1])]
    const last=t.path.at(-1)
    if(last&&Math.hypot(last[0]-next[0],last[1]-next[1])<.019)return
    state.pointer=next
    t.path=state.tool===5?simplifyMark([...t.path,next]):[next]
    state.sample=make(t.path)
  }
  function release(e:PointerEvent){
    if(e.pointerId!==track.current?.id)return
    track.current=undefined
    if(state.sample&&e.type==='pointerup')stamp(state.sample)
    state.sample=undefined;state.last=performance.now()
  }
  useLayoutEffect(()=>{
    const modal=dialog.current!
    modal.showModal();surface.current?.focus()
    return ()=>modal.close()
  },[])
  useEffect(()=>{
    const canvas=surface.current!
    let slot=0,ended=false,previous=0
    const broken=()=>{if(!ended)fail(true)}
    canvas.addEventListener('webglcontextlost',broken)
    try{
      const view=box.current=manicureSpace(canvas)
      let dirty=-1,settle=0
      const render=(at:number)=>{
        if(ended)return
        const dt=Math.min(.1,(at-previous)/1000)
        previous=at
        const live=active.current
        if(panel.current)state.height=panel.current.getBoundingClientRect().height+14
        const stamp=canvas.clientWidth*10000+canvas.clientHeight+state.height*.317+state.last*.127+state.finger*.048+Number(state.close)*9.1+state.saved.length
        if(dirty!==stamp||state.sample){dirty=stamp;settle=at+1050}
        if(at<settle||state.sample)view.render(state,dt,at)
        if(!canvas.dataset.ready)canvas.dataset.ready='true'
        if(!remember)live.sound?.update({mode:'room',cabin:true,speed:0,wet:false,night:false,washer:true})
        slot=requestAnimationFrame(render)
      }
      view.ready.then(()=>{if(!ended)slot=requestAnimationFrame(render)}).catch(broken)
    }catch{broken()}
    return ()=>{
      ended=true;cancelAnimationFrame(slot);canvas.removeEventListener('webglcontextlost',broken)
      box.current?.dispose();box.current=undefined
    }
  },[])
  useLayoutEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return
      e.stopImmediatePropagation()
      if((e.code==='Enter'||e.code==='Space')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
      e.preventDefault()
      if(confirm||failed){
        if(e.code==='Escape'){if(failed)props.finish();else ask(false)}
        return
      }
      if(track.current||e.repeat&&!e.code.startsWith('Arrow'))return
      if(e.code==='Escape'){if(state.close)point(-1);else close();return}
      if(e.code==='KeyK'){toggleSound();return}
      if(e.code==='KeyH'){point(state.close?-1:state.finger);return}
      if(/^Digit[1-5]$/.test(e.code)){point(Number(e.code.slice(-1))-1);return}
      if(e.code==='BracketRight'||e.code==='BracketLeft'){point((state.finger+(e.code==='BracketRight'?1:4))%5);return}
      if(remember)return
      if(e.code==='KeyZ'){undo();return}
      if(e.code==='KeyR'){wipe();return}
      if(e.code==='Enter'){finish();return}
      if(!state.close){if(e.code==='Space')point(state.finger);return}
      if(e.code==='KeyT'){select((state.tool+1)%(repeat?8:7));return}
      if(e.code==='KeyC'){changeInk((state.ink+1)%8);return}
      const [x,y]=state.pointer||[.48,.477]
      if(e.code==='Space')stamp(make([[x,y]]))
      else if(e.code.startsWith('Arrow')){
        state.pointer=[unit(x+.046*(Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'))),unit(y+.046*(Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp')))]
        state.last=performance.now()+790
      }else return
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  },[rev,confirm,failed,sound])
  const title=remember?'Five little paintings':'Birthday colors'
  const cue=remember?'Tap any nail for a closer look.':repeat?'“I brought a toothpick. For the birds.”':'“Can you fit a sunset on my pinkie?”'
  const finger=digits[state.finger]
  return <dialog ref={dialog} class="lacquer" aria-label={title} onCancel={e=>{e.preventDefault();close()}} data-close={state.close} data-count={state.saved.length} data-nail={finger} data-saved={!!remember}>
    <canvas ref={surface} tabIndex={0} aria-label="Dee’s hand. Pick a nail, then paint it." onPointerDown={pointer} onPointerMove={pointer} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}/>
    <div class="lacquer-head">
      <div><strong>{title}</strong><small>{remember?'Imani & Dee · Ingleside':'Imani & Dee · 55 min'}</small></div>
      <div class="lac-buttons">
        <button onClick={toggleSound} aria-label={sound?'Mute':'Sound on'}>{sound?<Volume2/>:<VolumeX/>}</button>
        <button aria-label="Put the polish away" onClick={close}><X/></button>
      </div>
    </div>
    <div class="palette" ref={panel}>
      <section class="polish-note">
        {state.close?<><button class="whole-hand" onClick={()=>point(-1)} aria-label="Show all five"><Hand/>All five</button>
          <div><strong>{finger}</strong><small>{flash||(remember?'Tap to see the set.':hints[state.tool])}</small></div></>:
          <div class="dee-note"><strong>{remember?'From Dee':filled?'Dee':'On the kitchen floor'}</strong>
            <small>{flash||(filled&&!remember?'“My turn. I’ll do that one on your thumbs.”':cue)}</small></div>}
        {state.close&&!remember&&<div class="lac-buttons">
          <button aria-label="Undo last mark" onClick={undo} disabled={!history.length}><Undo2/></button>
          <button aria-label={'Wipe '+finger} onClick={wipe} disabled={!state.saved.some(p=>p.finger===state.finger)}><RotateCcw/></button>
        </div>}
      </section>
      <section class="polish-menu">
        {state.close&&!remember?<div class="polish-tools">{drawing.map((Icon,i)=>
          <button aria-label={swatches[i]} title={i===7&&!repeat?'Dee will bring a toothpick next time.':hints[i]} data-later={i===7&&!repeat}
             aria-pressed={state.tool===i} key={i} onClick={()=>select(i)}><Icon/><small>{swatches[i]}</small></button>)}</div>:
          <div class="polish-fingers">{digits.map((n,i)=><button key={i} title={n+' ('+(i+1)+')'} onClick={()=>point(i)}>{n}</button>)}</div>}
        <div class="polish-actions">
          {state.close&&!remember&&<div class="polish-inks">{enamel.map((tone,i)=><button key={tone} aria-label={bottleNames[i]} aria-pressed={state.ink===i} title={bottleNames[i]} onClick={()=>changeInk(i)}><i style={{background:tone}}/></button>)}</div>}
          {remember?<button class="polish-cta" onClick={close}>Back to bag</button>:
            filled?<button class="polish-cta" onClick={finish}><Check/>Trade hands</button>:
            !state.close?<button class="polish-cta" onClick={()=>point(4)}>Paint the pinkie</button>:null}
        </div>
      </section>
      {!remember&&remaining<16&&<div class="polish-room">Space for {Math.floor(remaining/4)} more small marks. Undo to free up room.</div>}
    </div>
    {(failed||confirm)&&<div class="polish-confirm">
      <div><h3>{failed?'The hand didn’t load':'Leave the paint behind?'}</h3>
      <p>{failed?'Close the polish and open Birthday colors to try again.':'Your changes will be lost. No time will pass.'}</p>
      <div class="lac-buttons">{!failed&&<button onClick={()=>ask(false)}>Keep painting</button>}
      <button class="polish-cta" onClick={()=>props.finish()}>{failed?'Close':'Leave without saving'}</button></div>
    </div></div>}
  </dialog>
}
