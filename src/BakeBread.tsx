import {useLayoutEffect,useState,useRef} from 'preact/hooks'
import {Check,X,RotateCcw,RotateCw,Undo2,MoveRight} from 'lucide-preact'
import {loafAct,type World,type Act} from './world'
import {type Cut,type Bake,encodeBake,decodeBake,patterns,limit,shades} from './bakebook'
import type {BakeBench} from './bake-bench'
import type {WalkIn} from './room-move'
import './bread.css'

type Props={world:World;bench:BakeBench;room:WalkIn;play?:Act;finish:(a?:Act)=>void;sound:(n:number)=>void}
type Step='fold'|'score'|'oven'|'cool'
type At={u:number;v:number}
const starts=Object.keys(patterns)
const span=(a:At,b:At)=>Math.hypot(b.u-a.u,b.v-a.v)
const fresh:Bake={cut:[],heat:1,oblong:false}
export function BakeBread({world:w,bench,room,play,finish,sound}:Props){
  const [step,stage]=useState<Step>('fold')
  const [folds,count]=useState(0)
  const [current,set]=useState<Bake>(fresh)
  const [busy,lock]=useState(false)
  const [drag,draw]=useState(false)
  const [hint,note]=useState('')
  const [progress,rise]=useState(0)
  const moving=useRef(0)
  const field=useRef<HTMLDivElement>(null)
  const pointer=useRef({id:-1,u:-.556,v:.461,begin:null as At|null})
  const pos=pointer.current
  const last=useRef<Cut|undefined>()
  function animate(ms:number,frame:(t:number)=>void,done:()=>void){
    if(moving.current)return
    const t0=performance.now()
    const tick=(t:number)=>{
      const n=bench.reduced?1:Math.min(1,Math.max(0,(t-t0)/ms))
      frame(n)
      if(n>=1){moving.current=0;lock(false);done()}
      else moving.current=requestAnimationFrame(tick)
    }
    lock(true)
    moving.current=requestAnimationFrame(tick)
  }
  const fold=(dx=0,dz=-1)=>{
    if(step!=='fold'||moving.current)return
    pos.begin=null
    sound(0)
    animate(864,t=>bench.stretch(folds,t,dx,dz),()=>{
      count(folds+1)
      if(folds===2){stage('score');bench.hide()}
    })
  }
  const setStyles=(part:Partial<Bake>)=>{
    const next={...current,...part}
    stage('score')
    set(next)
    note('')
    pos.begin=null;pos.id=-1;last.current=undefined;draw(false)
    bench.hide();bench.prepare(next)
  }
  function ready(){
    if(step!=='oven'&&step!=='score')return
    cancelAnimationFrame(moving.current)
    moving.current=0
    lock(false);rise(1)
    bench.finish();stage('cool')
    sound(3)
  }
  function bake(){
    if(step!=='score'||moving.current||!current.cut.length)return
    pos.begin=null;pos.id=-1;last.current=undefined
    const baked=decodeBake(encodeBake(current))
    set(baked);bench.hide();bench.prepare(baked)
    stage('oven');bench.heat(0)
    sound(2)
    animate(3560,t=>{bench.heat(t);rise(Math.round(t*100)/100)},ready)
  }
  function move(q:At){
    pos.u=q.u;pos.v=q.v
    if(pos.begin&&span(pos.begin,q)>.132){
      const line:Cut=[pos.begin.u,pos.begin.v,pos.u,pos.v]
      if(current.cut.length<limit){
        last.current=line
        bench.prepare({...current,cut:current.cut.concat([line])})
      }
    }
    bench.knife(pos.u,pos.v,!!pos.begin)
  }
  function begin(q:At){
    if(current.cut.length>=limit){note('Undo a cut to make room.');return}
    note('');draw(true);last.current=undefined
    pos.begin={u:q.u,v:q.v}
    move(q)
  }
  function lift(){
    if(!pos.begin)return
    const s=last.current
    if(s&&current.cut.length<limit){setStyles({cut:current.cut.concat([s])});sound(1)}
    else{
      pos.begin=null;draw(false)
      note('Make a longer cut, or choose a pattern.')
      bench.hide()
    }
  }
  function contact(e:PointerEvent){
    if(busy||step==='cool'||step==='oven')return
    const el=field.current!
    const point=bench.hit(e.clientX,e.clientY,el,room.camera)
    if(!point)return
    if(e.type==='pointerdown'){
      if(!point.inside||pos.id!==-1)return
      el.setPointerCapture(e.pointerId)
      pos.id=e.pointerId
      if(step==='fold')pos.begin={u:point.u,v:point.v}
      else begin(point)
    }else if(e.type==='pointermove'){
      if(step==='score'&&pos.id===-1){
        if(!point.inside)bench.hide()
        else move(point)
      }else if(pos.id===e.pointerId&&pos.begin){
        if(step==='fold'){
          const t=Math.min(1,span(pos.begin,point)*.63)
          bench.stretch(folds,t*.69,point.u-pos.begin.u,point.v-pos.begin.v)
        }else move(point)
      }
    }else if(e.pointerId===pos.id){
      pos.id=-1
      if(e.type!=='pointerup'){
        pos.begin=null;draw(false)
        if(step==='fold')bench.stretch(folds,0,0,0)
        else{bench.prepare(current);bench.hide()}
        return
      }
      if(step==='fold'&&pos.begin){
        const start=pos.begin
        const n=span(start,point)
        if(n<.18)fold()
        else fold((point.u-start.u)/n,(point.v-start.v)/n)
      }else{
        move(point);lift()
      }
    }
  }
  function close(show:boolean){
    finish(play?loafAct(w,encodeBake(current),show):undefined)
  }
  useLayoutEffect(()=>{
    bench.prepare(fresh)
    bench.stretch(0,0,0,0)
    return ()=>{cancelAnimationFrame(moving.current);bench.close()}
  },[])
  useLayoutEffect(()=>{
    const handle=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      const key=e.code
      const n=Number(e.key)-1
      if(!['Escape','Space','KeyZ','KeyB','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)&&!(n>=0&&n<4))return
      e.stopImmediatePropagation();e.preventDefault()
      if(key==='Escape'){finish();return}
      const arrow=key.startsWith('Arrow')
      if(e.repeat&&!arrow)return
      if(step==='fold'&&key==='Space')fold()
      if(step==='oven'&&key==='Space')ready()
      if(step==='cool'&&arrow)bench.rotate(key==='ArrowLeft'?-.19:.19)
      if(step!=='score'||busy)return
      if(key==='KeyZ')setStyles({cut:current.cut.slice(0,-1)})
      if(key==='KeyB')bake()
      if(n>=0&&n<4)setStyles({cut:patterns[starts[n]]})
      if(key==='Space')pos.begin?lift():begin(pos)
      if(arrow){
        const u=pos.u+(key==='ArrowLeft'?-.105:key==='ArrowRight'?.105:0)
        const v=pos.v+(key==='ArrowUp'?-.105:key==='ArrowDown'?.105:0)
        const m=Math.max(1,Math.hypot(u,v)/.933)
        move({u:u/m,v:v/m})
      }
    }
    document.addEventListener('keydown',handle,true)
    return ()=>document.removeEventListener('keydown',handle,true)
  })
  const {oblong,heat,cut}=current
  const heading=step==='fold'?'Shape a loaf':step==='score'?'Score the dough':step==='oven'?'In the oven':shades[heat]+' crust'
  const prompt=step==='fold'?'Pull an edge across the dough':step==='score'?hint||(drag?'Lift to finish the cut':'Drag the blade, or choose a pattern'):
    step==='oven'?'Watch the cuts open':play?'Keep your loaf or sign the window card':'Practice · No time passes'
  return <section class="bake-loaf" data-stage={step} data-cuts={cut.length} data-folds={folds} aria-label="Early Bird workbench">
    <div class="flour-board" ref={field} onPointerDown={contact} onPointerMove={contact} onPointerUp={contact} onPointerCancel={contact} onLostPointerCapture={contact} onPointerLeave={()=>{if(step==='score'&&pos.id===-1)bench.hide()}}/>
    <header class="bread-heading">
      <div class="bake-text" aria-live="polite"><b>{heading}</b><small>{prompt}</small></div>
      {step==='score'&&<button disabled={!cut.length} title="Undo (Z)" aria-label="Undo last cut" onClick={()=>setStyles({cut:cut.slice(0,-1)})}><Undo2 size={19}/></button>}
      <button aria-label="Step away from the dough" onClick={()=>finish()}><X size={19}/></button>
    </header>
    <div class="bread-tools">
      {step==='fold'&&<>
        <div class="bake-strip">{[false,true].map((o,i)=><button key={i} aria-pressed={o===oblong} disabled={busy} onClick={()=>{
          const next={...current,oblong:o};set(next);bench.prepare(next)
        }}>{o?'Oval':'Round'}</button>)}</div>
        <div class="bake-start">{play&&<button onClick={()=>finish(play)}>Quick bake · 35m</button>}
          <button class="bake-primary" disabled={busy} onClick={()=>fold()}>Fold {folds+1} of 3 <kbd>Space</kbd></button></div>
      </>}
      {step==='score'&&<>
        <div class="bake-options">
          <div class="bake-strip">{starts.map((name,n)=><button key={name} title={name+' ('+(n+1)+')'} aria-pressed={cut===patterns[name]} onClick={()=>setStyles({cut:patterns[name]})}>{name}</button>)}</div>
          <span class="score-keys">Arrows to move · Space to start and finish a cut</span>
        </div>
        <div class="bake-start">
          <button class="bake-color" aria-label="Change crust" onClick={()=>setStyles({heat:(heat+1)%3})}><i data-bake={heat}/>{shades[heat]}</button>
          <button class="bake-primary" onClick={bake} disabled={!cut.length||drag}>Bake <kbd>B</kbd></button>
        </div>
      </>}
      {step==='oven'&&<><progress aria-label="Baking" value={progress} max={1}/><button class="bake-primary" onClick={ready}>Skip <kbd>Space</kbd></button></>}
      {step==='cool'&&<>
        <div class="bake-strip">
          <button aria-label="Turn loaf left" onClick={()=>bench.rotate(-.638)}><RotateCcw size={18}/></button>
          <button aria-label="Turn loaf right" onClick={()=>bench.rotate(.638)}><RotateCw size={18}/></button>
        </div>
        {play?<div class="bake-start">
          <button onClick={()=>close(false)}>Take home · 35m</button>
          <button class="bake-primary" onClick={()=>close(true)}>Window · 35m <MoveRight size={17}/></button>
        </div>:<button class="bake-primary" onClick={()=>finish()}><Check size={17}/>Done</button>}
      </>}
    </div>
  </section>
}


export function BakersMark({code,date,name}:{code:string;date:string;name:string}){
  const {cut,heat,oblong}=decodeBake(code)
  const x=oblong?43:34,y=oblong?25:33
  const pattern=starts.find(which=>encodeBake({oblong,heat,cut:patterns[which]})===code)
  return <div class="bakers-mark">
    <svg width="100" height="80" viewBox="-50 -40 100 80" role="img" aria-label={(oblong?'Oval':'Round')+' loaf with '+cut.length+(cut.length===1?' score':' scores')}>
      <g transform="rotate(-13)" fill="none" stroke="currentColor">
        <ellipse rx={x} ry={y} strokeWidth=".9"/>
        <ellipse rx={x-3} ry={y-3} strokeWidth=".7" strokeDasharray="2 2"/>
        {cut.map(([a,b,c,d],i)=>{
          const u=(a+c)*x*.5,v=(b+d)*y*.5,t=Math.atan2((d-b)*y,(c-a)*x)
          const h=Math.cos(t)*4,p=Math.sin(t)*4
          return <path key={i} d={'M'+a*x+' '+b*y+'Q'+(u+p)+' '+(v-h)+' '+c*x+' '+d*y+'Q'+(u-p)+' '+(v+h)+' '+a*x+' '+b*y} fill="currentColor" strokeWidth=".2"/>
        })}
      </g>
    </svg>
    <div><b>Baked by {name}</b><span>{shades[heat]} crust · {pattern||'Freehand'}</span><span>{date}</span></div>
  </div>
}
