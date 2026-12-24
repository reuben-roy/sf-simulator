import {bytes,inflate} from '../pack'
import type {Command,Frame,V} from './model'
import type {Batch,Reply,openSimulation} from './worker'

// Keep exactly one step outstanding. A slow worker must never accumulate a
// second game clock or a queue of stale camera positions during a cascade.
export async function physicsClient(consume:(f:Frame)=>void,onError:(message:string)=>void){
  const source=await inflate(await bytes('structures.bin'))
  const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
  let worker:Worker|undefined
  let local:Awaited<ReturnType<typeof openSimulation>>|undefined
  let pending=false,active=false,ended=false,epoch=0,dt=0
  const queue:Command[]=[]
  let reuse:ArrayBuffer|undefined
  function receive(d:Reply){
    pending=false
    if(ended||epoch!==d.epoch)return
    const f=d.frame
    active=!!f.awake
    consume(f)
    reuse=f.motion.buffer as ArrayBuffer
  }
  try{
    try{
      worker=new Worker(url,{type:'module',name:'Meanwhile SF · structures'})
      await new Promise<void>((resolve,reject)=>{
        worker!.onmessage=({data})=>{if(data==='ready')resolve();else receive(data)}
        worker!.onerror=e=>{e.preventDefault();reject(Error(e.message))}
      })
      worker.onerror=e=>{pending=false;ended=true;onError(e.message)}
    }catch{
      worker?.terminate();worker=undefined
      const mod=await import(url) as {openSimulation:typeof openSimulation}
      local=await mod.openSimulation()
    }
  }finally{URL.revokeObjectURL(url)}
  return {
    send(c:Command){
      if(c.type==='reset'){epoch++;queue.length=0;active=false;dt=0}
      queue.push(c)
    },
    tick(seconds:number,viewer?:V){
      if(ended||(!active&&!pending&&!queue.length))return
      dt=Math.min(.15,dt+seconds)
      if(pending||!queue.length&&dt<1/60)return
      const msg:Batch={epoch,viewer,commands:queue.splice(0),seconds:dt,buffer:reuse}
      // A command arriving between ticks must be evaluated at least once.
      if(msg.commands.length)msg.seconds=Math.max(msg.seconds,1/60)
      dt=0;pending=true;reuse=undefined
      if(worker)worker.postMessage(msg,msg.buffer?[msg.buffer]:[])
      else if(local)receive(local.dispatch(msg))
    },
    dispose(){ended=true;worker?.terminate();local?.dispose()},
    get busy(){return active||pending||!!queue.length},
    get mode(){return worker?'worker':'local'},
  }
}
export type Client=Awaited<ReturnType<typeof physicsClient>>
