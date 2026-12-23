import {Download} from 'lucide-preact'
import {clock,type Run,type World} from './world'
import {filmStocks,captions} from './album'
import {person} from './people'

export function Keepsake({run,w,step}:{run:Run;w:World;step:number}){
  const p=w.wedding?.prints?.find(e=>e.step===step)
  if(!p)return null
  const image=run.pictures?.find(e=>e.step===step)?.image
  const title=captions[p.subject]
  return <figure class="small-print">
    {image&&<img src={image} alt={title}/>}
    <figcaption><span><b>{title}</b><small>{person(p.who).name} · {clock(p.at)} · {filmStocks[p.stock]}</small></span>
    {image&&<a download={'Meanwhile SF - '+title+'.jpg'} aria-label="Download print" href={image}><Download size={17}/></a>}</figcaption>
  </figure>
}
