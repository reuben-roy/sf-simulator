import {simulation} from './world'
import type {Command,Frame,V} from './model'

export type Batch={commands:Command[];seconds:number;viewer?:V;buffer?:ArrayBuffer;epoch:number}
export type Reply={epoch:number;frame:Frame}
// Use one single-threaded WASM instance inside a dedicated worker. No
// SharedArrayBuffer, cross-origin isolation, or third-party URL is needed.
export async function openSimulation(){
  const sim=await simulation()
  return {
    dispatch({commands,seconds,buffer,epoch,viewer}:Batch):Reply{
      if(viewer)sim.focus(viewer)
      for(const cmd of commands)sim.apply(cmd)
      return {epoch,frame:sim.advance(seconds,buffer)}
    },
    dispose(){sim.dispose()},
  }
}
if(typeof document==='undefined'&&typeof self!=='undefined'){
  const scope=self as unknown as {postMessage:(d:Reply|'ready',transfer?:Transferable[])=>void;onmessage:(msg:MessageEvent<Batch>)=>void}
  openSimulation().then(runtime=>{
    scope.onmessage=({data})=>{
      const out=runtime.dispatch(data)
      scope.postMessage(out,[out.frame.motion.buffer])
    }
    scope.postMessage('ready')
  }).catch(e=>{setTimeout(()=>{throw e})})
}
