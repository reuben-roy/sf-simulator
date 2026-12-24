import {type Frame,type V,stride} from './model'
import {physicsClient} from './client'
import {Neighbourhood} from './neighbourhood'
import {type Ledger} from './ledger'

// Leaving Vale mid-fall must not freeze a tower in the air. Simulate the
// remaining time off the main thread while loading the resident's city.
// Scene edits and the last published poses use the same save transaction.
export async function settleDuringLoad(shelf:Ledger){
  const district=new Neighbourhood(shelf)
  if(!district.resume())return true
  const origin:V=shelf.records.get(shelf.focus)?.site.base??district.sites.values().next().value!.base
  let resolve!:(done:boolean)=>void
  const finished=new Promise<boolean>(r=>{resolve=r})
  let steps=0
  const client=await physicsClient(receive,()=>resolve(false))
  function run(){
    const scene=district.patch(origin)
    if(scene){shelf.setContext(scene.solids);client.send({type:'scene',scene})}
    client.tick(.15,origin)
  }
  function receive(frame:Frame){
    shelf.accept(frame,district.sites)
    for(const {site} of frame.cuts){
      const source=shelf.records.get(site)
      if(source)district.track(source.site)
    }
    for(let i=0;i<frame.motion.length;i+=stride){
      const m=frame.motion
      if(!m[i+1])district.follow(m[i+2],m[i+4])
    }
    if(!frame.awake){shelf.setContext([]);resolve(true);return}
    if(++steps>=640){resolve(false);return}
    if(client.mode==='local'&&steps%3===0)setTimeout(run,0)
    else queueMicrotask(run)
  }
  try{
    run()
    const done=await finished
    shelf.flush()
    return done
  }finally{client.dispose()}
}
