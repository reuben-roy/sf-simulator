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

// Noa's camera-height walk. A separate replayable timeline keeps the scene
// link from moving an existing resident or consuming their morning.
export function windowRun():Run{
  const place='street~-247235~-156568'
  return {first:41,steps:['road:bike:8462:'+place],street:{
    lead:41,step:1,mode:'foot',place,metre:0,route:'',x:-2472.35,z:-1565.68,yaw:-2.045,eyes:true,
    parked:{mode:'bike',p:[-2469.76,-1567.03],yaw:-2.896}
  }}
}

// Start parallel to the waterfront lane so steering trim can hold the line.
// Replay the drive over from Imani's home, as on any other timeline.
export function sunbreakRun(eyes=false):Run{
  const place='street~165289~-370221'
  return {first:2,steps:['road:car:9760:'+place],street:{
    lead:2,step:1,mode:'car',place,metre:0,route:'',x:1652.89,z:-3702.21,yaw:.61956,eyes
  }}
}

// The apartment entrance and the long side wall share this view.
export function apartmentRun():Run{
  const place='street~184064~-336450'
  return {first:2,steps:['road:car:10147:'+place],street:{
    lead:2,step:1,mode:'foot',place,metre:0,route:'',x:1840.64,z:-3364.5,yaw:-1.13,eyes:false,
    parked:{mode:'car',p:[1839.07,-3360.5],yaw:-2.68}
  }}
}

// Face downhill with a clear route through both rows of posts.
export function greenRun():Run{
  const place='street~142476~-334913'
  return {first:2,steps:['road:car:10570:'+place],street:{
    lead:2,step:1,mode:'foot',place,metre:0,route:'',x:1424.76,z:-3349.13,yaw:1.7298,eyes:false,
  }}
}
