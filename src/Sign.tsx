import { useLayoutEffect,useRef,useState } from 'preact/hooks'
import {ArrowRight,Check,RotateCcw,X} from 'lucide-preact'
import {drawF,paintColors,type Finish} from './lettering'
import {photo} from './pack'
import {disabled,dollars,duration,type Act,type World} from './world'
import './sign.css'

const lanes=[[20,14,173,14],[52,94,141,94],[49,13,49,184]]
const title:Record<Finish,string>={gilded:'Gold leaf',blue:'Pacific blue',cream:'Ivory'}
const trim=(d:number)=>Math.max(0,Math.min(1,d))
const instructions=['Top bar','Crossbar','Stem']
function board(canvas:HTMLCanvasElement,dye:Finish,parts:number[],wood?:ImageBitmap){
  const c=canvas.getContext('2d')!
  c.save()
  c.scale(3,3)
  c.fillStyle='#193a35'
  c.fillRect(0,0,260,281)
  if(wood){
    c.globalCompositeOperation='luminosity'
    c.globalAlpha=.31
    c.drawImage(wood,0,0,260,281)
    c.globalCompositeOperation='source-over'
    c.globalAlpha=1
  }
  const light=c.createLinearGradient(0,0,120,290)
  light.addColorStop(0,'#f7dfb43b');light.addColorStop(.66,'#0e272400');light.addColorStop(1,'#0614158c')
  c.fillStyle=light;c.fillRect(0,0,260,281)
  for(let i=0;i<4;i++){
    const y=31+i*68
    c.fillStyle='#0b170f98';c.fillRect(0,y,260,.65)
    c.fillStyle='#d7e7ca30';c.fillRect(0,y+1,260,.47)
    for(const x of [10,250]){
      c.beginPath();c.arc(x,y+19,1.39,0,6.284)
      c.fillStyle='#11201c';c.fill()
    }
  }
  c.translate(40,43)
  c.save()
  c.globalAlpha=.238
  drawF(c,'cream')
  c.restore()
  c.shadowColor='#0e181398';c.shadowBlur=2;c.shadowOffsetX=1;c.shadowOffsetY=2
  drawF(c,dye,parts)
  c.shadowColor='transparent'
  const stroke=parts.findIndex(k=>k<1)
  if(stroke>=0){
    const [x,y,z,t]=lanes[stroke]
    const k=parts[stroke]
    const xx=x+k*(z-x),yy=y+k*(t-y)
    c.setLineDash([4,4])
    c.lineWidth=1;c.strokeStyle='#fff8d4'
    c.beginPath();c.moveTo(xx,yy);c.lineTo(z,t);c.stroke()
    c.setLineDash([])
    c.translate(xx,yy)
    c.beginPath();c.arc(0,0,11,0,Math.PI*2)
    c.fillStyle='#ea783e';c.fill()
    c.lineWidth=1.3;c.stroke()
    c.rotate(stroke===2?Math.PI/2:0)
    c.beginPath();c.moveTo(-2.3,-4.5);c.lineTo(2.5,0);c.lineTo(-2.3,4.5);c.stroke()
  }
  c.restore()
}
export default function Sign({world:w,jobs,choose,close}:{world:World;jobs:Act[];choose:(job:Act)=>void;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),canvas=useRef<HTMLCanvasElement>(null)
  const [parts,update]=useState([0,0,0])
  const [dye,setDye]=useState<Finish>('gilded')
  const [grain,load]=useState<ImageBitmap>()
  const pointer=useRef(-1)
  const timer=useRef(0)
  const stroke=parts.findIndex(n=>n<1)
  const job=jobs.find(a=>a.id==='letter:'+dye)!
  const deposit=jobs.find(a=>a.id==='letter:deposit')
  useLayoutEffect(()=>{
    dialog.current!.showModal()
    let stale=false
    photo('wood').then(t=>{if(!stale)load(t.image as ImageBitmap)}).catch(()=>{})
    return ()=>{stale=true;cancelAnimationFrame(timer.current)}
  },[])
  useLayoutEffect(()=>board(canvas.current!,dye,parts,grain),[parts,dye,grain])
  function brush(value:number) {
    if(stroke<0)return
    const changed=parts.slice()
    changed[stroke]=Math.max(parts[stroke],value>=.942?1:trim(value))
    update(changed)
  }
  function assist(){
    if(stroke<0||timer.current)return
    const from=performance.now()
    const animate=(now:number)=>{
      const k=trim((now-from)/346)
      brush(parts[stroke]+(1-parts[stroke])*k)
      timer.current=k<1?requestAnimationFrame(animate):0
    }
    timer.current=requestAnimationFrame(animate)
  }
  const pos=(e:PointerEvent)=>{
    const rect=canvas.current!.getBoundingClientRect()
    return [(e.clientX-rect.x)*260/rect.width-40,(e.clientY-rect.y)*281/rect.height-43]
  }
  const finish=(kind:Finish)=>{
    cancelAnimationFrame(timer.current)
    timer.current=0;pointer.current=-1
    setDye(kind)
    update([0,0,0])
  }
  const pay=job?.cost??0
  return <dialog class="letter-shop" aria-label="Paint the missing F" ref={dialog} onCancel={close}>
    <div class="letter-easel">
      <canvas ref={canvas} width={780} height={843} aria-label="Signboard" onPointerDown={e=>{
        if(stroke<0||timer.current)return
        const [x,y]=pos(e),[a,b,z,t]=lanes[stroke]
        const k=parts[stroke]
        if(Math.hypot(x-a-(z-a)*k,y-b-(t-b)*k)>33)return
        pointer.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId)
      }} onPointerMove={e=>{
        if(pointer.current!==e.pointerId||stroke<0)return
        const [x,y]=pos(e),[a,b,z,t]=lanes[stroke]
        const d=stroke===2?Math.abs(x-a):Math.abs(y-b)
        if(d>38)return
        const k=stroke===2?(y-b)/(t-b):(x-a)/(z-a)
        if(k>.942)pointer.current=-1
        brush(k)
      }} onPointerUp={()=>pointer.current=-1} onPointerCancel={()=>pointer.current=-1}/>
      <div class="letter-progress">{parts.map((part,i)=><span key={i} class={part===1?'done':''}><i style={{width:(part*100)+'%'}}/></span>)}</div>
    </div>
    <button class="ico letter-close" onClick={close} aria-label="Leave the easel"><X size={19}/></button>
    <div class="letter-notes">
      <div class="eyebrow">Pilar’s Market &nbsp; / &nbsp; Haight</div>
      <h2>One missing <i>F</i></h2>
      <p>{w.flags.deposit?'The $30 deposit is in Bea’s pocket. The balance is due when the letter goes up.':w.lead===19?'“You painted the original eleven years ago,” Pilar says. “Can you hang the new F on hooks? They’re repainting next month.”':w.lead===9?'The landlord plans to repaint. Bea quotes $90 for a letter you can take down and hang again.':'Bea hands you a brush. “I’ll cut the shape if you take care of the paint.” Pilar will pay Bea $90.'}</p>
      <div class="letter-colors">{(Object.keys(paintColors) as Finish[]).map(style=><button key={style} aria-pressed={dye===style} onClick={()=>finish(style)}><i style={{background:'linear-gradient(120deg,'+paintColors[style].join(',')+')'}}>{dye===style&&<Check size={12}/>}</i>{title[style]}</button>)}</div>
      <small>{stroke<0?'Ready for the two hooks above the awning.':'Drag the orange dot along the line or use the brush button.'}</small>
      <div class="letter-go">
        {stroke>=0?<button class="primary" onClick={assist}>Brush {stroke+1} of 3 · {instructions[stroke]} <ArrowRight size={16}/></button>:<button class="primary" onClick={()=>choose(job)} disabled={!!disabled(w,job)}>Hang the F {pay!==0?' · '+(pay>0?'+':'')+dollars(pay):''} · {duration(job.minutes)}</button>}
        <button class="ico" onClick={()=>finish(dye)} aria-label="Clear paint"><RotateCcw size={16}/></button>
      </div>
      {disabled(w,job)&&<small>{disabled(w,job)}</small>}
      {deposit&&<button class="letter-deposit" onClick={()=>choose(deposit)} disabled={!!disabled(w,deposit)}>{deposit.label} · 5m</button>}
    </div>
  </dialog>
}
