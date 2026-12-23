import {useLayoutEffect,useRef,useState} from 'preact/hooks'
import {X,Check,Wallet,Utensils,Coffee} from 'lucide-preact'
import {clock,type Act,type World,disabled,dollars,duration,player} from './world'
import type {placeSetting} from './place-setting'
import {dish} from './neighborhood-counter'
import './counter.css'

type Props={
  w:World
  name:string
  slot:number
  stall?:boolean
  table:ReturnType<typeof placeSetting>
  buy:(a:Act)=>void
  menu:Act[]
  close:()=>void
  sound?:(what:'plate'|'sip'|'bite'|'bowl')=>void
}
export function LunchMenu({w,name,slot,stall,table,buy,menu,close,sound}:Props){
  const [selected,pick]=useState(Math.max(0,menu.findIndex(a=>!disabled(w,a))))
  const [paid,receipt]=useState<{action:Act;food:number;energy:number;count:number}|null>(null)
  const [bites,chew]=useState(0)
  const [busy,wait]=useState(false)
  const timer=useRef(0)
  const hold=useRef(false)
  const life=player(w)
  const item=menu[selected]
  const current=dish(slot,selected,item?.id.split(':')[3])
  const drink=current==='coffee'||current==='tea'
  const done=!!paid&&bites===paid.count
  function pause(ms:number){
    hold.current=true
    wait(true)
    timer.current=window.setTimeout(()=>{hold.current=false;wait(false)},ms)
  }
  function serve(){
    if(hold.current)return
    if(done){close();return}
    if(paid){
      const n=table.eat()
      if(n!==undefined){
        sound?.(drink?'sip':current==='soba'||current==='udon'||current==='salad'?'bowl':'bite')
        chew(n)
        pause(676)
      }
      return
    }
    if(disabled(w,item))return
    const step=w.step,food=life.fullness,energy=life.energy
    buy(item)
    if(step===w.step)return
    sound?.('plate')
    const count=current?table.place(current):0
    receipt({action:item,count,food:life.fullness-food,energy:life.energy-energy})
    pause(530)
  }
  useLayoutEffect(()=>{
    return ()=>{clearTimeout(timer.current);table.clear()}
  },[])
  useLayoutEffect(()=>{
    const key=(e:KeyboardEvent)=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return
      const dir=['ArrowUp','KeyW'].includes(e.code)?-1:['ArrowDown','KeyS'].includes(e.code)?1:0
      const digit=/^[1-9]$/.test(e.key)?Number(e.key)-1:-1
      if(!dir&&!(digit>=0&&digit<menu.length)&&!['KeyE','Enter','Space','Escape'].includes(e.code))return
      e.preventDefault();e.stopImmediatePropagation()
      if(e.repeat)return
      if(e.code==='Escape'){close();return}
      if(dir||digit>=0){
        if(!paid)pick(dir?(selected+dir+menu.length)%menu.length:digit)
        return
      }
      serve()
    }
    window.addEventListener('keydown',key,true)
    return ()=>window.removeEventListener('keydown',key,true)
  })
  const Icon=drink?Coffee:Utensils
  const credit=paid?[paid.food>0?'+'+paid.food+' fullness':'',paid.energy>0?'+'+paid.energy+' energy':''].filter(Boolean).join(' · '):''
  return <section class="at-counter" aria-label={name+' menu'} data-stage={paid?done?'receipt':'meal':'menu'}>
    <header><div><b>{name}</b><span>{clock(w.now)}</span><Wallet size={15}/>{dollars(life.cash)}</div>
      <button onClick={close} aria-label={paid?'Leave the table':'Close menu'}>{paid&&!done?'Finish now':'Back'} <kbd>Esc</kbd><X size={16}/></button>
    </header>
    {!paid?<article class="diner-card">
      <div class="diner-brand"><i>✦</i>{name}<i>✦</i></div>
      <div class="diner-menu">{menu.map((a,i)=>
        <button key={a.id} aria-pressed={selected===i} onClick={()=>pick(i)}>
          <kbd>{i+1}</kbd>
          <span><b>{a.label}</b><small>{duration(a.minutes)} · {a.hint}</small></span>
          <b>{dollars(Math.abs(a.cost||0))}</b>
        </button>)}
      </div>
      <button class="order-food" disabled={!!disabled(w,item)} onClick={serve}>
        {disabled(w,item)||('Order · '+dollars(-(item.cost||0)))} <kbd>E</kbd>
      </button>
    </article>:<div class="dish-progress">
      <span>{done?<Check size={18}/>:<Icon size={18}/>}<b>{paid.action.label}</b><small>{done?credit:duration(item.minutes)+' · '+dollars(-(item.cost||0))+' paid'}</small></span>
      <button class="order-food" disabled={busy} onClick={serve}>
        {done?stall?'Step away':'Stand up':drink?'Take a sip':current==='soba'||current==='udon'?'Taste the noodles':'Take a bite'} <kbd>E</kbd>
      </button>
    </div>}
  </section>
}
