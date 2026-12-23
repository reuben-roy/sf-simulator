import {cablePosition} from './rail'
import type {Run,World,Act} from './world'

export const morningToken='opening:california'
export function morningChoice(w:World){
  return w.lead===29&&w.flags.morning==='fare'&&w.people[29].progress===0
}
export function firstFare(w:World):Act{
  if(w.step||w.first!==29||w.lead!==29)throw Error('This morning has already started.')
  return {id:morningToken,label:'On shift in Nob Hill',group:'opening',minutes:0,
    outcome:'You just dropped someone at California and Powell. A $48 airport fare would cover the rental, but you promised to open the chess hall with Denise.',
    effect:()=>{w.people[29].at='powell';w.flags.morning='fare'}}
}
export function morningRun(eyes=false):Run{
  const {p:[x,z],yaw}=cablePosition(927.48,1)
  return {first:29,steps:[morningToken],street:{lead:29,place:'powell',step:1,x,z,yaw,eyes,route:'',metre:0,mode:'car'}}
}

// A reproducible start on the corner by #1343. Use the same story and
// cycling actions as a regular save so time, energy and income all replay.
export function harknessRun():Run{
  const place='street~160610~583432'
  return {first:31,steps:['story0-0','road:bike:1095:'+place],street:{
    lead:31,step:2,mode:'foot',place,metre:0,route:'',x:1606.1,z:5834.32,yaw:.322,eyes:false,
    parked:{mode:'bike',p:[1606.48,5836.87],yaw:2.572}
  }}
}
