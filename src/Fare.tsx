import {useState} from 'preact/hooks'
import {ArrowRight, Map, PlaneTakeoff, X} from 'lucide-preact'
import './fare.css'

export function Fare({guide,city,help,compact,hide}:{guide:(key:string)=>void;city:()=>void;help:()=>void;compact:boolean;hide:()=>void}){
  const [expanded,toggle]=useState(false)
  if(compact&&!expanded) return <button class="fare-summary" onClick={()=>toggle(true)}>
    <PlaneTakeoff size={17}/> $48 · SFO <ArrowRight size={15}/>
  </button>
  return <section class="fare" aria-label="Ride request">
    <div class="fare-head"><PlaneTakeoff size={18}/><b>Ride request</b>
      <button aria-label="Dismiss ride request" onClick={hide}><X size={17}/></button>
    </div>
    <div class="fare-line"><strong>Ferry Building</strong> <ArrowRight size={16}/> <strong>SFO</strong> <b>$48</b></div>
    <p>This covers today’s rental. You promised Denise you’d set up the chess finals.</p>
    <div class="fare-choices">
      <button onClick={()=>guide('ferry')}>Route to pickup <kbd>G</kbd></button>
      <button onClick={()=>guide('hall')}>Go to the hall</button>
    </div>
    <div class="fare-tools">
      <button onClick={city}><Map size={14}/><kbd>M</kbd> Quick travel</button>
      <button onClick={help}><kbd>I</kbd> Instructions</button>
    </div>
  </section>
}
