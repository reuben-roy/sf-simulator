import {useLayoutEffect,useRef} from 'preact/hooks'
import {ChevronRight,Store,X} from 'lucide-preact'
import {business} from './directory'
import {atCounter} from './food-fronts'
import type {ShopDoor} from './pathways'

export function HallDirectory({door,choose,close}:{door:ShopDoor;choose:(a:ShopDoor)=>void;close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const el=dialog.current!
    el.showModal()
    return ()=>el.close()
  },[])
  return <dialog ref={dialog} class="pump-menu hall-directory" aria-label="Market Hall" onCancel={event=>{event.preventDefault();close()}}>
    <header>
      <Store size={24}/><div><h2>Market Hall</h2><small>Choose a counter</small></div>
      <button aria-label="Back to street" onClick={close}><X size={20}/></button>
    </header>
    <section class="choices">
      {door.tenants?.map(code=><button key={code} class="choice" onClick={()=>choose(atCounter(door,code))}>
        <span class="action-label">{business(code)?.label}<small>{business(code)?.address}</small></span>
        <ChevronRight size={17}/>
      </button>)}
    </section>
  </dialog>
}
