import * as T from 'three'
import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {Check,RotateCw,X,ArrowRight} from 'lucide-preact'
import {labels,totes,limit,salvage,canPack,nextMeal} from './packing'
import type {hotline} from './hotline'
import type {WalkIn} from './room-move'
import {clock,type Act,type World} from './world'
import './rescue.css'

type Props={w:World;room:WalkIn;counter:ReturnType<typeof hotline>;sound:(i:number)=>void;finish:(a?:Act)=>void}

export function Rescue({w,room,counter:c,sound,finish}:Props){
  const [open,valve]=useState(true)
  const [packed,count]=useState(0)
  const [warning,note]=useState('')
  const [turn,set]=useState(0)
  const base=useRef<HTMLDivElement>(null)
  const anim=useRef(0)
  const cap=limit(w)
  const done=packed===cap
  const last=c.order.at(-1)
  const target=nextMeal(c.order)
  const held=useRef({id:-1,x:0,y:0,a:0})
  function stop(){
    held.current.id=-1
    cancelAnimationFrame(anim.current)
    anim.current=0
  }
  function close(){
    stop()
    c.closed=c.camera=0
    c.order=[]
    finish()
  }
  function wind(amount:number){
    const raised=Math.min(1,c.closed+amount)
    if(Math.floor(c.closed*9)!==Math.floor(raised*9))sound(1+Math.floor(4*raised))
    c.closed=raised
    set(raised)
    if(raised>=1){
      stop();c.camera=1
      valve(false)
    }
  }
  function hold(e:PointerEvent){
    if(!open||held.current.id!==-1)return
    e.preventDefault()
    const button=e.currentTarget as HTMLElement
    button.setPointerCapture(e.pointerId)
    const rect=button.getBoundingClientRect()
    const x=rect.left+rect.width/2,y=rect.top+rect.height/2
    held.current={id:e.pointerId,x,y,a:Math.atan2(e.clientY-y,e.clientX-x)}
    let t=performance.now()
    const advance=(at:number)=>{
      if(held.current.id!==e.pointerId)return
      wind(Math.min(.04,Math.max(0,at-t)/1810));t=at
      if(c.closed<1)anim.current=requestAnimationFrame(advance)
    }
    wind(.091)
    if(c.closed<1)anim.current=requestAnimationFrame(advance)
  }
  function twist(e:PointerEvent){
    const pos=held.current
    if(!open||e.pointerId!==pos.id)return
    const a=Math.atan2(e.clientY-pos.y,e.clientX-pos.x)
    const delta=Math.atan2(Math.sin(a-pos.a),Math.cos(a-pos.a))
    if(delta>0)wind(delta/(Math.PI*2.84))
    pos.a=a
  }
  function seal(i:number){
    if(open||c.order.length>=cap||c.order.includes(i))return
    if(!canPack(c.order,i)){
      note('That carrier already has '+labels[i].toLowerCase()+'. Add '+target.toLowerCase()+'.')
      return
    }
    c.order.push(i)
    count(c.order.length);note('')
    sound(i+4)
  }
  function send(){
    if(c.order.length===0)return
    finish(salvage(w,c.order.join('')))
  }
  useLayoutEffect(()=>{
    let frame=0
    const p=new T.Vector3()
    const align=()=>{
      frame=requestAnimationFrame(align)
      const field=base.current
      if(!field)return
      const width=field.clientWidth,height=field.clientHeight
      const list=field.querySelectorAll<HTMLElement>('[data-pan]')
      for(const el of list){
        const i=Number(el.dataset.pan)
        if(i===-1)p.copy(c.wheel.position)
        else p.set(...c.centers[i])
        p.project(room.camera)
        const x=width*(.5+p.x*.5),y=height*(.5-p.y*.5)
        el.style.transform='translate3d('+x.toFixed(1)+'px,'+y.toFixed(1)+'px,0) translate(-50%,-50%)'
      }
    }
    align()
    return ()=>{cancelAnimationFrame(frame);stop()}
  },[])
  useLayoutEffect(()=>{
    const keys=(e:KeyboardEvent)=>{
      if(e.ctrlKey||e.altKey||e.metaKey)return
      if(!['Escape','Space','Enter','ArrowRight'].includes(e.code)&&!/^[1-8]$/.test(e.key))return
      if(e.code==='Enter'&&(e.target as Element)?.closest('button'))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.code==='Escape'){close();return}
      if(open){
        if(e.code==='Space'||e.code==='ArrowRight')wind(e.repeat?.048:.253)
        return
      }
      if(e.repeat)return
      if(e.code==='Enter'&&c.order.length)send()
      if(/^[1-8]$/.test(e.key))seal(Number(e.key)-1)
    }
    document.addEventListener('keydown',keys,true)
    return ()=>document.removeEventListener('keydown',keys,true)
  })
  return <div class="rescue" ref={base}>
    {open?<button aria-label="Turn the shutoff valve" data-pan="-1" class="valve-hand"
      style={{'--turn':(turn*360)+'deg'}} onPointerDown={hold} onPointerMove={twist} onPointerUp={stop}
      onPointerCancel={stop} onLostPointerCapture={stop} onClick={e=>{if(e.detail===0)wind(.253)}}>
        <span><RotateCw size={19}/></span>
      </button>:labels.map((meal,i)=>{
        const sealed=c.order.includes(i)
        return <button type="button" data-pan={i} class={'cover-pan'+(sealed?' packed':'')} aria-label={'Pan '+(i+1)+' · '+meal}
          disabled={sealed||done} onClick={()=>seal(i)} key={i}>
          {sealed?<Check size={18}/>:<><kbd>{i+1}</kbd><b>{meal}</b></>}
        </button>
      })}
    <div class="rescue-top">
      <span>{open?'24th Street Hall':'Kitchen'}<small>{clock(w.now+(open?0:6+packed))} · {open?'Pipe burst':packed+' of 8 pans'}</small></span>
      <button aria-label="Cancel rescue" onClick={close}><X size={19}/></button>
    </div>
    <section class="counter-info">
      <div aria-live="polite">
        <b>{open?'Stop the water':done?(packed===8?'Eighty dinners ready':'Time to go'):totes[Math.floor(packed/2)]+' · '+target}</b>
        <p>{open?'Turn the red wheel clockwise or hold it down.':done?'Lids on. Get the food out while it’s hot.':warning||(
          last!==undefined&&packed%2?'Add a pan of '+target.toLowerCase()+' for the same table.':'Seal one of each dish for every table.'
        )}</p>
      </div>
      {open?<button onPointerDown={hold} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop}
        onClick={e=>{if(e.detail===0)wind(.253)}}><RotateCw size={15}/>Hold<kbd>Space</kbd></button>:
        packed>0?<button class={done?'ship-all':''} onClick={send}>Send {packed*10} · {packed+6}m<ArrowRight size={15}/></button>:<span>Tap a pan<small>or use 1–8</small></span>}
    </section>
  </div>
}
