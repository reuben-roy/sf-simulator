import {type Batch,surface,type V} from './geometry'
import {seeded} from './terrain'
import {datePalm} from './trees'
import type {Paving} from './paving'
import {port} from './zebra'

const {local,at}=port
const concrete=[0xbbb5a9,0xc4bba9,0xd0c7b5,0xbeb6a6,0xc5bfae]
const iron=0x313834,white=0xe9e6d0
const pos=(u:number,v:number,y:number)=>surface(...at(u,v),y)
const palms=[
  [-114,72.6,12.1],[-96,74.5,10.88],[-79,77,11.4],[-61.7,79,10.52],[-42,81.3,11.87],
  [-25.8,81.8,12.67],[-13.6,82.55,11.26],[23.3,82.52,11.89],[36.8,81.74,10.81],
  [55.44,79.73,12.77],[73,77.44,11.72],[92,73.12,10.42],[110,71.5,11.41]
]
const lamps=[-83,-47,-10.45,16.87,49,89]
const posts=[-74,-37,-5.84,11.171,46.217,79]
const orbs=[-17,-13,-9,-5.8,9.3,13,17]
export function portGround(x:number,z:number){
  if(x<2080||x>2463||z< -3016||z> -2590)return
  const [u,v]=local(x,z)
  if(Math.abs(u)<98.72&&v>16&&v<40.21)return .042
  if(Math.abs(u)<56&&v>63.45&&v<87.35)return .065
  if(Math.abs(u)<35&&v>110.61&&v<139.998)return .039
}
export function portObstacle(x:number,z:number){
  if(x<2128||x>2441||z< -2974||z> -2613)return false
  const [u,v]=local(x,z)
  if(v<15||v>124||Math.abs(u)>116)return false
  if(v<24&&Math.abs(u)<14)return true
  if(Math.abs(v-32.45)<.342&&[5.42,10.77].some(a=>Math.abs(Math.abs(u)-a)<.336))return true
  if(Math.abs(v-38.4)<.52&&orbs.some(a=>Math.abs(a-u)<.513))return true
  if(v<39.1&&v>35.38&&lamps.some(a=>Math.abs(u-a)<.385)&&Math.abs(v-37.4)<.39)return true
  if(v<88&&v>70&&palms.some(([a,d])=>(a-u)**2+(v-d)**2<.753**2))return true
  if(Math.abs(v-65.04)<.34&&posts.some(a=>Math.abs(u-a)<.33))return true
  return false
}
function roadway(m:Batch,p:Paving['walk']){
  const rnd=seeded(19033)
  const tile=(a:number,b:number,d:number,e:number,h:number,tint:number,pattern=1)=>{
    p.quad(pos(a,d,h),pos(b,d,h),pos(b,e,h),pos(a,e,h),tint,(b-a)/6,pattern,0,a/6)
  }
  const trim=(a:number,b:number,d:number,e:number,h:number,tint:number)=>
    m.quad(pos(a,d,h),pos(b,d,h),pos(b,e,h),pos(a,e,h),tint)
  for(let k=-60;k<60;k++){
    const a=k*1.644,b=a+1.644
    for(let n=0;n<13;n++){
      const v=17.812+n*1.72
      tile(a,b,v,v+1.72,.023,concrete[Math.floor(rnd()*5)])
    }
    for(const v of [26.6,35.17,39.27]){
      trim(a,b,v,v+.13,.032,0x736351)
      for(let j=0;j<5;j++)trim(a+j*.3287+.018,a+(j+1)*.3287,v+.012,v+.116,.038,0xa08770)
    }
    if(k>=-21&&k<21){
      // The brick apron west of the tracks meets the promenade on the
      // island. Keep the seams continuous when the district streams.
      for(let n=0;n<19;n++){
        const v=110.619+n*1.51
        tile(a,b,v,v+1.51,.018,concrete[Math.floor(rnd()*5)])
      }
      for(const v of [111.5,114.57,122.8,130.6]){
        trim(a,b,v,v+.33,.038,0x574d40)
        for(let j=0;j<4;j++)trim(a+j*.411+.006,a+(j+1)*.411-.006,v+.014,v+.313,.042,rnd()>.5?0x916e55:0x816651)
      }
    }
    if(Math.abs(a)<88){
      for(let n=0;n<11;n++){
        const v=63.326+n*2.197
        const e=Math.min(v+2.197,87.446-Math.max(0,(Math.abs(a)-17)*.181))
        if(v<e)tile(a,b,v,e,.044,concrete[Math.floor(rnd()*5)])
      }
    }
  }
  // A pair of flangeways curves with the median north and south.
  const curve=(u:number)=>71.39-.000476*u*u
  const stripe=(a:number,b:number,y:number,d:number,width:number,tint:number)=>
    m.quad(pos(a,curve(a)+d,y),pos(b,curve(b)+d,y),pos(b,curve(b)+d+width,y),pos(a,curve(a)+d+width,y),tint)
  for(let a=-121;a<121;a+=2){
    const b=a+2
    stripe(a,b,.063,-3.996,7.992,0x8b8378)
    for(const side of [-1,1]){
      const middle=side*1.792
      stripe(a,b,.079,middle-1.246,2.492,0x877a67)
      for(const rail of [-.714,.714]){
        const q=middle+rail
        stripe(a,b,.087,q-.115,.23,0x302a26)
        stripe(a,b,.099,q-.039,.078,0xaaa9a6)
      }
      if(a>=-67&&a<=67){
        stripe(a,b,.073,side*4.204,.316,0xcaa04f)
        for(let j=0;j<6;j++)m.rod(pos(a+j/3,curve(a)+side*4.204+.14,.081),pos(a+j/3,curve(a)+side*4.204+.14,.093),.044,0xe2c06f,6)
      }
    }
  }
  for(const k of [-1,1])trim(4.13*k+.73,4.13*k+1,63.66,87.16,.104,0xe1ddd3)
  for(const [i,u] of posts.entries()){
    const v=65.04
    m.rod(pos(u,v,0),pos(u,v,7.813),.143,0x475450,10,.089)
    m.rod(pos(u,v,.024),pos(u,v,1.169),.214,0x323a3a,12,.198)
    for(const y of [1.168,1.27,5.87,6.04,7.56])m.rod(pos(u,v,y),pos(u,v,y+.065),.156,iron,8)
    m.rod(pos(u,v,7.274),pos(u,curve(u)+2.374,6.313),.047,0x4e5150,6)
    m.rod(pos(u,v,5.99),pos(u,curve(u)+.55,6.578),.029,0x5f605d,5)
    m.rod(pos(u,v,7.561),pos(u,curve(u)+2.374,6.313),.021,iron,4)
    const next=posts[i+1]
    if(next)for(const side of [-1,1]){
      const pin=(i:number,y:number)=>pos(i,curve(i)+1.792*side,y)
      m.rod(pin(u,6.32),pin(u,6.12),.078,0x453e37,6)
      m.rod(pin(u,6.12),pin(next,6.12),.019,iron,4)
    }
  }
}
function promenadeLight(m:Batch,u:number,d:number){
  const p=(h:number)=>pos(u,d,h)
  for(const [a,b,r,t]of [[-.053,.538,.298,.263],[.538,.614,.293,.293],[.614,.736,.283,.204],[.763,1.612,.195,.167],[1.612,1.763,.214,.177],[1.763,1.948,.17,.098],[1.948,5.139,.114,.071],[5.069,5.251,.144,.125],[5.251,5.4,.104,.178]]){
    m.rod(p(a),p(b),r,iron,12,t)
  }
  for(const side of [-1,1]){
    for(let i=0;i<10;i++){
      const f=(a:number)=>pos(u+side*(.4-.416*Math.cos(a)),d,4.62+.5*Math.sin(a))
      m.rod(f(Math.PI*i/10),f(Math.PI*(i+1)/10),.044,iron,5)
    }
    m.rod(p(4.58),pos(u+.81*side,d,4.58),.062,iron,7)
  }
  for(const v of [-1,0,1]){
    const h=v?4.586:5.396
    const pt=(y:number)=>pos(u+v*.814,d,h+y)
    m.rod(pt(0),pt(.2),.089,iron,8,.184)
    m.rod(pt(.2),pt(.289),.179,0x7a6c58,8,.23)
    m.rod(pt(.289),pt(.68),.23,white,10,.174)
    m.rod(pt(.68),pt(.788),.176,white,10,.066)
    m.rod(pt(.786),pt(.842),.097,iron,8,.014)
    m.lights.push(pt(.511))
  }
}

export function embarcadero(m:Batch,p:Paving['walk'],x:number,z:number){
  if(Math.hypot(x-port.cx,z-port.cz)>362)return
  roadway(m,p)
  for(const [u,d,h]of palms){
    const [a,b]=at(u,d)
    datePalm(m,a,b,h,Math.hypot(a-x,b-z)<84)
    m.rod(pos(u,d,.012),pos(u,d,.234),1.233,0x9a9586,18)
    m.rod(pos(u,d,.234),pos(u,d,.261),1.171,0x544536,18)
    for(let i=0;i<18;i++){
      const f=(k:number,r:number):V=>pos(u+Math.cos(k*Math.PI/9)*r,d+Math.sin(k*Math.PI/9)*r,.255)
      m.quad(f(i,1.216),f(i+1,1.216),f(i+1,.447),f(i,.447),0x503e2b)
    }
  }
  for(const u of lamps)promenadeLight(m,u,37.4)
  for(const u of orbs){
    const d=38.4
    for(let i=0;i<12;i++){
      const y=(i/12-.5)*Math.PI,z=((i+1)/12-.5)*Math.PI
      m.rod(pos(u,d,.41+.387*Math.sin(y)),pos(u,d,.41+.387*Math.sin(z)),.387*Math.cos(y),0xa7a299,16,.387*Math.cos(z))
    }
  }
}
