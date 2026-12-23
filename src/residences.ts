import type {XY} from './terrain'

// Fictional flats with a street entrance alongside a shop. Distances run
// along an existing wall in the survey, starting at vertex e.
type SideEntry={x:number;z:number;e:number;center:number;width:number;resident:number;shop?:number;high?:number}
const entries:SideEntry[]=[
  {resident:5,x:929,z:-817,e:2,center:4.79,width:2.63},
  {resident:9,x:-2386,z:295,e:7,center:6.31,width:2.244},
  {resident:10,x:1031,z:-2738,e:2,center:17.41,width:2.247,shop:5,high:13},
  {resident:12,x:934,z:-578,e:3,center:21.12,width:2.536,shop:36},
  {resident:15,x:855,z:-2488,e:8,center:11.12,width:5.07},
  {resident:16,x:2553,z:-166,e:3,center:17.6,width:5.46},
  {resident:17,x:361,z:-1633,e:0,center:20.59,width:2.336},
  {resident:20,x:553,z:-1510,e:0,center:3.09,width:2.815},
  {resident:22,x:2356,z:-292,e:0,center:11.71,width:4.13},
  {resident:26,x:-7020,z:-980,e:0,center:3.82,width:2.212,high:7},
  {resident:31,x:1156,z:6207,e:3,center:2.26,width:2.304},
  {resident:34,x:2825,z:1271,e:3,center:12.99,width:2.647},
  {resident:37,x:-1138,z:-1185,e:6,center:2.327,width:2.407},
]
const parcels=new Map(entries.map(f=>[f.x*100000+f.z,f]))
export function sideEntry(x:number,z:number){return parcels.get(x*100000+z)}

// Two survey edges nearly coincide with the wider rendered traffic lanes.
// Set those walls back inside the parcel, retaining the rest of each outline.
export function clearWalkway(house:number[]){
  const [,x,z]=house
  if(x===2356&&z===-292)house.splice(3,8,2330-x,-305-z,2346-x,-321-z,2348-x,-321-z,2350-x,-321-z)
  if(x===2825&&z===1271){
    house[3]+=2.5
    house[9]+=2.5
  }
}

// The story pins are approximate. In the street view start by the
// building across the esplanade instead of inside the park.
export const homeApproach:Record<string,XY>={
  h16:[2542,-141],
  h22:[2334.44,-319.48],
}
