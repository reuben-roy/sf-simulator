import {precinct} from './zebra'
import type {XY} from './terrain'

// Local east and south axes follow 24th and Mission at the crossing.
export const missionCorner=precinct(-122.41845,37.75224,.067)
export const marketTrees=[
  [16,-36.94,10.6],[23.5,-36.94,8.6],[30.5,-36.94,12.9],
  [35.057,-31.21,8.7],[22.67,-9.86,9.26],[18.7,-10.03,8.5],
  [-31.273,14.37,8.1],[-36.61,23.271,9.16],[-28.19,34.12,8.9],[-15.48,33.22,8.51]
]
export const palms:XY[]=[[11.215,-15.703],[11.215,-23.072],[11.215,-32.193],[-10.83,14.96],[-10.815,23.419],[-10.8,31.83]]
export const marketBooths:[number,number,number][]=[[26.775,-12.72,-.029],[14.68,-20.887,-1.526],[-29.49,11.655,3.119]]
export const metroSigns:XY[]=[[12.43,-10.477],[-12.43,10.477],[16.54,-26.21]]
export const streetSeats:XY[]=[[18.96,-35.165],[27.28,-35.165],[-31.73,15.93],[-23.75,36.394]]
export const shaft={x:24.569,z:-23.47,w:12.053,d:9.787}
export const circle={x:-23.27,z:24.545,r:7.634}
export const plazaKiosk:XY=[-19.264,11.423]
const near=(x:number,z:number)=>x>85&&x<176&&z>1924&&z<2019
export function plazaWalk(x:number,z:number){
  if(!near(x,z))return
  const [u,v]=missionCorner.local(x,z)
  if(u>7.933&&u<37.74&&v< -7.946&&v> -41.13||u< -7.933&&u> -41.023&&v>7.946&&v<40.97)return .193
}
export function plazaObstacle(x:number,z:number){
  if(!near(x,z))return false
  const [u,v]=missionCorner.local(x,z)
  const fixed=([a,b]:number[],r:number)=>(a-u)**2+(b-v)**2<r*r
  if(u>5&&v< -5){
    if(Math.abs(u-7.47)<1.01&&Math.abs(v+29)<3.106)return true
    if(Math.abs(u-shaft.x)<shaft.w/2+.32&&Math.abs(v-shaft.z)<shaft.d/2+.32)return true
    if(u>36.23&&v< -10.848&&v> -27.191)return true
  }else if(u< -5&&v>5){
    if(Math.abs(u+7.47)<1.01&&Math.abs(v-29)<3.106)return true
    if((circle.x-u)**2+(circle.z-v)**2<(circle.r+.36)**2||fixed(plazaKiosk,1.57))return true
  }else return false
  if(marketTrees.some(q=>fixed(q,.642))||palms.some(q=>fixed(q,.453))||metroSigns.some(q=>fixed(q,.513)))return true
  if(streetSeats.some(([a,b])=>Math.abs(a-u)<1.55&&Math.abs(b-v)<.552))return true
  return marketBooths.some(([a,b,t])=>{
    const dx=u-a,dz=v-b,s=Math.sin(t),c=Math.cos(t)
    return Math.abs(c*dx-s*dz)<1.822&&Math.abs(s*dx+c*dz)<1.478
  })
}
