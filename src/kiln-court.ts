import {fronts} from './fronts'
import type {XY} from './terrain'

const kiln=fronts.find(f=>f.id==='workshop')!
const [x,z]=kiln.center,c=Math.cos(kiln.angle),s=Math.sin(kiln.angle)
export function patioXY(u:number,v:number):XY{return [x+c*u+s*v,z-s*u+c*v]}
export const courtyardTrees=[
  [-8.062,2.144,7.04,0],[-7.42,7.606,7.54,2],[-1.33,10.451,5.894,4],
  [7.917,3.661,6.865,0],[9.147,9.853,8.28,0],[-10.378,14.541,9.472,5],
] as const
export const patioPots:XY[]=[[-6.123,1.141],[-1.569,.879],[6.062,1.057],[1.534,.852],[-6.738,6.297],[6.907,3.001]]
export const stools:XY[]=[[-4.012,6.519],[-2.48,8.48],[5.105,9.291]]
export const bigPiece:XY=[-5.786,3.775]
export const tables:XY[]=[[-3.843,1.593],[3.792,1.446]]
export const trestle:XY=[-1.642,2.693]
export function inCourt(a:number,b:number){
  if(a<2761||a>2790||b<1522||b>1542)return false
  const u=(a-x)*c-(b-z)*s,v=(a-x)*s+(b-z)*c
  for(const [x,z]of courtyardTrees)if((x-u)**2+(z-v)**2<.942)return true
  for(const [x,z]of patioPots)if((x-u)**2+(z-v)**2<.245)return true
  for(const [x,z]of tables)if(Math.abs(x-u)<1.692&&Math.abs(z-v)<.678)return true
  for(const [x,z]of stools)if((x-u)**2+(z-v)**2<.553)return true
  return (u-bigPiece[0])**2+(v-bigPiece[1])**2<1.136||Math.abs(u-trestle[0])<.569&&Math.abs(v-trestle[1])<.51
}
