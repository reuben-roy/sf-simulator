import type {RailCamera} from './cable-scene'

// Hold the Powell transfer in the viewfinder at a portrait distance.
// Easing the dolly near the bell keeps the silhouette clear of the lamp posts.
export function departure(t:number,aspect:number){
  const duration=32
  const p=(t%duration)/duration
  const x=927-26*p
  const sweep=.5-.5*Math.cos(p*Math.PI)
  const zoom=32+1.35*Math.sin(Math.PI*p)
  const distance=12.41+.784*Math.sin(Math.PI*p)
  const settings:RailCamera={view:'street',eye:x-distance,height:1.635+.18*sweep,side:-4.79-.24*sweep,look:49,pan:-.096+Math.min(.105,Math.max(-.275,(aspect-1.62)*.29)),tilt:-.042,zoom}
  return {x,time:t+9.76,clock:403,settings,opacity:Math.min(1,(1-p)*32,p*32)}
}
