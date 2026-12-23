import {Batch,surface,type V} from './geometry'
import {ground,seeded,type XY} from './terrain'
import type {Paving} from './paving'
import {palm} from './trees'

const pale=0xd4d1bf,slate=0x6e716d,wall=0xb0ad9e,green=0x364c47,steel=0x293437
const concrete=[0xbeb8a9,0xbab5a8,0xb6b3a3,0xc4c0b3,0xbbbaab]
const tau=2*Math.PI
const dx=.7518,dz=-.6594
const near=(u:number,v:number):XY=>[-179+dx*u+dz*v,-4110+dz*u-dx*v]
const point=(u:number,v:number,h=0)=>surface(...near(u,v),h)
const railruns=[[-51,-33],[-27,-6],[6,24],[29,41]]

function coveCoordinates(x:number,z:number){
  return [(x+179)*dx+(z+4110)*dz,(x+179)*dz-(z+4110)*dx]
}
export function byRails(x:number,z:number){
  if(x< -260||x> -101||z< -4182||z> -4040)return false
  const [u,v]=coveCoordinates(x,z)
  if(Math.abs(v-9.085)<.287&&railruns.some(([a,b])=>u>a-.247&&u<b+.247))return true
  if(Math.abs(v-5.18)<.34&&[-39,-19,-8.8,8.69,22,37].some(t=>Math.abs(u-t)<.33))return true
  if(Math.abs(v-4.49)<.67&&[-29,-14.64,13.85,32.8].some(t=>Math.abs(t-u)<1.49))return true
  return false
}
export function terrace(x:number,z:number){
  if(x< -260||x> -101||z< -4182||z> -4040)return
  const [u,v]=coveCoordinates(x,z)
  if(u< -54||u>48||v< -5.99||v>19.9)return
  return v<9.13?.096:.139+.093*(v-9.17-Math.floor((v-9.17)/1.526)*1.526)
}

function streetlight(m:Batch,u:number,v:number){
  const [x,z]=near(u,v)
  const p=(h:number):V=>surface(x,z,h)
  m.box(...p(-.22),.595,.52,.595,slate,dx,dz)
  m.box(...p(.287),.633,.096,.633,pale,dx,dz)
  for(const [b,h,r,s,c] of [[.38,.18,.243,.207,steel],[.56,.06,.207,.151,green],[.619,.78,.148,.111,green],[1.396,.071,.121,.133,steel],[1.466,.139,.132,.081,green],[1.598,3.1,.082,.056,green],[4.67,.091,.088,.099,steel],[4.751,.179,.091,.204,green],[4.93,.086,.204,.21,steel],[5.015,.101,.142,.194,0xebdfbe],[5.115,.297,.193,.251,0xf6e7c7],[5.398,.094,.25,.193,0xf4e8cb],[5.49,.115,.191,.054,green],[5.603,.106,.048,.029,steel]]){
    m.rod(p(b),p(b+h),r,c,12,s)
  }
  for(let j=0;j<6;j++){
    const a=tau*j/6
    const side=(h:number,d:number):V=>[x+Math.sin(a)*d,p(h)[1],z+Math.cos(a)*d]
    m.rod(side(4.99,.172),side(5.411,.256),.012,steel)
    m.rod(side(5.411,.256),side(5.5,.183),.013,steel)
  }
  m.lights.push(p(5.27))
}

function bench(m:Batch,u:number,v:number){
  const p=(a:number,b:number,y:number)=>point(u+a,v+b,y)
  for(const s of [-.95,.95]){
    m.box(...p(s,0,-.129),.204,.641,.666,wall,dx,dz)
    m.box(...p(s,-.265,.45),.208,.544,.172,wall,dx,dz)
    m.rod(p(s,.213,.554),p(s,.213,.872),.032,green,7)
    m.rod(p(s,.213,.872),p(s,-.266,.872),.036,green,8)
  }
  for(let i=0;i<6;i++){
    const v=-.21+i*.091
    m.box(...p(0,v,.497),2.447,.054,.079,i%2?0xb08054:0x916344,dx,dz)
    if(i<4)m.box(...p(0,-.265,.662+i*.094),2.423,.081,.049,i%2?0xbd8c5c:0x976a49,dx,dz)
  }
}

function promenade(m:Batch,paving:Paving['walk']){
  const rng=seeded(612)
  const tint=()=>concrete[Math.floor(rng()*5)]
  for(let i=-36;i<32;i++){
    const a=1.5*i,b=a+1.5
    for(let j=-4;j<6;j++){
      const v=j*1.52,w=v+1.52
      paving.quad(point(a,v,.061),point(b,v,.061),point(b,w,.061),point(a,w,.061),tint(),.262,1,0,i*.262)
    }
    for(let j=0;j<7;j++){
      const v=9.13+1.526*j,w=v+1.526
      const h=.117+.077*Math.sin(i*.084)*.36
      const c=point(b,w,h+.158),d=point(a,w,h+.158)
      paving.quad(point(a,v,h),point(b,v,h),c,d,tint(),.222,1,0,i*.222)
      m.quad(d,c,point(b,w,-.216),point(a,w,-.216),slate)
      m.quad(point(a,w-.062,h+.148),point(b,w-.062,h+.148),c,d,0xdad0bb)
      m.rod(c,d,.0186,wall,4)
    }
    for(const v of [8.42,-2.991]){
      m.quad(point(a,v,.071),point(b,v,.071),point(b,v+.142,.071),point(a,v+.142,.071),0x695a50)
      for(let j=0;j<3;j++){
        const x=a+j*.5+.028
        m.quad(point(x,v+.012,.077),point(x+.469,v+.012,.077),point(x+.469,v+.133,.077),point(x,v+.133,.077),0x9a7659)
      }
    }
  }
  for(const [a,b] of railruns){
    for(let i=a;i<b;i+=1.5){
      const p=(u:number,y:number)=>point(i+u,9.085,y)
      m.quad(p(0,.118),p(1.5,.118),p(1.5,.29),p(0,.29),wall)
      m.quad(p(0,.293),p(1.5,.293),point(i+1.5,8.91,.293),point(i,8.91,.293),pale)
      m.quad(point(i,8.91,.293),point(i+1.5,8.91,.293),point(i+1.5,8.91,.052),point(i,8.91,.052),0x978e82)
      m.rod(p(0,.179),p(0,1.076),.045,green,9)
      for(const h of [.591,.834,1.077]){
        m.rod(p(0,h),p(1.5,h),h>1?.033:.024,green,10)
        m.rod(p(-.063,h),p(.063,h),h>1?.044:.034,0x55574e,8)
      }
      if(i===a||i+1.5===b){
        const u=i===a?i:i+1.5
        m.box(...point(u,9.085,-.216),.448,1.327,.481,wall,dx,dz)
        m.box(...point(u,9.085,1.121),.477,.103,.52,pale,dx,dz)
        m.box(...point(u,9.085,1.09),.464,.039,.483,slate,dx,dz)
      }
    }
  }
  for(const u of [-39,-19,-8.8,8.69,22,37])streetlight(m,u,5.18)
  for(const u of [-29,-14.64,13.85,32.8])bench(m,u,4.49)
  for(let i=-4;i<5;i++){
    const [x,z]=near(15*i,-7.48)
    palm(m,x,z,7+2*rng())
  }
  for(const u of [-34,-6.4,5.72,27]){
    for(let i=0;i<10;i++){
      const v=9.42+i*1.071
      const a=point(u,v,1.09),b=point(u,v+1.071,1.09)
      m.rod(a,b,.031,0x605f56,8)
      if(i%2===0)m.rod(a,point(u,v,.036),.035,0x575e55,8)
      if(i===9)m.rod(b,point(u,v+1.071,-.07),.031,0x605f56,8)
    }
  }
}

const pier:XY[]=[[-592,-4223],[-589,-4278],[-590,-4324],[-583,-4372],[-565,-4414],[-537,-4451],[-505,-4479],[-468,-4504],[-430,-4517],[-396,-4508]]
function jetty(m:Batch,path:XY[],concrete:boolean){
  const rand=seeded(8321),w=concrete?8.56:5.17,h=concrete?3.87:2.98
  let k=0
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[bx,bz]=path[i]
    const l=Math.hypot(x-bx,z-bz)
    const n=Math.ceil(l/5.35)
    const u=(bx-x)/l,v=(bz-z)/l
    for(let j=0;j<n;j++,k++){
      const s=(j+.5)*l/n
      const p=(a:number,b:number,y:number):V=>[x+u*(s+a)-v*b,y,z+v*(s+a)+u*b]
      const iron=concrete?0x696e68:0x504036
      m.box(...p(0,0,h-.683),l/n+.524,.687,w,concrete?0x988f80:0x674e39,u,v)
      m.box(...p(0,0,h-.247),l/n+.459,.246,w+.17,concrete?0xd6c9b1:0xae8560,u,v)
      for(const sign of [-1,1]){
        const side=sign*(w*.5-.31)
        m.rod(p(0,side,-.74),p(0,side,h),concrete?.427:.247,iron,8)
        m.rod(p(0,side,-.56),p(0,side,.68+rand()*.36),concrete?.433:.258,0x2e3534,7)
        m.rod(p(-2.94,side,h-.552),p(2.94,side,.15),.119,iron,5)
        for(const y of [.48,.998])m.rod(p(-2.81,side,h+y),p(2.81,side,h+y),.062,0x46494a,6)
        for(const a of [-1.32,1.32])m.rod(p(a,side,h),p(a,side,h+1),.067,0x303b39,5)
        if(k%5===1&&sign>0){
          m.rod(p(0,side,h),p(0,side,h+4.11),.078,iron,6,.052)
          m.rod(p(0,side,h+4.11),p(0,side,h+4.64),.241,0xe1ddc9,7,.152)
        }
        if(concrete&&k%3===0)m.box(...p(0,side*.757,h),2,.83,.72,0xa49d91,u,v)
        if(!concrete&&k%2===0)m.rod(p(0,side,-.148),p(0,side,h+1.66),.183,0x483f31,6)
      }
    }
  }
}
function breakwaters(m:Batch){
  jetty(m,pier,true)
  jetty(m,[[-112,-4329],[-157,-4373],[-252,-4466]],false)
  jetty(m,[[-127,-4233],[-156,-4260]],false)
  jetty(m,[[-35,-4268],[-51,-4389],[-67,-4477]],false)
  const sand=seeded(693)
  for(let i=0;i<146;i++){
    const x=-294+i*1.64,z=-4429-(i/146)**.741*227
    m.box(x,-.74,z,3.7,2.61+sand(),4.16,sand()>.5?0x5a554e:0x6a645a,.736,-.677)
  }
  for(let i=0;i<21;i++){
    const a=i*tau/21
    m.rod([-396+11*Math.sin(a),-.75,-4506+11*Math.cos(a)],[-396+11*Math.sin(a),4.13,-4506+11*Math.cos(a)],.487,0x6a6359,7)
  }
  m.rod([-396,3,-4506],[-396,4,-4506],14,0xc2b09c,24)
}

export function aquaticPark(m:Batch,paving:Paving['walk'],x:number,z:number){
  if(Math.abs(x+279)>461||Math.abs(z+4217)>469)return
  promenade(m,paving)
  breakwaters(m)
}
