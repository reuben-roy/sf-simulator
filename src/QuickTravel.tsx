import {useMemo} from 'preact/hooks'
import {ArrowRight, Bike,BusFront,CarFront,FastForward,Footprints} from 'lucide-preact'
import {type StoredPosition} from './driving'
import {morningChoice} from './morning'
import {fastTrip,type FastTrip} from './fast-travel'
import {type Place,destinations,place,same} from './places'
import {type World,clock,duration,dollars} from './world'
import {miles} from './navigation'
import './quick-travel.css'

const sites=['ferry','hall','field','shore','mission','yard','mina','square','grove','cafe','powell','pier']
const icons={car:CarFront,bike:Bike,bus:BusFront,foot:Footprints}

const thumbnail=(index:number)=>({
  backgroundPosition:((index%4)*100/3)+'% '+(Math.floor(index/4)*50)+'%'
})
function summary(t:FastTrip){
  const {cost,energy,minutes}=t.action
  return (duration(minutes)||'<1m')+(cost?' · '+dollars(-cost):energy?' · '+energy+' energy':t.mode==='car'?' · '+miles(+t.action.id.split(':')[2]):t.mode==='bus'?' · Transfer':'')
}

export function TripButton({trip,go,now}:{trip:FastTrip;go:(trip:FastTrip)=>void;now:number}){
  const Icon=icons[trip.mode]
  const finishing=trip.walk?' + walk '+miles(trip.walk):''
  return <button class="fast-trip" onClick={()=>go(trip)} aria-label={'Quick travel to '+trip.destination.name}>
    <FastForward size={21}/><span>
      <b>Quick travel</b>
      <small>{trip.label+finishing} · {summary(trip)}</small>
    </span><span class="eta">{clock(now+trip.action.minutes)}<ArrowRight size={17}/></span>
  </button>
}

export function quickThumb(spot:Place){
  const i=sites.findIndex(s=>same(spot.xy,place(s).xy))
  return i>=0?<div class="quick-photo" style={thumbnail(i)} role="img" aria-label={'Street view of '+spot.name}/>:null
}

export function FastLinks({world,pose,go}:{world:World;pose?:StoredPosition;go:(trip:FastTrip)=>void}){
  const tours=useMemo(()=>{
    const list=morningChoice(world)?sites:['field','ferry','shore','mission','yard','mina','square','grove']
    const options=destinations(world.lead)
    const offers:{trip:FastTrip;site:string}[]=[]
    for(const site of list){
      const stop=options.find(s=>same(s.xy,place(site).xy))
      if(!stop)continue
      const trip=fastTrip(world,stop,pose)
      if(trip)offers.push({trip,site})
      if(offers.length===4)break
    }
    return offers
  },[world,pose])
  if(!tours.length)return null
  return <section aria-label="Quick travel" class="fast-links">
    <h3><FastForward size={16}/>Quick travel</h3>
    <div>{tours.map(({trip,site})=>{
      const Icon=icons[trip.mode]
      const name=site==='mission'?'24th & Mission':trip.destination.name
      return <button key={site} class="quick-photo" style={thumbnail(sites.indexOf(site))}
        aria-label={'Quick travel to '+name} title={trip.label+' · '+summary(trip)+(trip.walk?' + walk '+miles(trip.walk):'')}
        onClick={()=>go(trip)}>
        <span><b>{name}</b><small><Icon size={14}/>{summary(trip)}{trip.walk>0&&<Footprints size={12}/>}</small></span>
      </button>
    })}</div>
  </section>
}
