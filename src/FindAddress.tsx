import {useEffect,useMemo,useState} from 'preact/hooks'
import {ChevronRight,Fuel,LocateFixed,MapPin,Search,Signpost,Utensils,X} from 'lucide-preact'
import {type Listing,loadAddresses,addressCount,searchDirectory} from './directory'
import {type Place} from './places'
import {project,distance} from './terrain'
import {miles} from './navigation'

export function siteIcon(item:Listing){
  return item.kind==='gas'?Fuel:item.kind==='food'?Utensils:item.kind==='street'?Signpost:MapPin
}

const noResults:Listing[]=[]
export function useMatches(here:Place|undefined,value:string){
  const [data,loaded]=useState(addressCount())
  useEffect(()=>{
    if(data||!here)return
    let closed=false
    loadAddresses().then(()=>{if(!closed)loaded(addressCount())}).catch(()=>{if(!closed)loaded(-1)})
    return ()=>{closed=true}
  },[data,here])
  const results=useMemo(()=>here&&value.trim()?searchDirectory(value,project(here.xy)):noResults,[value,here,data])
  return {data,results}
}

export default function FindAddress({here,value,change,select,known,open,results,data}:{
  here:Place;value:string;change:(text:string)=>void;select:(listing:Listing)=>void;known:Place[];open:(key:string)=>void
  results:Listing[];data:number
}){
  const [row,highlight]=useState(-1)
  const origin=project(here.xy)
  const update=(q:string)=>{highlight(-1);change(q)}
  const q=value.trim()
  const exact=known.find(spot=>spot.name.toLowerCase()===q.toLowerCase())
  function choose(){
    if(row>=0&&results[row])select(results[row])
    else if(exact)open(exact.key)
    else if(results.length)select(results[0])
    else if(known.length&&q)open(known[0].key)
  }
  return <section class="find-address" aria-label="Find a destination">
    <div class="here-now" data-x={origin[0].toFixed(2)} data-z={origin[1].toFixed(2)}>
      <LocateFixed size={15}/><b>{here.name}</b><span>{here.hood}</span>
    </div>
    <label class="search">
      <Search size={17}/>
      <input type="search" placeholder="Address, street or place" aria-label="Search addresses, streets, places and neighborhoods"
        autoComplete="off" enterKeyHint="go" value={value}
        onInput={e=>update(e.currentTarget.value)}
        onKeyDown={e=>{
          if(e.isComposing)return
          if(e.key==='Enter'&&q){e.preventDefault();choose()}
          if((e.key==='ArrowDown'||e.key==='ArrowUp')&&results.length){
            e.preventDefault()
            const i=e.key==='ArrowDown'?(row+1)%results.length:row<1?results.length-1:row-1
            highlight(i)
            document.getElementById('address-match-'+i)?.scrollIntoView({block:'nearest'})
          }
        }}/>
      {q&&<button aria-label="Clear search" onClick={()=>update('')}><X size={15}/></button>}
    </label>
    <div class="map-filters">
      <button class="food" aria-pressed={value==='Restaurants'} onClick={()=>update(value==='Restaurants'?'':'Restaurants')}><Utensils size={15}/>Restaurants</button>
      <button class="gas" aria-pressed={value==='Gas stations'} onClick={()=>update(value==='Gas stations'?'':'Gas stations')}><Fuel size={15}/>Gas stations</button>
    </div>
    {data<0&&<p class="fine">Building numbers didn’t load. Street and place search still works.</p>}
    {q&&<h3 class="stops-label" aria-live="polite">{!data?'Loading addresses…':results.length||known.length?'Search results':'No matches. Try a street name or drop a pin.'}</h3>}
    {results.map((item,i)=>{
      const Icon=siteIcon(item)
      return <button key={item.code??item.label+i} id={'address-match-'+i} data-kind={item.kind} class={'row destination address-result'+(i===row?' selected':'')} onClick={()=>select(item)}>
        <Icon/><span class="action-label">{item.label}
          <small>{item.code?item.address+' · ':item.kind==='street'?'Street · ':''}{item.area}{item.zip&&' · '+item.zip}</small></span>
        <small>{miles(distance(origin,item.point))}</small><ChevronRight/>
      </button>
    })}
  </section>
}
