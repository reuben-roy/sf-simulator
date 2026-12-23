import * as T from 'three'
import {RoomKit,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import type {V} from './geometry'
import {festoon,drape} from './stagecraft'
import {pendant} from './retail'
import {garland} from './wedding-table'
import {seeded} from './terrain'

const brown=0x553329,pine=0xab7747,gold=0xb18d4f,wine=0x7e2832,cream=0xf1dcaf
const style=[0xd7764a,0x3f7781,0x8b4039,0xb79b53,0x75928b]

function leadlight(k:RoomKit,x:number,y:number,z:number,side:number,tint:number){
  const f=k.carpentry,m=k.hardware
  const ry=side===1?pi:0
  const g=(u:number,h:number,d=.17):V=>[x+u,y+h,z-side*d]
  f.box(g(0,-.334,.08),[1.69,1.32,.09],brown)
  f.rod(g(0,.246,.161),g(0,.246,.095),.844,brown,39)
  f.box(g(0,-.34,.145),[1.509,1.165,.059],cream)
  f.rod(g(0,.248,.176),g(0,.248,.166),.752,cream,39)
  for(const s of [-1,1]){
    f.box(g(s*.799,-.354,.224),[.113,1.396,.135],pine)
    f.box(g(s*.779,-.974,.242),[.204,.184,.173],gold)
  }
  f.box(g(0,-1.046,.239),[1.914,.096,.376],pine)
  f.box(g(0,-1.126,.187),[1.787,.091,.196],brown)
  for(const dy of [-.929,-.052,.229]){
    f.box(g(0,dy,.224),[1.583,.086,.127],pine)
    m.box(g(0,dy+.028,.286),[1.578,.019,.021],gold)
  }
  for(const [r,col]of [[.772,pine],[.852,brown],[.876,gold]]){
    f.line(35,t=>g(r*Math.cos(pi*t),.249+r*Math.sin(pi*t),.226),r>.86?.021:.049,col,8)
  }
  const w=768
  const colors=['#b74c32','#2f6577','#f9c55e','#97c9bc','#8f3136','#e6a84c','#fcda86','#438e86']
  k.decal(g(0,.036,.185),1.468,1.856,c=>{
    const cx=w/2
    c.beginPath();c.arc(cx,cx,cx,pi,tau)
    c.lineTo(w,w*1.28);c.lineTo(0,w*1.28);c.closePath();c.clip()
    const r=seeded(Math.round(x*1742))
    for(let i=0;i<17;i++){
      for(let j=0;j<13;j++){
        const u=j*69+(i%2)*34.5,v=i*69
        c.fillStyle=r()>.774?'#f7d9a4':'#fcebc3'
        c.strokeStyle='#594732';c.lineWidth=4
        c.beginPath();c.moveTo(u-35,v);c.lineTo(u,v+66);c.lineTo(u+35,v);c.lineTo(u,v-66);c.closePath();c.fill();c.stroke()
      }
    }
    c.translate(cx,cx)
    for(let i=0;i<12;i++){
      c.rotate(pi/6)
      c.fillStyle=colors[(i+tint)%8]
      c.strokeStyle='#39291c';c.lineWidth=9
      c.beginPath();c.ellipse(0,154,38,117,0,0,tau);c.fill();c.stroke()
      c.fillStyle='#fff1bc'
      c.beginPath();c.arc(0,295,19,0,tau);c.fill();c.stroke()
    }
    c.strokeStyle='#77513b';c.lineWidth=9
    for(const j of [72,322,341]){c.beginPath();c.arc(0,0,j,0,tau);c.stroke()}
    c.fillStyle='#ffe177';c.beginPath();c.arc(0,0,63,0,tau);c.fill();c.stroke()
    c.fillStyle='#513422';c.fillRect(-6,-41,12,82);c.fillRect(-28,-15,56,10)
    for(let i=0;i<7256;i++){
      c.fillStyle='rgba(86,60,48,'+(.04+r()*.212)+')'
      c.fillRect(r()*768-384,r()*971-384,r()*6,2)
    }
  },[0,ry,0],k.static,w,971,true)
  for(const s of [-1,1])f.box(g(.371*s,-.368,.238),[.039,1.127,.067],brown)
  f.rod(g(0,.013,.224),g(0,.245,.224),.037,brown)
}

export function timberRoof(k:RoomKit,reception:boolean){
  const z=k.length,h=k.ceiling,f=k.carpentry,m=k.hardware
  for(const side of [-1,1]){
    for(let i=0;i<5;i++){
      const x=-2.917+i*2.918
      leadlight(k,x,2.676,z*side,side,i)
      const frame=x+1.446
      f.box([frame,h/2,z*side-.132*side],[.207,h,.257],brown)
      for(const [y,s] of [[1.247,.273],[1.325,.336],[3.571,.314],[3.736,.376],[3.836,.484]]){
        f.box([frame,y,(z-.14)*side],[s,.074,s],s>.35?pine:gold)
      }
      const from:V=[frame,3.81,(z-.137)*side]
      const apex:V=[frame,h-.314,(z-1.464)*side]
      m.rod([frame,3.719,(z-.375)*side],[frame,h-.456,(z-1.312)*side],.019,gold)
      f.line(15,t=>[frame,from[1]+(apex[1]-from[1])*Math.sin(quarter*t),
        from[2]+(apex[2]-from[2])*(1-Math.cos(quarter*t))],.094,brown,8)
      if(i>0&&i<4){
        const a:V=[frame,3.991,(z-.278)*side],b:V=[frame-2.916,3.993,(z-.278)*side]
        if(reception)garland(k,a,b,.553,.173)
        else festoon(k,a,b,.431,.286)
      }
    }
    const post=side*(z-.317)
    drape(k,[-4.371,.021,post*.693],2.439,4.517,quarter,-side,wine)
    k.block(-4.41,3.414*side,.297,2.37)
    for(const x of [9.781,8.886]){
      k.prop('fern',[x,0,side*(x<9?4.377:3.774)],.441*side,1.34)
      k.block(x,side*(x<9?4.377:3.774),.641,.64)
    }
    for(let i=0;i<3;i++){
      const a=i*4.728
      festoon(k,[a-4.336,4.637,4.764*side],[a-2.127,4.773,0],1.213,.413)
      festoon(k,[a-2.127,4.773,0],[a+.382,4.638,4.764*side],1.04,.414)
    }
  }
  for(const x of [-4.312,-1.442,1.491,4.406,7.315,10.223]){
    f.box([x,h-.489,0],[.216,.206,2*z],brown)
    f.box([x,h-.596,0],[.141,.069,2*z],pine)
    for(let j=-4;j<=4;j++){
      m.rod([x,h-.326,j],[x,h-.099,j+.429],.017,gold,6)
      m.rod([x,h-.326,j],[x,h-.099,j-.429],.017,gold,6)
    }
    if(x>0)pendant(k,x,3.392,0,0x805139,1.549)
  }
  f.rod([-4.369,4.617,z],[-4.369,4.617,-z],.049,gold)
}
export function courtDoors(k:RoomKit){
  const x=-4.779,z=k.length,h=k.ceiling,f=k.carpentry
  const frame=k.finish(0x825639,'oak',[1.606,1.242])
  const wall=k.finish(0xf2d2a1,'ash',[.7,1.472])
  k.box([x,(h+3.53)/2,0],[.307,h-3.53,2*z],wall)
  for(const y of [3.509,3.614,4.401])f.box([x,y,0],[.526,.089,2*z],brown)
  for(const s of [-1,1]){
    k.box([x,1.754,s*(z+1.838)/2],[.293,3.51,z-1.838],wall,0)
    k.block(x,s*(z+1.841)/2,.409,z-1.834)
    k.partitions.push({x,z1:s>0?1.834:-z,z2:s>0?z:-1.834})
    k.box([x,1.741,1.922*s],[.503,3.525,.228],frame)
    for(const d of [-1,1])for(let i=0;i<4;i++){
      const a=1.668*i+.401
      const i1=s*(1.029+i*.19)
      f.box([x+.196*d,3.651,i1],[.051,.163,.119],style[i])
    }
  }
  k.box([x,3.473,0],[.533,.213,4.028],frame)
  k.carpentry.rod([x,3.471,2.091],[x,3.471,-2.091],.12,pine)
  const row=new Form()
  for(let i=0;i<16;i++)row.box([x+.176,3.993,(i-7.5)*.382],[.034,.348,.198],style[i%5])
  k.mesh(row)
  garland(k,[x-.13,3.268,-1.822],[x-.13,3.268,1.822],.42,.12)
}
