import {bytes,inflate} from './pack'
import type {DistrictRequest,DistrictBuffers,StreetBuffers,StreetRequest} from './district-buffers'

async function openWorker(){
  const script=await inflate(await bytes('district.bin'))
  const url=URL.createObjectURL(new Blob([script],{type:'text/javascript'}))
  try{return new Worker(url,{name:'SF-Simulator · district'})}
  finally{URL.revokeObjectURL(url)}
}

type Result=DistrictBuffers|StreetBuffers
type Job<T extends Result=Result>={id:number;pending:boolean;buffers?:T}
export function districtClient(open=openWorker){
  let worker:Worker|undefined,job:Job|undefined
  let ready=false,closed=false,serial=0
  let timer:ReturnType<typeof setTimeout>|undefined
  function settle(buffers?:Result){
    clearTimeout(timer)
    if(job){
      job.pending=false
      job.buffers=buffers
      job=undefined
    }
  }
  function dispose(){
    closed=true
    worker?.terminate()
    worker=undefined
    settle()
  }
  open().then(instance=>{
    if(closed){instance.terminate();return}
    worker=instance
    instance.onerror=event=>{event.preventDefault();dispose()}
    instance.onmessageerror=dispose
    instance.onmessage=({data}:MessageEvent<'ready'|Result>)=>{
      if(data==='ready')ready=true
      else if(data.id===job?.id)settle(data)
    }
  }).catch(dispose)
  function submit(request:Omit<DistrictRequest,'id'>|Omit<StreetRequest,'id'>){
    if(!ready||!worker||job)return
    const current=job={id:++serial,pending:true}
    timer=setTimeout(dispose,600)
    try{
      worker.postMessage({...request,id:current.id},'vertices' in request?[request.vertices.buffer]:[])
    }catch{dispose()}
    return current
  }
  return {
    start:(request:Omit<DistrictRequest,'id'>)=>submit(request) as Job<DistrictBuffers>|undefined,
    pack:(request:Omit<StreetRequest,'id'>)=>submit(request) as Job<StreetBuffers>|undefined,
    dispose,
  }
}
