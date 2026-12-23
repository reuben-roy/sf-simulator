import type {XY} from './terrain'

// The survey predates these apartments. Subdivide each block around an
// open courtyard using the housing and park parcels on OCII's land-use map.
// These are original buildings, including the two fictional home entrances.
function parcel(h:number,x:number,z:number,points:XY[]){
  return [h,x,z,...points.flatMap(([a,b])=>[a-x,b-z])]
}
export const creekBlocks=[
  // Block 7. The west wing has a street door on 4th.
  parcel(26,2553,-166,[[2538,-203],[2561,-205],[2566,-126],[2544,-124]]),
  parcel(22,2578,-192,[[2561,-205],[2592,-207],[2594,-185],[2562,-183]]),
  parcel(21,2585,-137,[[2565,-147],[2596,-150],[2597,-128],[2566,-126]]),
  parcel(46,2605,-185,[[2592,-207],[2618,-209],[2622,-164],[2595,-162]]),
  parcel(18,2610,-144,[[2595,-162],[2622,-164],[2625,-130],[2597,-128]]),
  parcel(23,2650,-146,[[2634,-165],[2659,-167],[2662,-133],[2637,-131]]),
  parcel(20,2645,-196,[[2630,-209],[2656,-211],[2658,-189],[2632,-187]]),
  // Block 6
  parcel(24,2407,-154,[[2394,-193],[2416,-195],[2422,-114],[2400,-112]]),
  parcel(38,2432,-176,[[2416,-195],[2451,-198],[2454,-162],[2419,-159]]),
  parcel(23,2441,-126,[[2420,-138],[2455,-140],[2457,-117],[2422,-114]]),
  parcel(20,2477,-188,[[2460,-199],[2496,-201],[2497,-179],[2462,-176]]),
  parcel(20,2483,-130,[[2464,-140],[2500,-143],[2501,-119],[2466,-117]]),
  parcel(26,2510,-158,[[2496,-201],[2515,-202],[2520,-121],[2501,-119]]),
  // Block 4 east
  parcel(24,2619,-275,[[2606,-312],[2628,-314],[2633,-230],[2612,-229]]),
  parcel(19,2644,-307,[[2628,-314],[2648,-315],[2650,-295],[2629,-294]]),
  parcel(20,2647,-242,[[2632,-255],[2653,-257],[2655,-232],[2633,-230]]),
]
export function replacedShed(height:number,x:number,z:number){
  return height<=4&&x>=2394&&x<2660&&z>=-205&&z< -82
}
