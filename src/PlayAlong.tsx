import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Music2,Play,RotateCcw,X,Volume2,VolumeX,Check} from 'lucide-preact'
import {SessionBeat,beat,measure,bars,ending,type Tap} from './waltz'
import {type Act,type World,playAlongAct} from './world'

type Props={w:World;band:SessionBeat;audible:boolean;toggle:()=>void;shake:()=>void;play?:Act;finish:(a?:Act)=>void}
const cues:Record<Tap,string>={steady:'Right on one',early:'A little early',late:'Just behind',listen:'After the clicks',again:'Once per bar'}

export function PlayAlong({w,band,audible,toggle,shake,play,finish}:Props){
  const [mode,set]=useState<'ready'|'go'|'end'>('ready')
  const [cue,say]=useState('Three clicks, then in')
  const track=useRef<SVGSVGElement>(null)
  const label=useRef<HTMLElement>(null)
  const end=()=>finish(mode==='end'&&play?playAlongAct(w,band.score):undefined)
  const start=()=>{band.start();say('Three clicks, then in');set('go')}
  const tap=()=>{
    if(mode!=='go'||!band.running)return
    shake()
    say(cues[band.tap()])
  }
  useLayoutEffect(()=>{
    band.active=true
    return ()=>{band.active=false}
  },[])
  useLayoutEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.metaKey||e.altKey||e.ctrlKey||!['Space','Escape'].includes(e.code))return
      e.stopImmediatePropagation();e.preventDefault()
      if(e.repeat)return
      if(e.code==='Escape')finish()
      else if(mode==='ready')start()
      else if(mode==='go')tap()
      else end()
    }
    document.addEventListener('keydown',handle,true)
    return ()=>document.removeEventListener('keydown',handle,true)
  })
  useEffect(()=>{
    if(mode!=='go')return
    let frame=0,last=-2
    const draw=()=>{
      if(band.ended){set('end');return}
      const sec=band.sec,n=Math.floor(sec/measure),take=Math.round(sec/measure)
      const lane=track.current
      if(lane){
        lane.dataset.measure=String(take)
        lane.dataset.phase=String(Math.round((sec-take*measure)*1000))
        const strokes=lane.querySelectorAll('circle')
        for(let i=0;i<strokes.length;i++){
          const dot=strokes[i],q=n*3-2+i
          const x=124+(q-sec/beat)*62
          const accent=q%3===0&&q>=0&&q<bars*3
          const played=accent&&band.counts[q/3]
          const color=played?'#8ce2bf':accent?'#ffd382':q<0?'#f9f6ee':'#989182'
          dot.setAttribute('cx',String(x));dot.setAttribute('r',String(q>=bars*3?0:accent?9.6:q<0?6:4))
          dot.setAttribute('fill',color)
        }
        const inRange=Math.abs(sec-take*measure)<.203&&take>=0&&take<bars
        lane.classList.toggle('beat-now',inRange)
      }
      if(label.current)label.current.textContent=sec<0?'Count in':sec>ending?'Hold':'Bar '+Math.min(n+1,bars)+' / '+bars+'  ·  '+band.score+' in time'
      if(n>=0&&n!==last){last=n;if(n===0&&!band.counts[0])say('Now')}
      frame=requestAnimationFrame(draw)
    }
    frame=requestAnimationFrame(draw)
    return ()=>cancelAnimationFrame(frame)
  },[mode])
  return <section class="jam waltz" aria-label="Join the band">
    <header class="jam-top">
      <div><b><Music2 size={17}/>Last Dance</b><small>Tambourine · 3/4</small></div>
      <button onClick={toggle} aria-label={audible?'Mute music':'Turn sound on'}>{audible?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      <button onClick={()=>finish()} aria-label="Leave rehearsal"><X size={18}/></button>
    </header>
    <div class="jam-console">
      {mode==='ready'?<>
        <b>Come in on one</b>
        <p>Three clicks to start. Shake once each time a gold dot passes through the ring.</p>
        <div class="jam-finish"><button onClick={()=>finish(play)}>Just listen{play?' · 35m':''}</button>
        <button onClick={start}><Play size={16}/>Count me in <kbd>Space</kbd></button></div>
      </>:mode==='go'?<>
        <div class="waltz-tally"><small ref={label}>Count in</small><b>{cue}</b></div>
        <svg ref={track} viewBox="0 0 356 46" aria-hidden="true">
          <path d="M0 23H356" stroke="#f7dbac44"/>
          <ellipse cx="124" cy="23" rx="17" ry="17" stroke="#ffe9be" stroke-width="2" fill="#ffffff11"/>
          {Array.from({length:12},(_,i)=><circle key={i} cx="-64" cy="23"/>)}
        </svg>
        <button class="shake-now" aria-label="Shake" onPointerDown={e=>{e.preventDefault();tap()}} onClick={e=>{if(!e.detail)tap()}}>Shake <kbd>Space</kbd></button>
      </>:<>
        <b>{band.score>=10?'The band plays an encore':band.score>=5?'You found the beat':band.score?'The drummer gives you a nod':'A good seat for the set'}</b>
        <p>{band.score} of 12 downbeats. {play?band.score>=10?'They sign the music for you.':'The pianist slips you a copy of the score.':'Play again any time.'}</p>
        <div class="jam-finish"><button onClick={start}><RotateCcw size={15}/>Again</button>
        <button onClick={end}><Check size={16}/>{play?'Finish the set · 35m':'Done'}</button></div>
      </>}
    </div>
  </section>
}
