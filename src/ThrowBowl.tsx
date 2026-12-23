import {useEffect,useLayoutEffect,useRef,useState} from 'preact/hooks'
import {ArrowLeft,ArrowRight,ArrowUp,ArrowDown,Undo2,RotateCcw,Volume2,VolumeX,Pause,Play,X,Paintbrush,ScanEye,Check} from 'lucide-preact'
import {glazes,packClay,freshClay,pullClay,refine,shapeNames,throwPot,limit,widthAt,type Piece,type Vessel,companion,unpackClay,vesselName} from './pottery'
import {throwing,type WheelState} from './throwing'
import {Curio} from './Curio'
import {potterySet} from './stoneware'
import {type Act,type World,disabled,duration,dollars,days,day,clock} from './world'
import type {createStreetSound} from './sound'
import './pottery.css'

type Props={w:World;play?:Act;finish:(a?:Act)=>void;toggleSound:()=>void;sound:ReturnType<typeof createStreetSound>|null}
export function forWheel(w:World,a:Act){
  return a.id==='studio-class'||w.lead===6&&a.id==='routine'
}
function readyAt(t:number){return days[day(t)%7]+' at '+clock(t)}
export function PotteryCard({w,piece:p}:{w:World;piece:Piece}){
  const ready=w.now>=p.ready
  const pair=companion(w,p)
  const shape=unpackClay(p.code)
  const detail=(p.taken===undefined?(ready?'Ready to pick up. ':'Collect '+readyAt(p.ready)+'. ')+(p.potter===6?'Open Today or visit the shelf. ':'Visit the shelf in Dogpatch. '):'')+
     (pair===0?'June made the matching gravy boat. ':pair===1?'The little one is for olives. ':
       shape.dip>3?'The lip still slopes to one side. ':'Smooth all the way around. ')+shape.height+' mm tall.'
  return <Curio title={p.taken!==undefined?vesselName(p):ready?'the fired bowl':'the drying bowl'} detail={detail}
    origin="Open studio · Dogpatch" setup={()=>potterySet(w,p)}/>
}

export function Pottery(props:Props){
  const {w,play,sound,toggleSound}=props
  const stage=useRef<HTMLDialogElement>(null)
  const surface=useRef<HTMLCanvasElement>(null)
  const current=useRef(props);current.current=props
  const view=useRef<ReturnType<typeof throwing>>()
  const [failed,error]=useState(false)
  const [k]=useState<WheelState>(()=>({
    vessel:freshClay(),glaze:false,level:8,touching:false,angle:1.88,focus:0,
    spin:!matchMedia('(prefers-reduced-motion: reduce)').matches,high:false,touchUntil:0,
  }))
  const history=useRef<Vessel[]>([]).current
  const [,force]=useState(0)
  const refresh=()=>force(v=>v+1)
  const input=useRef<{id:number;x:number;y:number;side:number;scale:number;from:Vessel;stroke:number;add:boolean}>()
  const [prompt,ask]=useState(false)
  const paid=play&&!disabled(w,play)?play:undefined
  const bill=paid?[duration(paid.minutes),paid.cost?dollars(-(paid.cost||0)):''].filter(Boolean).join(' · '):'Free practice'
  const canShare=!!paid&&w.lead===6
  const exit=()=>{
    k.touching=false;input.current=undefined
    if(history.length)ask(true)
    else current.current.finish()
  }
  function save(before:Vessel){
    history.push(before)
    if(history.length>96)history.shift()
  }
  function guide(){
    k.focus=performance.now()+1420
    if(!k.glaze)k.touchUntil=performance.now()+698
    refresh()
  }
  function change(v:Vessel){
    save(k.vessel);k.vessel=v;guide()
  }
  function row(offset:number){k.level=limit(k.level+offset,0,k.glaze?11:8);guide()}
  function stroke(value:number,draw?:boolean){
    const before=k.vessel.bands
    const bit=1<<value
    const bands=draw===undefined?before^bit:draw?before|bit:before&~bit
    if(before!==bands){
      k.vessel={...k.vessel,bands}
      current.current.sound?.bread(1)
    }
    guide()
  }
  function widen(d:number){change(pullClay(k.vessel,k.level,d,0))}
  function lift(d:number){change(pullClay(k.vessel,k.level,0,d))}
  function undo(){k.vessel=history.pop()??k.vessel;guide()}
  function reset(){
    change(k.glaze?{...k.vessel,bands:0}:freshClay())
    k.level=8
  }
  function color(i:number){
    if(k.vessel.glaze===i)return
    save(k.vessel)
    k.vessel={...k.vessel,glaze:i};k.focus=0
    current.current.sound?.clack(3+i);refresh()
  }
  function changeMode(){
    k.touching=false;input.current=undefined
    k.glaze=!k.glaze;k.level=8;k.focus=0;k.touchUntil=0
    current.current.sound?.bread(2);refresh()
  }
  function stop(e?:PointerEvent){
    if(e&&input.current?.id!==e.pointerId)return
    input.current=undefined;k.touching=false
    k.focus=0;k.touchUntil=performance.now()+263
    refresh()
  }
  function pointer(e:PointerEvent){
    if(!e.isPrimary||!view.current||!surface.current?.dataset.ready)return
    const down=e.type==='pointerdown'
    if(!down&&input.current?.id!==e.pointerId)return
    if(down){
      if(e.button!==0)return
      const el=surface.current!
      el.setPointerCapture(e.pointerId)
      el.focus()
      const q=view.current.hit(e.clientX,e.clientY)
      const level=k.glaze?limit(Math.round((q.row-.117)*12.9),0,11):Math.round(q.row*8)
      k.level=level
      const add=!(k.vessel.bands&(1<<level))
      input.current={id:e.pointerId,x:e.clientX,y:e.clientY,from:k.vessel,side:q.side,scale:q.scale,stroke:level,add}
      k.touching=true
      if(k.glaze){save(k.vessel);stroke(level,add)}
      else guide()
      return
    }
    const q=input.current!
    if(!k.glaze){
      if(k.vessel===q.from)save(q.from)
      k.vessel=pullClay(q.from,k.level,(e.clientX-q.x)*q.side*q.scale,(q.y-e.clientY)*q.scale)
      guide()
    }else{
      const {row}=view.current.hit(e.clientX,e.clientY)
      const target=limit(Math.round((row-.117)*12.9),0,11)
      if(q.stroke===target)return
      const dir=target>q.stroke?1:-1
      for(let n=q.stroke+dir;n*dir<=target*dir;n+=dir)stroke(n,q.add)
      k.level=q.stroke=target
    }
  }
  function finish(send=false){
    current.current.sound?.clack(6)
    current.current.finish(paid?throwPot(w,paid,packClay(k.vessel),send):undefined)
  }
  useLayoutEffect(()=>{
    const box=stage.current!
    box.showModal()
    surface.current?.focus()
    return ()=>box.close()
  },[])
  useLayoutEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      const code=e.code
      if(e.altKey||e.metaKey||e.ctrlKey||code==='Tab'||code==='KeyK')return
      if((code==='Space'||code==='Enter')&&e.target instanceof HTMLButtonElement&&e.target.matches(':focus-visible'))return
      e.stopImmediatePropagation()
      if(prompt||failed){
        if(e.key==='Escape'){e.preventDefault();failed?props.finish():ask(false)}
        return
      }
      e.preventDefault()
      if(e.target instanceof HTMLButtonElement)surface.current?.focus()
      if(e.repeat&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS'].includes(code))return
      if(code==='Escape')exit()
      else if(code==='KeyZ')undo()
      else if(code==='KeyR')reset()
      else if(code==='KeyG')changeMode()
      else if(code==='KeyC'){k.high=!k.high;refresh()}
      else if(code==='KeyP'){k.spin=!k.spin;refresh()}
      else if(code==='ArrowUp')row(1)
      else if(code==='ArrowDown')row(-1)
      else if(code==='Enter'){if(k.glaze)finish();else changeMode()}
      else if(!k.glaze){
        if(code==='ArrowLeft')widen(-5)
        if(code==='ArrowRight')widen(5)
        if(code==='KeyW')lift(5)
        if(code==='KeyS')lift(-5)
        if(code==='KeyF')change(refine(k.vessel))
      }else{
        if(code==='ArrowLeft'||code==='ArrowRight')color((k.vessel.glaze+(code==='ArrowLeft'?3:1))%4)
        if(/Digit[1-4]/.test(code))color(+code[5]-1)
        if(code==='Space'){save(k.vessel);stroke(k.level)}
        if(code==='KeyJ'&&canShare)finish(true)
      }
    }
    window.addEventListener('keydown',onKey,true)
    return ()=>window.removeEventListener('keydown',onKey,true)
  })
  useEffect(()=>{
    const canvas=surface.current!
    let prev=0,frame=0,bad=false
    const lose=()=>{bad=true;error(true)}
    const run=(now:number)=>{
      if(bad||!view.current)return
      const dt=prev?Math.min(.073,(now-prev)*.001):.06
      prev=now
      try{
        const speed=view.current.render(k,dt)
        current.current.sound?.update({mode:'room',cabin:true,speed:0,wet:false,night:false,wheel:{speed,press:k.touching&&!k.glaze}})
      }catch{lose();return}
      frame=requestAnimationFrame(run)
    }
    const release=()=>stop()
    try{
      view.current=throwing(canvas,w.lead)
      canvas.addEventListener('webglcontextlost',lose)
      frame=requestAnimationFrame(run)
    }catch{lose()}
    window.addEventListener('blur',release)
    return ()=>{
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',lose)
      window.removeEventListener('blur',release)
      view.current?.dispose();view.current=undefined
    }
  },[])
  const v=k.vessel
  const band=!!(v.bands&(1<<k.level))
  const dim=2*Math.round(widthAt(v,k.glaze?1:k.level/8))+' × '+v.height+' mm'
  return <dialog class="pottery" aria-label="Potter’s wheel" ref={stage} data-step={k.glaze?'glaze':'shape'}
      data-dip={v.dip} data-size={dim} data-bands={v.bands} onCancel={e=>{e.preventDefault();exit()}}>
    <canvas tabIndex={0} aria-label="Drag the clay in or out and pull up to raise the wall" ref={surface}
      onPointerDown={pointer} onPointerMove={pointer} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}/>
    <div class="clay-top">
      <div class="clay-location"><strong>Open studio</strong><small>Dogpatch · {bill}</small></div>
      <div class="clay-nav">
        <button aria-pressed={k.high} title="View from above (C)" aria-label="Change angle" onClick={()=>{k.high=!k.high;refresh()}}><ScanEye/></button>
        <button title="Wheel speed (P)" aria-label={k.spin?'Stop wheel':'Start wheel'} onClick={()=>{k.spin=!k.spin;refresh()}}>{k.spin?<Pause/>:<Play/>}</button>
        <button title="Sound (K)" aria-label={sound?'Mute':'Sound on'} onClick={toggleSound}>{sound?<Volume2/>:<VolumeX/>}</button>
        <button aria-label="Leave the wheel" onClick={exit}><X/></button>
      </div>
    </div>
    <div class="clay-panel">
      <div class="clay-readout">
        <div><b>{k.glaze?glazes[v.glaze].name:shapeNames[k.level]+' · '+dim}</b>
          <small>{k.glaze?'Paint rings on the side or leave it plain.':v.dip<3?'A smooth lip. Keep pulling or glaze it.':'Drag the wall out or up. Keep the dip or smooth it.'}</small>
        </div>
        <div class="clay-tools">
          <button title="Undo (Z)" aria-label="Undo" disabled={!history.length} onClick={undo}><Undo2/></button>
          <button title="Start over (R)" aria-label={k.glaze?'Clear rings':'Start over'} onClick={reset}><RotateCcw/></button>
        </div>
      </div>
      <div class="clay-buttons">
        <div class="clay-level">
          <button title="Move down (↓)" aria-label="Move lower" onClick={()=>row(-1)}><ArrowDown/></button>
          <button title="Move up (↑)" aria-label="Move higher" onClick={()=>row(1)}><ArrowUp/></button>
          {k.glaze?<button class="stamp" aria-pressed={band} title="Paint or erase a ring (Space)" onClick={()=>{save(v);stroke(k.level)}}>{band?'Erase':'Ring'}</button>:<>
            <button title="Narrow (←)" aria-label="Narrow" onClick={()=>widen(-6)}><ArrowLeft/></button>
            <button title="Widen (→)" aria-label="Widen" onClick={()=>widen(6)}><ArrowRight/></button>
            <button title="Raise (W)" onClick={()=>lift(7)}>Raise</button>
            <button title="Lower (S)" onClick={()=>lift(-7)}>Lower</button>
          </>}
        </div>
        {!k.glaze?<div class="clay-confirm">
          <button title="Smooth wall and level rim (F)" onClick={()=>change(refine(v))}>Smooth rim</button>
          <button class="pot-primary" title="Try glazes (G)" onClick={changeMode}><Paintbrush/>Glaze</button>
        </div>:<>
          <div class="clay-hues">{glazes.map((g,i)=><button key={i} aria-label={g.name} aria-pressed={i===v.glaze} title={g.name+' ('+(i+1)+')'}
            onClick={()=>color(i)}><i style={{background:g.chip}}/></button>)}</div>
          <div class="clay-confirm">
            <button title="Back to the wheel (G)" onClick={changeMode}>Reshape</button>
            {canShare&&<button title="Fire and show June (J)" onClick={()=>finish(true)}>Show June</button>}
            <button class="pot-primary" title="Send to the kiln (Enter)" onClick={()=>finish()}><Check/>{paid?'Fire bowl':'Done'}</button>
          </div>
        </>}
      </div>
    </div>
    {(failed||prompt)&&<div class="clay-dialog"><div>
      <h3>{failed?'The wheel stopped':'Put the clay back?'}</h3>
      <p>{failed?'The 3D view is unavailable. Leave the wheel and try again.':'You’ll lose this shape. It won’t cost any time or money.'}</p>
      {!failed&&<button class="pot-primary" onClick={()=>ask(false)}>Keep working</button>}
      <button onClick={()=>props.finish()}>Leave the wheel</button>
    </div></div>}
  </dialog>
}
