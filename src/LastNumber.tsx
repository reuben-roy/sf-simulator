import {useLayoutEffect,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,Check,Play,RotateCcw,Volume2,VolumeX,X} from 'lucide-preact'
import type {Act,World} from './world'
import {person} from './people'
import {type SessionBeat,beat} from './waltz'
import {callFor,chorus,line,moves,partner,duetAct,Duet} from './turns'
import './duet.css'
type Props={w:World;band:SessionBeat;routine:Duet;audible:boolean;toggle:()=>void;finish:(a?:Act)=>void}

export function LastNumber({w,band,routine,audible,toggle,finish}:Props){
  const other=person(partner(w)).name
  const [mode,set]=useState<'ready'|'go'|'end'>('ready')
  const [tick,update]=useState(-4)
  const [,draw]=useState(0)
  const ask=callFor(tick),next=ask>=0?line[ask]-1:0
  const current=routine.routine
  function start(){
    update(-4);set('go')
    routine.reset();band.start()
  }
  function step(choice:0|1){
    if(mode!=='go'||!band.running)return
    routine.call(band.sec/beat,choice)
    draw(n=>n+1)
  }
  useLayoutEffect(()=>{
    band.active=routine.active=true
    routine.reset()
    const timer=setInterval(()=>{
      update(band.sec/beat)
      if(band.ended)set('end')
    },47)
    return ()=>{clearInterval(timer);band.active=routine.active=false}
  },[])
  useLayoutEffect(()=>{
    const press=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(!/^(Key[AD]|ArrowLeft|ArrowRight|Space|Escape)$/.test(e.code))return
      if(e.code==='Space'&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape')finish()
      else if(e.code==='Space'){
        if(mode==='ready')start()
        else if(mode==='end')finish(duetAct(w,routine.script))
      }else step(e.code==='KeyA'||e.code==='ArrowLeft'?0:1)
    }
    document.addEventListener('keydown',press,true)
    return ()=>document.removeEventListener('keydown',press,true)
  })
  const bump=current[2]==='1'
  return <section class="dance-stage" aria-label="Surprise duet" data-state={mode} data-cue={ask}>
    <header><div>Doreen & Cora</div>
      <button onClick={toggle} aria-label={audible?'Mute music':'Turn sound on'}>{audible?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      <button onClick={()=>finish()} aria-label="Leave the dance"><X size={18}/></button>
    </header>
    <div class="dance-cue">
      {mode==='ready'?<>
        <h3>The surprise duet</h3>
        <p>Choose the next steps as the music plays. Let {other} lead whenever you like.</p>
        <button class="dance-action" onClick={start}><Play size={15}/>Take the floor <kbd>Space</kbd></button>
      </>:mode==='go'?<>
        <div class="dance-tempo"><span>{ask<0?bump?'Elbows up':'Bow together':chorus[ask]}</span>
          <div>{[0,1,2].map(i=><i key={i} class={(Math.floor(tick)+6)%3===i?'step-on':''}/>)}</div>
          <span>{ask<0?'Last turn':routine.steps[ask]==='-'?other+' leads':'You lead'}</span>
        </div>
        {ask>=0&&<>
          <div class="dance-limits"><i style={{width:100*Math.max(0,Math.min(1,(next-tick)/(ask===0?8.36:12)))+'%'}}/></div>
          <div class="dance-pick">{moves[ask].map((label,i)=>
            <button class={current[ask]===String(i)?'dance-action':''} aria-pressed={current[ask]===String(i)} key={label} onClick={()=>step(i?1:0)}>
              {!i&&<ArrowLeft size={16}/>}{label}{i===1&&<ArrowRight size={16}/>}
            </button>)}</div>
        </>}
      </>:<>
        <h3>{bump?'They kept the bump':'Shoulder to shoulder'}</h3>
        <p>{duetAct(w,routine.script).outcome}</p>
        <div class="dance-pick">
          <button onClick={start}><RotateCcw size={15}/>Again</button>
          <button class="dance-action" onClick={()=>finish(duetAct(w,routine.script))}><Check size={17}/>Finish · 10m</button>
        </div>
      </>}
    </div>
  </section>
}
