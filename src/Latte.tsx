import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Check,Coffee,RotateCcw,Undo2,X} from 'lucide-preact'
import type {WalkIn} from './room-move'
import type {MilkCounter} from './pour-bar'
import {crema,example,froth,pourFrom,sampler,savePour,wet} from './milk'
import {maxMarks,addMark,undoStroke,type Mark} from './postcard'
import {day,player,latteAct,type World,type Act} from './world'
import './latte.css'

export function LatteCard({code,cups}:{code:string;cups:number}){
  const image=useRef<HTMLCanvasElement>(null)
  useLayoutEffect(()=>{
    const art=crema(256)
    const ctx=image.current!.getContext('2d')!
    const stamp=ctx.createImageData(256,256)
    stamp.data.set(art.render(pourFrom(code)));ctx.putImageData(stamp,0,0)
  },[code])
  return <div class="latte-card">
    <canvas ref={image} width="256" height="256" aria-label="My last latte"/>
    <div><b>The Coffee Window</b><small>Castro Street · {cups} {cups===1?'cup':'cups'}</small>
      <span>{Array.from({length:6},(_,i)=><i key={i}>{i<((cups-1)%6+1)?<Check size={14}/>:null}</i>)}</span>
    </div>
  </div>
}

type Props={world:World;room:WalkIn;bar:MilkCounter;finish:(a?:Act)=>void;sound:()=>void}
export function Latte({world:w,room,bar,finish,sound}:Props){
  const [ink,choose]=useState(0),[size,count]=useState(0),[busy,wait]=useState(false)
  const [recipe,select]=useState(-1)
  const marks=useRef<Mark[]>([])
  const pen=useRef({x:.5,y:.5,pointer:-1,frame:0,down:false,joined:false}).current
  const l=player(w)
  const practiced=l.marks.latte===day(w.now)
  const free=practiced||l.cash<5
  function display(){
    count(marks.current.length)
    bar.show(marks.current)
  }
  function rest(){
    pen.pointer=-1;pen.down=pen.joined=false
    bar.dip(1.193,.71,0,false)
  }
  useLayoutEffect(()=>{
    bar.begin();rest()
    return ()=>{cancelAnimationFrame(pen.frame);bar.close()}
  },[])
  function dot(join:boolean){
    if(!marks.current.length&&ink===2)return
    const point={x:Math.round(pen.x*127)/127,y:Math.round(pen.y*127)/127,ink,join}
    if(addMark(marks.current,point)){pen.joined=true;display();select(-1)}
    bar.dip(pen.x,pen.y,ink,true)
  }
  function erase(all=false){
    cancelAnimationFrame(pen.frame);pen.frame=0;wait(false);rest();select(-1)
    if(all)marks.current=[]
    else undoStroke(marks.current)
    if(!marks.current.length)choose(0)
    display()
  }
  function pointer(e:PointerEvent){
    if(pen.frame)return
    const el=e.currentTarget as HTMLElement
    if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture'){
      if(e.pointerId===pen.pointer)rest()
      return
    }
    const at=bar.hit(e.clientX,e.clientY,el,room.camera)
    if(!at){if(pen.down)pen.joined=false;bar.dip(1.212,.71,0,false);return}
    if(e.type==='pointerdown'){
      if(pen.pointer!==-1||pen.down||e.button!==0)return
      sound();el.setPointerCapture(pen.pointer=e.pointerId);pen.down=true;pen.joined=false
    }
    if(pen.pointer!==-1&&e.pointerId!==pen.pointer)return
    pen.x=at.x;pen.y=at.y
    if(pen.down)dot(pen.joined)
    else bar.dip(pen.x,pen.y,ink,false)
  }
  function sample(i:number){
    const steps=example(i)
    const begin=performance.now()
    const delay=matchMedia('(prefers-reduced-motion:reduce)').matches?0:44
    erase(true);select(i);sound();wait(true)
    function draw(now:number){
      const end=delay?Math.min(steps.length,Math.max(1,1+Math.floor((now-begin)/delay))):steps.length
      const p=steps[end-1]
      if(end!==marks.current.length){
        marks.current=steps.slice(0,end)
        display()
        if(p.ink!==steps[end-2]?.ink||!p.join)sound()
      }
      if(end===steps.length){rest();pen.frame=0;wait(false);return}
      bar.dip(p.x,p.y,p.ink,true)
      pen.frame=requestAnimationFrame(draw)
    }
    pen.frame=requestAnimationFrame(draw)
  }
  useLayoutEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      const digit=Number(e.key)
      const arrow=e.code.startsWith('Arrow')
      if(!['Escape','KeyZ','Space'].includes(e.code)&&!arrow&&!(digit>=1&&digit<=3))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.code==='Escape'){if(!e.repeat)finish();return}
      if(e.repeat&&!arrow||pen.pointer!==-1||pen.frame)return
      if(e.code==='KeyZ'){erase();return}
      if(digit>0){if(digit!==3||size>0)choose(digit-1);return}
      if(arrow){
        const x=pen.x+.025*(Number(e.code==='ArrowRight')-Number(e.code==='ArrowLeft'))
        const y=pen.y+.025*(Number(e.code==='ArrowDown')-Number(e.code==='ArrowUp'))
        if(!wet(x,y))return
        pen.x=x;pen.y=y
        if(pen.down)dot(pen.joined)
        else bar.dip(x,y,ink,false)
      }else if(!pen.down){pen.down=true;dot(false);sound()}
    }
    const end=(e:KeyboardEvent)=>{if(e.code==='Space'&&pen.pointer<0&&pen.down)rest()}
    document.addEventListener('keydown',key,true)
    document.addEventListener('keyup',end,true)
    window.addEventListener('blur',rest)
    return ()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('keyup',end,true);window.removeEventListener('blur',rest)}
  })
  const full=size>=maxMarks
  return <section class="latte" aria-label="Latte art" data-marks={size} data-busy={busy}>
    <div class="mug-area" onPointerDown={pointer} onPointerMove={pointer} onPointerUp={pointer} onPointerCancel={pointer} onLostPointerCapture={pointer}/>
    <header>
      <div><Coffee size={23}/><span><b>The Coffee Window</b><small>{free?'Free practice':'Latte art · Castro'}</small></span></div>
      <button title="Undo (Z)" aria-label="Undo stroke" disabled={!size||busy} onClick={()=>erase()}><Undo2 size={20}/></button>
      <button title="Clear" aria-label="Fresh cup" disabled={!size&&!busy} onClick={()=>erase(true)}><RotateCcw size={18}/></button>
      <button title="Leave (Esc)" aria-label="Leave coffee bar" onClick={()=>finish()}><X size={19}/></button>
    </header>
    <div class="milk-recipes">
      <strong>Try a pour</strong>
      {sampler.map((s,i)=><button key={s} aria-pressed={recipe===i} onClick={()=>sample(i)}>{s}</button>)}
    </div>
    <footer>
      <div aria-live="polite">{busy?'Pouring the '+sampler[recipe].toLowerCase():full?'Cup full · Undo to add another stroke':
        ink===2?'Drag the pick through the foam':<><span>Drag inside the cup</span><kbd>or arrows + Space</kbd></>}</div>
      <article>
        {froth.map((label,i)=><button key={i} disabled={busy||!size&&i===2} aria-pressed={ink===i} onClick={()=>choose(i)}>{label}</button>)}
        <button class="order-latte" disabled={busy||!size} onClick={()=>finish(free?undefined:latteAct(w,savePour(marks.current)))}>
          {free?'Done':'Keep · $5 · 10m'}<Check size={16}/>
        </button>
      </article>
    </footer>
  </section>
}
