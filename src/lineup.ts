import measurements from './motorpool.json'
import type {Parked} from './lanes'

export type Series=keyof typeof measurements
export const models=Object.keys(measurements) as Series[]
export const bodies={
  ...measurements,
  camper:{width:1.94,length:5.02,height:2.22,track:.873,radius:.362,front:1.5,rear:-1.54}
}
export type Body=keyof typeof bodies
export const modelsByName:Record<Body,string>={
  fit:'City hatch',hatch:'Five-door',hybrid:'Hybrid',electric:'Electric fastback',cuv:'Crossover',
  suv:'Full-size SUV',wagon:'Estate wagon',pickup:'Crew cab',minivan:'Minivan',camper:'Ray’s camper',
  van:'Delivery van',truck:'Box truck',taxi:'Yellow cab',sedan:'1986 sedan'
}
// Distinct profiles for the vehicles already available to each resident.
const entries:Body[]=[
  'hatch','electric','hatch','electric','cuv','fit','wagon','minivan','van','pickup','cuv',
  'pickup','sedan','electric','wagon','electric','suv','hatch','camper','fit','sedan',
  'hatch','electric','hybrid','minivan','hybrid','fit','cuv','wagon','hybrid','hatch',
  'sedan','cuv','fit','hatch','van','pickup','electric','fit','wagon','hybrid','cuv','minivan'
]
const colors=[
  0x132642,0x1e4a60,0xb52220,0xdee2df,0x674552,0x118c98,0x5d6a49,0x314b61,0xf1efdf,0x466960,0x942021,
  0x863124,0x2b3e4c,0x91b4ba,0x4a2a24,0x91a9c3,0x181d25,0xd9d5bf,0xc0bdb6,0xd3a64b,0xacb2ac,
  0x34538a,0x283b61,0xeee8da,0x364158,0xcccbbe,0xbe3536,0x354345,0x453630,0x273448,0xe3e7de,
  0xb7b599,0x7a2326,0x284b74,0xa8beb5,0xebd7bb,0x435672,0x1f2226,0x873d2a,0x4f6659,0xc2b9ac,0x233a58,0x47234c
]
export const residentBody=(id:number)=>entries[id]??'hybrid'
export const residentColor=(id:number)=>colors[id]??0x254452
// Separate strides for silhouettes, paint and plates prevent a street of
// identical cars. A parking seed gives the same result from every approach.
const shades=[
  0xdddcd3,0x8b9398,0xb51e25,0x242832,0xefeadd,0x375476,0x44515c,0xcacdd2,
  0x285249,0x202126,0xdfded8,0x2f629b,0xe5e1d8,0x776d60,0x8e302d,0x332e31,
  0xeeeae4,0xa6bcc2,0x272936,0xb0b2ae,0xcfbaa4,0x113758,0x21576b,0xdcdfdc,
  0xab5731,0x3c4a49,0x252931,0x507369,0xebebe9,0x7b1828,0x9c9e96,0x222634
]
const everyday:Series[]=['fit','electric','hybrid','cuv','pickup','hatch','suv','minivan','hybrid','wagon','cuv','sedan','electric','hybrid','pickup','suv','cuv','hatch','fit','van','sedan','minivan','hatch','cuv','electric','hybrid','wagon']
const main:Series[]=[...everyday,'truck','taxi','van','pickup','minivan','electric','hybrid','suv','van','taxi']
export const streetModel=(seed:number,wide=false)=>{const choices=wide?main:everyday;return choices[Math.floor(seed*17791)%choices.length]}
export function parkedModel(slot:Parked){return slot.series&&models.includes(slot.series)?slot.series:streetModel(slot.seed)}
export function streetColor(model:Series,seed:number){
  if(model==='taxi')return 0xf5b520
  if(model==='truck'||model==='van')return [0xecebdc,0x304154,0xe3dfd4,0xab4f37,0xf2e9d9][Math.floor(seed*4053)%5]
  return shades[Math.floor(seed*6673)%shades.length]
}
export function activeBody(id:number,rental?:Parked):Body{
  return rental?parkedModel(rental):residentBody(id)
}
export const activeTint=(id:number,rental?:Parked)=>rental?streetColor(parkedModel(rental),rental.seed):residentColor(id)

export function driverOffset(body:Body):[number,number,number]{
  const s=bodies[body]
  if(body==='truck')return [.555,.865,2.194]
  if(body==='van')return [.471,.467,.744]
  if(body==='camper')return [.379,.382,.534]
  const rise=body==='pickup'?.335:body==='suv'?.394:body==='minivan'?.276:(s.height-1.471)*.692
  const center=body==='electric'?-.24:body==='wagon'?.048:body==='sedan'?-.127:body==='pickup'?.316:body==='taxi'?-.192:body==='minivan'?.306:-.008
  return [s.width*.216,rise-.034,center]
}
