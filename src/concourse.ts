import { Batch, type V } from './geometry'
import { ground, seeded, type XY } from './terrain'
import { tree, palm } from './trees'
import type { Furniture } from './streetscape'

// The landmark survey describes a 240 ft wide sandstone pavilion and a pair
// of open peristyles. Keep the band's sight line down the axis of the fountains.
const t=.67267,r=.73994
export const promenade=(lateral:number,ahead:number):XY=>[-4271+ t*lateral+r*ahead,16+r*lateral-t*ahead]
export const axis=Math.atan2(r,-t)
export function inPlaza(x:number,z:number){
  if(x< -4330||x>-4040||z>74||z< -199)return false
  const u=(x+4271)*t+(z-16)*r,v=(x+4271)*r-(z-16)*t
  return Math.abs(u)<47&&v>-13&&v<223
}
const basins=[71,116,164]
export function inFountain(x:number,z:number){
  if(!inPlaza(x,z))return false
  const u=(x+4271)*t+(z-16)*r,v=(x+4271)*r-(z-16)*t
  if(Math.abs(u)<37&&v<12&&v>-6)return true
  if(Math.abs(u)>9)return false
  return basins.some(a=>u*u+(v-a)**2<(a===116?8.9:5.1)**2)
}
function site(u:number,h:number,v:number):V{
  const [x,z]=promenade(u,v)
  return [x,ground(x,z)+h,z]
}
const stone=0xc6b29b,face=0xd7c4ae,base=0x9e8e7d,mould=0xe7d3b6,shade=0x846c59
function temple(m:Batch){
  const groundLevel=ground(-4271,16)-.47
  const pt=(x:number,y:number,d:number):V=>{
    const [a,b]=promenade(x,d)
    return [a,groundLevel+y,b]
  }
  const block=(x:number,y:number,d:number,w:number,h:number,l:number,c=stone)=>{
    m.box(...pt(x,y,d),w,h,l,c,t,r)
  }
  const column=(x:number,v:number,y:number,top:number,rad:number)=>{
    const round=(h:number,start:number,end:number,H:number,c:number)=>m.rod(pt(x,h,v),pt(x,h+H,v),rad*start,c,16,rad*end)
    block(x,y,v,rad*2.85,.54,rad*2.85,face)
    round(y+.53,1.36,1.21,.24,base)
    round(y+.77,1.23,1.16,.13,mould)
    round(y+.89,1.16,1.18,.17,stone)
    round(y+1.06,1,.87,top-y-1.96,face)
    round(top-.9,1.12,.98,.17,base)
    round(top-.73,.98,1.26,.46,face)
    round(top-.27,1.44,1.44,.12,stone)
    block(x,top-.15,v,rad*2.89,.15,rad*2.89,mould)
    if(rad>.5)for(let j=0;j<14;j++){
      const a=2*Math.PI*j/14,px=Math.cos(a)*rad,pz=Math.sin(a)*rad
      m.rod(pt(x+px*.99,y+1.08,v+pz*.99),pt(x+px*.865,top-.89,v+pz*.865),.034,mould,5)
      m.rod(pt(x+px,top-.87,v+pz),pt(x+px*1.29,top-.254,v+pz*1.29),rad*.143,face,5)
    }
  }
  for(let j=0;j<7;j++)block(0,-1.45+j*.184,3.43,74.6-j*.23,1.95,16.7-j*.63,j%2===0?base:stone)
  block(0,.96,2.14,23.4,.95,16.22,face)
  block(0,1.85,3.26,23.51,.123,14.25,base)
  block(0,1.923,3.26,23.54,.09,14.27,mould)
  block(0,2.011,3.26,23.46,.091,14.18,stone)
  const spring=9.22,rad=7.79
  for(const s of [-1,1]){
    block(9.7*s,1.83,1.1,3.94,15.74,13.88,stone)
    for(let j=0;j<19;j++)block(9.662*s,2.47+j*.807,8.049,3.851,.037,.032,base)
    for(const x of [8.865,10.765]){
      block(x*s,1.87,8.11,1.9,1.006,1.62,base)
      column(x*s,8.261,2.87,17.53,.679)
    }
    const side=s*24.31
    for(let j=0;j<8;j++){
      const x=s*(13.26+j*3.071)
      for(const d of [-1.67,6.084])column(x,d,1.63,9.91,.463)
    }
    block(side,9.91,2.267,25.74,.19,9.094,mould)
    block(side,10.10,2.267,25.22,.835,8.843,stone)
    block(side,10.95,2.267,25.39,.13,9.063,base)
    block(side,11.08,2.267,25.73,.338,9.425,face)
    block(side,11.42,2.267,25.89,.12,9.583,mould)
    for(let j=0;j<9;j++)block(s*(12.31+j*3.02),11.54,6.587,.79,.963,.951,face)
    for(let j=0;j<69;j++){
      const x=s*(12.33+.349*j)
      m.rod(pt(x,11.54,6.587),pt(x,12.37,6.587),.131,stone,6,.082)
    }
    block(side,12.37,6.587,25.072,.221,.719,face)
    block(s*36.01,1.676,2.267,1.61,8.234,8.963,face)
  }
  // Recessed half-cylinder turns into a coffered quarter sphere above the stage.
  const bowl=(a:number,b:number,R=rad):V=>pt(
    Math.cos(a)*R*Math.cos(b),
    spring+Math.sin(b)*R,
    7.78-Math.sin(a)*R*Math.cos(b)*1.284
  )
  for(let k=0;k<28;k++){
    const a=k*Math.PI/28,b=(k+1)*Math.PI/28
    const floor=(a:number):V=>{const p=bowl(a,0);p[1]=groundLevel+2.1;return p}
    m.quad(floor(a),floor(b),bowl(b,0),bowl(a,0),k%2===0?base:0xad9783)
    for(let j=0;j<9;j++){
      const lo=j*Math.PI/18,hi=(j+1)*Math.PI/18
      m.quad(bowl(a,lo),bowl(b,lo),bowl(b,hi),bowl(a,hi),j%2?0xaf967e:base)
      for(const u of [lo,lo+.034])m.quad(bowl(a,u,rad-.23),bowl(b,u,rad-.23),bowl(b,u+.023),bowl(a,u+.023),face)
      m.quad(bowl(a,lo,rad-.16),bowl(a+.016,lo),bowl(a+.016,hi),bowl(a,hi,rad-.16),mould)
    }
    m.rod(bowl(a,0,rad-.21),bowl(b,0,rad-.21),.144,face,6)
  }
  for(let i=0;i<64;i++){
    const a=i*Math.PI/64,b=(i+1)*Math.PI/64
    const edge=(v:number,R:number,z:number)=>pt(Math.cos(v)*R,spring+Math.sin(v)*R,z)
    m.quad(edge(a,rad,7.78),edge(b,rad,7.78),pt(Math.cos(b)*rad,17.68,7.78),pt(Math.cos(a)*rad,17.68,7.78),stone)
    m.quad(edge(a,rad-.07,7.74),edge(b,rad-.07,7.74),edge(b,rad-.07,8.296),edge(a,rad-.07,8.296),base)
    for(const [s,e,d,c] of [[-.09,.158,8.304,mould],[.15,.494,8.134,face],[.487,.578,8.232,base],[.568,.677,8.289,mould]]){
      m.quad(edge(a,rad+s,d),edge(b,rad+s,d),edge(b,rad+e,d),edge(a,rad+e,d),c)
      m.quad(edge(a,rad+e,7.777),edge(b,rad+e,7.777),edge(b,rad+e,d),edge(a,rad+e,d),stone)
    }
  }
  block(0,17.5,1.5,23.894,.248,15.56,mould)
  block(0,17.746,1.5,23.662,1.365,15.21,face)
  block(0,19.106,1.5,23.973,.272,15.8,base)
  for(let j=-35;j<=35;j++)block(j*.336,19.36,9.394,.181,.251,.341,face)
  block(0,19.616,1.5,24.68,.334,16.53,mould)
  block(0,19.951,1.5,24.07,1.43,15.984,stone)
  block(0,21.38,1.5,24.39,.237,16.215,face)
  for(let j=-4;j<=4;j++){
    block(j*2.783,20.191,9.524,.273,1.19,.299,face)
    block(j*2.783,21.517,9.524,.458,.16,.41,base)
  }
  for(let k=0;k<4;k++){
    const floor=2.118+k*.26
    block(0,floor,-1.15+k*-1.607,12.8-1.78*k,.216,1.64,shade)
  }
}
export function musicSquare(m:Batch,paving:Pick<Batch,'quad'>,furniture:Furniture[],x:number,z:number){
  if(Math.hypot(x+4189,z+53)>432)return
  temple(m)
  const random=seeded(84461)
  for(let v=10;v<211;v+=3){
    const span=47*Math.sqrt(Math.max(.08,1-((v-107)/114)**2))
    for(let j=-span;j<span;j+=3.5){
      const u=Math.min(span,j+3.5)
      const pavement=Math.abs(j)<9 || Math.abs(v-115)<6 ||Math.abs(j)>span-3.5
      const tint=pavement?0xe5dece:0xe7d3ae
      paving.quad(site(j,-.021,v),site(u,-.021,v),site(u,-.021,v+3),site(j,-.021,v+3),tint,(u-j)/8,.446,.032,v/9)
    }
  }
  for(const side of [-1,1]){
    for(const row of [10.86,20.67,31.07]){
      for(let v=23;v<197;v+=11){
        const u=side*row
        if(Math.abs(v-115)<9||(row>29&&(v<38||v>174)))continue
        const [px,pz]=promenade(u,v)
        if(Math.hypot(px-x,pz-z)>235)continue
        tree(m,px,pz,random,Math.hypot(px-x,pz-z)<56)
        if(row<11&&v<110){
          const center=site(u,.009,v+5.2)
          const [a,h,b]=center
          const facing=(up:number)=>site(u,up,v+5.2)
          m.rod(facing(0),facing(3.87),.061,0x253236,8)
          m.rod(facing(0),facing(.75),.134,0x29302e,10,.086)
          m.rod(facing(3.68),facing(3.88),.117,0x202c2c,9,.17)
          m.bush(a,h+4.09,b,.214,.277,.214,0xfdf1bf)
          m.lights.push([a,h+4.09,b])
        }
      }
    }
    for(let j=0;j<15;j++){
      const u=side*(j%2===0?6.04:15.39)
      const v=24+Math.floor(j/2)*4.44
      if(Math.abs(u)<7&&v>37&&v<52)continue
      const [a,b]=promenade(u,v),h=ground(a,b)
      const bench=(q:number,y:number,d:number,w:number,size:number,len:number,c:number)=>{
        const [p,l]=promenade(u+q,v+d)
        m.box(p,h+y,l,w,size,len,c,t,r)
      }
      bench(0,.396,0,3.96,.131,.52,0xc8b8a1)
      bench(0,.577,.21,3.96,.381,.092,0xc7bbab)
      for(const off of [-1.6,0,1.6])bench(off,-.171,0,.156,.575,.4,0x787368)
      furniture.push({p:promenade(u,v),type:'seat',name:'Sit facing the bandshell'})
    }
    for(const v of [33,78,147,185]){
      const [a,b]=promenade(side*41,v)
      palm(m,a,b,8.1+random()*3.4)
    }
  }
  for(const v of basins){
    const size=v===116?8.88:5
    const point=site(0,.13,v)
    const [x,y,z]=point
    const level=(r:number,h:number,a:number):V=>[x+Math.cos(a)*r,y+h,z+Math.sin(a)*r]
    for(let k=0;k<58;k++){
      const a=k*Math.PI/29,b=(k+1)*Math.PI/29
      m.quad(level(size,-.69,a),level(size,-.69,b),level(size,.347,b),level(size,.347,a),base)
      m.quad(level(size+.12,.347,a),level(size+.12,.347,b),level(size-.295,.347,b),level(size-.295,.347,a),face)
      m.tri(level(0,.303,0),level(size,.302,a),level(size,.302,b),0x75afba)
      if(k%2)continue
      let p=level(.98,.327,a)
      for(let i=1;i<=9;i++){
        const q=level(.98+i*.264,.334+4.9*(i/9)*(1-i/9),a)
        m.rod(p,q,.015,0xa0d6e7,4)
        p=q
      }
    }
    m.rod(level(0,.275,0),level(0,1.73,0),.636,shade,12,.196)
    m.rod(level(0,1.57,0),level(0,1.76,0),.228,stone,16,.741)
  }
}
