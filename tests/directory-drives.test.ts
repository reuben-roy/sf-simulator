import {test} from 'node:test'
import assert from 'node:assert/strict'
import {survey} from '../tools/site-survey'
import {morningRun} from '../src/morning'
import {fastTrip,listedPlace} from '../src/fast-travel'
import {here,replay} from '../src/world'
import {validPosition} from '../src/journey'
import {project,distance} from '../src/terrain'
import {obstacle,staticDistrict} from '../src/locomotion'

test('from Powell Street, plan a drive to every registered destination and resume there',{skip:!process.env.DIRECTORY_ALL},async()=>{
  const places=await survey()
  const run=morningRun(),w=replay(run)
  const missing:string[]=[]
  let short=0,foot=0
  for(const e of places){
    const dest=listedPlace(e)!
    const plan=fastTrip(w,dest,run.street)
    if(!plan?.arrival){
      if(distance(project(dest.xy),[run.street!.x,run.street!.z])<14){short++;continue}
      missing.push('unreachable '+e.address+' '+e.code)
      continue
    }
    const arrival=plan.arrival
    const after=replay({...run,steps:[...run.steps,plan.action.id]})
    assert.equal(here(after).listing?.code,e.code)
    assert.ok(validPosition(arrival,after))
    if(arrival.mode==='foot'){
      foot++
      if(obstacle([arrival.x,arrival.z],staticDistrict([arrival.x,arrival.z])))missing.push('blocked arrival '+e.code)
    }
  }
  console.log('Drive and replay',places.length-short-missing.length,'of',places.length,'included walk',foot,'nearby',short,'missing',missing.length)
  assert.equal(missing.length,0,missing.slice(0,40).join('\n'))
})
