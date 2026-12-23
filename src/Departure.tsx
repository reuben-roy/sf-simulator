import { useEffect, useRef } from 'preact/hooks'
import { railway } from './cable-scene'
import { departure } from './viewfinder'

export default function Departure({paused}:{paused:boolean}){
  const canvas=useRef<HTMLCanvasElement>(null)
  const dormant=useRef(paused)
  dormant.current=paused
  useEffect(()=>{
    const film=canvas.current!
    if(matchMedia('(prefers-reduced-motion:reduce), (max-width: 899px), (pointer:coarse)').matches)return
    const controller=new AbortController()
    let frame=0
    const timer=setTimeout(async()=>{
      if(controller.signal.aborted||!film.clientWidth||document.hidden)return
      try{
        const line=await railway(film,927,-1,controller.signal,1.19)
        if(!line)return
        let last=performance.now(),time=0
        function animate(now:number){
          if(controller.signal.aborted)return
          frame=requestAnimationFrame(animate)
          if(document.hidden||dormant.current||film.clientWidth<900){
            last=now
            return
          }
          if(now-last<32)return
          time+=Math.min(.085,(now-last)/1000)
          last=now
          const a=departure(time,film.clientWidth/film.clientHeight)
          line!.draw(a.x,a.time,a.settings,0,a.clock)
          film.style.opacity=String(a.opacity)
        }
        frame=requestAnimationFrame(animate)
      }catch{
        // The still was rendered on this same track. Selecting a life and
        // continuing a save both work even when hardware rendering is off.
        film.style.opacity='0'
      }
    },1650)
    return ()=>{clearTimeout(timer);cancelAnimationFrame(frame);controller.abort()}
  },[])
  return <canvas class="departure" ref={canvas} aria-hidden="true"/>
}
