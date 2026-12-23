import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Brush,Check,ChevronRight,Download,Mail,RotateCcw,Undo2,X} from 'lucide-preact'
import type {WalkIn} from './room-move'
import type {Easel} from './easel'
import {day,cardAct,friends,type Act,type World} from './world'
import {person} from './people'
import {Avatar} from './Avatar'
import {postcard} from './watercolor'
import {addMark,inscriptions,maxMarks,packCard,pigments,undoStroke,washes,type Painting} from './postcard'
import './watercolor.css'

function download(c:HTMLCanvasElement,painter:number,date:number){
  const a=document.createElement('a')
  a.href=c.toDataURL('image/png')
  a.download='Ferry Building · '+person(painter).name+' · Day '+(date+1)+'.png'
  a.click()
}
export function Postcard({code,painter,date}:{code:string;painter:number;date:number}){
  const sheet=useRef<HTMLCanvasElement>(null)
  const name=person(painter).name
  useLayoutEffect(()=>postcard(sheet.current!,code,painter,name,date+1),[code,painter,date,name])
  return <button class="bay-card" title="Save PNG" aria-label={'Save watercolor by '+name} onClick={()=>download(sheet.current!,painter,date)}>
    <canvas ref={sheet} aria-label={'Ferry Building in watercolor by '+name}/><Download size={16}/>
  </button>
}

type Props={world:World;room:WalkIn;board:Easel;play?:Act;finish:(a?:Act)=>void}
const suggestions=[0,6,1,2,5],elevations=[.212,.451,.721,.546]
const newSheet=(plain=false):Painting=>({layers:[],pen:[],plain})
export function Watercolor({world:w,room,board,play,finish}:Props){
  const [hue,pick]=useState(0),[send,address]=useState(false),[text,write]=useState(0)
  const [,refresh]=useState(0)
  const [open,ask]=useState<'leave'|'fresh'|''>('')
  const [moving,start]=useState(false)
  const version=useRef(newSheet()),brush=useRef({x:.29,y:.29,pointer:-1,stroke:false,frame:0,progress:0})
  const pen=brush.current,art=version.current
  const index=art.layers.length
  const ink=index===4||art.plain
  const touched=index||art.pen.length
  const done=ink&&!!touched
  const available=done&&!!play
  const dayNo=day(w.now)
  const contacts=friends(w)
  function update(){
    if((art.plain&&art.pen.length)||art.layers.length===4)board.ready(art)
    else board.render(art)
    refresh(n=>n+1)
  }
  function stop(){
    cancelAnimationFrame(pen.frame)
    pen.frame=0
    pen.progress=0;pen.pointer=-1;pen.stroke=false
    board.dab();start(false)
  }
  useLayoutEffect(()=>{
    board.render(art)
    return ()=>{cancelAnimationFrame(pen.frame);board.close()}
  },[])
  function reset(){
    stop()
    art.plain=!art.plain
    art.pen=[];art.layers=[]
    pick(art.plain?5:suggestions[0])
    ask('')
    update()
  }
  function undo(){
    stop()
    if(art.pen.length)undoStroke(art.pen)
    else if(art.layers.length)pick(art.layers.pop()!)
    update()
  }
  function sweep(progress:number){
    pen.progress=progress
    const p=progress*Math.PI*4
    const x=index===3?.101+.434*progress:progress
    const y=elevations[index]+.035*Math.sin(p)-.02*Math.sin(p*2.3)
    board.dab(x,y,hue)
    board.render(art,index,hue,index===3?Math.min(1,.118+.879*progress):progress)
  }
  function wash(){
    if(ink||pen.frame||pen.pointer!==-1)return
    const from=pen.progress
    const begin=performance.now()
    start(true)
    const speed=matchMedia('(prefers-reduced-motion: reduce)').matches?1:842
    const step=(ms:number)=>{
      const v=from+Math.max(0,ms-begin)/speed
      if(v<1){sweep(v);pen.frame=requestAnimationFrame(step);return}
      pen.frame=0
      art.layers.push(hue)
      pick(suggestions[index+1])
      stop()
      update()
    }
    pen.frame=requestAnimationFrame(step)
  }
  function mark(join:boolean){
    if(addMark(art.pen,{x:pen.x,y:pen.y,ink:hue,join}))update()
    board.dab(pen.x,pen.y,hue)
  }
  function touch(e:PointerEvent){
    if(pen.frame||send||open)return
    const el=e.currentTarget as HTMLElement
    if(e.type==='pointerup'||e.type==='pointercancel'||e.type==='lostpointercapture'){
      if(e.pointerId!==pen.pointer)return
      pen.pointer=-1
      if(!ink&&e.type==='pointerup')wash()
      else{stop();update()}
      return
    }
    const at=board.hit(e.clientX,e.clientY,el,room.camera)
    if(!at)return
    if(e.type==='pointerdown'){
      if(pen.pointer!==-1||e.button!==0)return
      el.setPointerCapture(pen.pointer=e.pointerId)
      pen.stroke=false;start(true)
    }
    if(e.pointerId!==pen.pointer)return
    pen.x=at.x;pen.y=Math.min(.91,at.y)
    if(ink){
      mark(pen.stroke)
      pen.stroke=true
    }else sweep(Math.min(.994,Math.max(pen.progress,pen.x)))
  }
  function save(){
    if(!done)return
    const canvas=document.createElement('canvas')
    postcard(canvas,packCard(art),w.lead,person(w.lead).name,dayNo+1)
    download(canvas,w.lead,dayNo)
  }
  function leave(){
    if(send){address(false);return}
    if(open){ask('');return}
    if(touched||pen.frame){stop();update();ask('leave')}
    else finish()
  }
  function keep(id=0){
    if(available)finish(cardAct(w,packCard(art),id,id?text:0))
  }
  useLayoutEffect(()=>{
    function key(e:KeyboardEvent){
      if(e.altKey||e.metaKey||e.ctrlKey)return
      const code=e.code
      if(code==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)leave();return}
      if(send||open||!(/^(Digit[1-7]|KeyZ|Arrow(Left|Right|Up|Down)|Space)$/.test(code)))return
      e.preventDefault();e.stopImmediatePropagation()
      if(pen.frame||pen.pointer!==-1||e.repeat&&!code.startsWith('Arrow'))return
      if(code==='KeyZ')undo()
      if(code.startsWith('Digit')){pick(Number(code.slice(5))-1);board.dab()}
      if(code==='Space'){
        if(ink){if(!e.repeat){pen.stroke=true;mark(false)}}
        else wash()
      }
      if(code.startsWith('Arrow')){
        const dx=Number(code==='ArrowRight')-Number(code==='ArrowLeft')
        const dy=Number(code==='ArrowDown')-Number(code==='ArrowUp')
        if(!ink){pick((hue+dx+dy+7)%7);return}
        pen.x=Math.max(.013,Math.min(.988,pen.x+dx*.018))
        pen.y=Math.max(.019,Math.min(.91,pen.y+dy*.028))
        if(pen.stroke)mark(true)
        else board.dab(pen.x,pen.y,hue,.015)
      }
    }
    const end=(e:KeyboardEvent)=>{if(e.code==='Space'){pen.stroke=false;board.dab()}}
    const release=()=>{pen.stroke=false;board.dab()}
    document.addEventListener('keydown',key,true)
    document.addEventListener('keyup',end,true)
    window.addEventListener('blur',release)
    return ()=>{document.removeEventListener('keydown',key,true);document.removeEventListener('keyup',end,true);window.removeEventListener('blur',release)}
  })
  const title=ink?art.plain?'Freehand':'Finishing touches':(index+1)+' of 4 · '+washes[index]
  const prompt=art.pen.length===maxMarks?'Page full · Undo a stroke to make space':ink?'Draw on the paper':'Brush across the page'
  return <section class="paint-bay" aria-label="Ferry Building watercolor" data-washes={index} data-marks={art.pen.length}>
    <div class="paint-area" onPointerDown={touch} onPointerMove={touch} onPointerUp={touch} onPointerCancel={touch} onLostPointerCapture={touch}/>
    <div class="paint-bar">
      <div class="paint-title" aria-live="polite"><strong>{title}</strong><small>{prompt}<span>{ink?' · Arrows and Space':' · Pick a color'}</span></small></div>
      <button onClick={()=>touched?ask('fresh'):reset()} disabled={moving} aria-label={art.plain?'Use ferry sketch':'Use blank paper'}><RotateCcw size={17}/><span>{art.plain?'Ferry sketch':'Blank paper'}</span></button>
      <button onClick={undo} disabled={!touched||moving} aria-label="Undo last stroke" title="Undo (Z)"><Undo2 size={18}/></button>
      {done&&<button disabled={moving} aria-label="Save PNG" onClick={save}><Download size={18}/></button>}
      <button aria-label="Leave the easel" onClick={leave}><X size={20}/></button>
    </div>
    <div class="paint-controls">
      <div class="paint-set" aria-label="Pigments">
        {pigments.map(([name,c],i)=><button key={name} type="button" disabled={moving} aria-label={name} aria-pressed={hue===i} title={name+' ('+(i+1)+')'} onClick={()=>{pick(i);board.dab()}}><i style={{background:c}}>{i===hue&&<Check size={18}/>}</i></button>)}
      </div>
      <div class="paint-actions">
        {!ink&&<button class="paint-main" disabled={moving} onClick={wash} aria-label={'Paint '+washes[index]}><Brush size={18}/>{moving?'Painting…':'Paint '+washes[index].toLowerCase()}<kbd>Space</kbd></button>}
        {ink&&!done&&<b>Make a mark</b>}
        {done&&play&&<>
          <button disabled={moving} onClick={()=>keep()}>Keep · 35m</button>
          {!!contacts.length&&<button disabled={moving} class="paint-main" onClick={()=>{board.dab();address(true)}}><Mail size={17}/> Send · 35m</button>}
        </>}
        {done&&!play&&<button class="paint-main" disabled={moving} onClick={()=>{save();finish()}}>Save practice PNG</button>}
      </div>
    </div>
    {send&&<div class="room-back" onClick={()=>address(false)}><div class="room-tray" onClick={e=>e.stopPropagation()}>
      <div class="row"><h3>Write on the back</h3><button aria-label="Back to painting" onClick={()=>address(false)}><X size={18}/></button></div>
      {inscriptions.map((line,n)=><button class="inscription" key={line} aria-pressed={n===text} onClick={()=>write(n)}>{line}{n===text&&<Check size={16}/>}</button>)}
      <h4>Send to a friend · 35m</h4>
      {contacts.map(p=><button key={p.id} class="indoor-action" aria-label={'Send watercolor to '+p.name} onClick={()=>keep(p.id)}><Avatar id={p.id} size={32}/><b>{p.name}</b><ChevronRight size={16}/></button>)}
    </div></div>}
    {open&&<div class="room-back" onClick={()=>ask('')}><div class="room-tray" onClick={e=>e.stopPropagation()}>
      <div class="row"><h3>Discard this painting?</h3></div>
      <button class="indoor-action" onClick={()=>ask('')}>Keep painting<Brush size={18}/></button>
      <button class="indoor-action" onClick={()=>open==='fresh'?reset():finish()}>{open==='leave'?'Discard and leave':art.plain?'Discard and use sketch':'Discard and use blank paper'}<X size={17}/></button>
    </div></div>}
  </section>
}
