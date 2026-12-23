import {useLayoutEffect,useRef} from 'preact/hooks'
import {Fuel,ReceiptText,X} from 'lucide-preact'
import {type World,type Act,disabled,player,dollars} from './world'
import {stationActions} from './journey'
import type {Station} from './fuel'
import './pump.css'

export function Pump({station,w,available,buy,close}:{station:Station;w:World;available:boolean;buy:(a:Act)=>void;close:()=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=modal.current!
    el.showModal()
    return ()=>el.close()
  },[])
  const p=player(w)
  const choices=stationActions(w,station.code)
  const cash=p.cash,credit=p.marks.fuel||0
  const offer=(a:Act)=>{
    const reason=disabled(w,a)
    return <button key={a.id} disabled={!!reason} onClick={()=>buy(a)}>
      <b>{a.label}</b><span>{reason||a.hint}</span>
    </button>
  }
  return <dialog ref={modal} class="pump-menu" aria-labelledby="station-name" onCancel={e=>{e.preventDefault();close()}}>
    <header>
      <Fuel aria-hidden size={24}/>
      <div><h2 id="station-name">{station.site.label}</h2><small>{station.site.address}</small></div>
      <button aria-label="Leave station" onClick={close}><X size={20}/></button>
    </header>
    {available&&choices.length>2?<section class="pump-meter">
      <div><span>Regular</span><strong>$5.00<small> / gal</small></strong></div>
      <div><span>Prepaid fuel</span><strong>{dollars(credit)}</strong></div>
    </section>:null}
    {available&&choices.length>2?<section>
      <h3>Pay at the pump</h3>
      <div class="pump-choices">{choices.slice(2).map(offer)}</div>
      <p>Prepaid fuel covers your next miles at 50¢ a mile. After that, you pay as you drive.</p>
    </section>:<p>{choices.length>2?'Pull up in a gas car to use the pumps.':'Your current vehicle doesn’t need a gas stop.'}</p>}
    <section class="pump-counter">
      <h3>Grab something for the road</h3>
      <div class="pump-choices">{choices.slice(0,2).map(offer)}</div>
    </section>
    <footer><ReceiptText size={16}/> Cash on hand <b>{dollars(cash)}</b></footer>
  </dialog>
}
