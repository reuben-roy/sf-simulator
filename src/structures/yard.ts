import {dial} from '../port-halls'
import {wallUV} from '../curtain-wall'
import type {Building} from '../buildings'
import {Batch,type Parts,surface,type V} from '../geometry'
import {ground,type XY} from '../terrain'
import {type Site,siteID} from './model'
import type {Paving} from '../paving'

// A fictional brownfield on the waterfront. These plots use exactly the
// same facade generator, ownership and support solver as every city lot.
export const pad:XY=[3850,2820]
export const highrise:XY=[3790,2700]
const plot=(x:number,z:number,w:number,h:number,d:number):Building=>
  [h,x,z,-w/2,-d/2,w/2,-d/2,w/2,d/2,-w/2,d/2]
export const plots=[
  plot(...highrise,24,96,18),plot(3832,2700,16,19,16),plot(3858,2700,16,9,14),
  plot(3712,2680,24,78,18),plot(3738,2618,18,55,24),plot(3888,2646,24,87,18),
  plot(3702,2768,24,8,14),plot(3736,2770,28,15,14),plot(3908,2749,12,10,22),
  plot(...pad,20,16,17),plot(3714,2820,20,16,17),
  plot(3816,2774,14,8,12),plot(3874,2783,12,10,22),
  plot(3710,2724,12,9,16),
]
export const inYard=(x:number,z:number)=>x>3610&&x<4060&&z>2570&&z<3070
const concrete=0xa6a49e,frame=0x384345,oxide=0xac482b,paint=0xe8b34c
export function details(m:Batch,b:Building){
  const [h,x,z]=b
  const w=Math.abs(b[3])*2,d=Math.abs(b[4])*2
  const y=ground(x,z),roof=y+h
  if(z===2820){
    for(const side of [-1,1])for(const s of [-1,1]){
      const railing=(a:number,b:number,bias:number):V=>[x+(s>0?a:b),roof+bias,z+(s>0?b:a)]
      const edge=side*(s>0?d/2-.2:w/2-.2)
      const span=s>0?w/2-.2:d/2-.2
      m.rod(railing(-span,edge,.68),railing(span,edge,.68),.042,paint,7)
      for(let t=-span;t<=span;t+=2.22)m.rod(railing(t,edge,0),railing(t,edge,.68),.046,frame)
      m.rod(railing(-span,edge,.34),railing(span,edge,.34),.026,frame)
    }
    for(let a=-8;a<9;a+=.45)m.box(x+a,roof+.015,z-6.72,.2,.018,.88,a%.9<.15?frame:paint,.87,.5)
    m.box(x,roof+.015,z-5.96,17,.016,.075,0xfaf1db)
  }else{
    for(const side of [-1,1]){
      m.box(x,roof-.28,z+side*d*.5,w+.31,.38,.45,oxide)
      for(let i=-w/2+1;i<w/2;i+=3)m.box(x+i,y,z+side*d*.5,.19,h,.26,frame)
    }
  }
}
export function yard(x:number,z:number,m:Batch,p:Paving,parts:Parts){
  if(Math.hypot(x-3830,z-2740)>646)return
  for(let i=3644;i<3950;i+=9)for(let j=2587;j<2867;j+=9){
    const edge=ground(i,j)
    if(edge<.55)continue
    p.street.quad(surface(i,j,.047),surface(i+9,j,.047),surface(i+9,j+9,.047),surface(i,j+9,.047),
      ((i*951+j*349)>>>0)%7===0?0x9c9b93:0x93948f,.754,.754)
  }
  // A short deck crossing between two independently supported approaches.
  for(let i=-2;i<=2;i++){
    const mid=2930+i*38,cx=3950,w=14.4,d=37.92,top=16,bridge=i===0
    const bottom=ground(cx,mid)
    const kind=bridge?'bridge':'viaduct',color=bridge?oxide:frame
    const first=m.count
    const site:Site={id:siteID(kind,cx,mid),kind,base:[cx,bottom,mid],size:[w,top-bottom,d],yaw:0,
      material:bridge?'steel':'concrete',clearance:top-bottom-1.7,piers:[[-4.3,-15],[4.3,-15],[-4.3,15],[4.3,15]]}
    for(const [u,v] of site.piers!){
      const y=ground(cx+u,mid+v)
      m.box(cx+u,y-.68,mid+v,2.81,1.43,2.82,concrete)
      m.box(cx+u,y+.75,mid+v,1.42,top-2.45-y,1.42,0x908f89)
      for(let a=0;a<3;a++)m.box(cx+u,top-2.82+a*.36,mid+v,1.82+a*.68,.37,1.62+a*.42,concrete)
    }
    m.box(cx,top-.66,mid,w,.57,d,concrete)
    m.box(cx,top-.09,mid,w-.28,.09,d,0x56585a)
    for(let k=-15;k<18;k+=6)m.box(cx,top+.004,mid+k,.14,.012,3.6,0xf2e7cb)
    for(const side of [-1,1]){
      const a=cx+side*6.77
      m.box(a,top-.09,mid,.69,.82,d,0xb7b4aa)
      m.box(a,top+.75,mid,.27,.14,d,color)
      m.box(cx+side*6,top+.005,mid,.14,.015,d,paint)
      for(let k=-18;k<=18;k+=3)m.box(a,top+.88,mid+k,.31,.19,.15,0xebe7d8)
      for(const j of [1.7,.61])m.box(cx+side*3.8,top-j,mid,1.23,.23,d,color)
      m.box(cx+side*3.8,top-1.58,mid,.43,1.06,d,color)
      if(bridge){
        m.box(a,top+5.71,mid,.48,.36,d,oxide)
        for(let k=0;k<6;k++){
          const b=mid-18+k*6
          m.rod([a,top+.86,b],[a,top+5.88,b+3],.214,oxide,4)
          m.rod([a,top+5.88,b+3],[a,top+.86,b+6],.214,oxide,4)
        }
      }
    }
    m.mark({site},parts,first)
  }
}

// The shell below is only used on the four unfinished buildings in the
// yard. All details are owned by their parent so the cuts travel together.
export function industrial(b:Building,solid:Batch,walls:Batch,renovated=false){
  const [h,x,z]=b
  const w=Math.abs(b[3])*2,d=Math.abs(b[4])*2
  const y=ground(x,z),far=y+h
  const tower=x===highrise[0],bare=x===3888,loft=x===3712
  const ink=0x253133,edge=0x748180
  const floors=Math.max(2,Math.round((h-5)/3.9))
  const rise=(h-5)/floors
  const g=(a:number,u:number,v:number,t:number):V=>{
    if(a===0)return [x+u,y+v,z+d/2+t]
    if(a===1)return [x+w/2+t,y+v,z-u]
    if(a===2)return [x-u,y+v,z-d/2-t]
    return [x-w/2-t,y+v,z+u]
  }
  const block=(face:number,u:number,v:number,t:number,l:number,r:number,a:number,c:number)=>{
    const [px,py,pz]=g(face,u,v,t)
    solid.box(px,py,pz,face%2?a:l,r,face%2?l:a,c)
  }
  const clock=tower&&renovated
  const stone=0xecd7ac,copper=0x34726b,bronze=0xb27537
  const edgeTint=clock?stone:tower?0x6c7978:bare?0x99958b:loft?0xb6aa98:0xa28179
  solid.box(x,y-1.35,z,w*.94,6.35,d*.94,ink)
  if(bare)solid.box(x-1.7,y+3,z-2,w*.37,h+1.14,d*.36,0x858780)
  for(let a=0;a<4;a++){
    const span=a%2?d:w
    const stop=span*.5
    const n=Math.round(span/(tower?1.63:2.36))
    const at=(u:number,k:number,t=0)=>g(a,u,k,t)
    for(let j=0;j<5;j++){
      const u=-stop+.46+(span-.92)*j/4
      block(a,u,-.74,-.14,.69,5.88,.8,concrete)
      block(a,u,.15,.28,.48,.44,.05,paint)
      block(a,u,.61,.28,.48,.39,.05,ink)
      block(a,u,1.05,.28,.48,.44,.05,paint)
    }
    block(a,0,4.29,.03,span+.43,.71,.74,edgeTint)
    if(bare){
      for(let j=0;j<=3;j++){
        const u=-stop+.42+(span-.84)*j/3
        block(a,u,4.8,-.37,.68,h-4.8,.68,edgeTint)
        for(let v=h;v<h+1.66;v+=2)for(const q of [-.16,.16])
          solid.rod(at(u+q,v,-.32),at(u+q,v+1.35,-.35),.045,0x594735,4)
      }
      for(let j=0;j<floors;j++){
        const v=4.9+j*rise
        block(a,0,v+.19,.03,span,.095,.13,paint)
        block(a,0,v+1.08,.041,span,.069,.13,paint)
        if(j>floors-5)block(a,0,v+.4,.02,span,.61,.06,j%2?oxide:0xd17239)
      }
      continue
    }
    if(clock){
      for(const side of [-1,1]){
        for(const [offset,height] of [[.47,h-1.2],[2,h-3.4],[3.53,h-6.5]]){
          const u=side*(stop-offset)
          block(a,u,4.75,.25,.86,height-4.75,.85,stone)
          block(a,u,5,.74,.23,height-5,.16,bronze)
          block(a,u,height,.26,1.02,.6,1.06,copper)
        }
        const u=side*span*.229
        block(a,u,4.83,.22,.65,h-7.5,.78,stone)
        block(a,u,4.86,.64,.16,h-7.4,.11,copper)
      }
      for(const j of [0,5,14,floors-3]){
        const v=5+rise*j
        block(a,0,v-.46,.33,span+1.14,.48,.99,stone)
        block(a,0,v+.02,.43,span+1.43,.25,1.07,copper)
      }
      block(a,0,h-11.4,.38,10.4,11.5,.68,copper)
      for(const side of [-1,1])for(let j=0;j<3;j++){
        const u=side*(4.89+1.16*j)
        block(a,u,h-11.4,.77,1.03,12.6-j*1.35,.72,stone)
        block(a,u,h-11.4,1.18,.18,12.6-j*1.35,.14,bronze)
      }
      dial(solid,(u,v,t)=>at(u,h-5.52+v,.78+t),4.34)
    }
    const design=tower?0:loft?4:2
    walls.quad(at(stop,5),at(-stop,5),at(-stop,h),at(stop,h),0xc8d5dc,n,floors,wallUV(design,x*521+a),x+a*191)
    for(let j=0;j<=n;j++){
      const u=-stop+span*j/n
      const strong=j%4===0||j===n
      block(a,u,4.78,.034,tower?(strong?.19:.071):(loft?.53:.26),h-4.49,strong?.46:.22,strong?edgeTint:0x485658)
      if(tower&&strong)block(a,u,4.8,.279,.083,h-4.5,.053,0xcab892)
    }
    for(let j=0;j<=floors;j++){
      const v=5+rise*j
      block(a,0,v-.18,.033,span+.29,loft?.53:.23,.29,loft?0xccbea8:0x465052)
      block(a,0,v-.26,.075,span+.27,.081,.31,ink)
      if(tower&&(j===5||j===14||j===floors-1)||loft&&j===10){
        block(a,0,v+.021,.197,span+.4,rise-.25,.15,ink)
        for(let i=0;i<6;i++)block(a,0,v+.14+i*rise/6,.31,span+.7,.091,.18,edge)
        for(let i=0;i<5;i++){
          const u=-stop+span*i/5
          solid.rod(at(u,v+.08,.44),at(u+span/5,v+rise-.21,.44),.154,loft?concrete:0xa68e6f,4)
        }
      }
    }
  }
  if(bare){
    for(let j=0;j<=floors;j++)solid.box(x,y+4.77+rise*j,z,w+.5,.28,d+.5,j%2?0x9c9c94:concrete)
    // A mast with a trussed jib and suspended hook. No external mesh.
    const u=x+4.1,v=z+2.6,c=0xd19333
    const corner=(k:number,y:number):V=>[u+(k%2?.97:-.97),y,v+(k>=2?.97:-.97)]
    for(let k=0;k<4;k++){
      solid.rod(corner(k,far-16),corner(k,far+19),.137,c,4)
      for(let j=-16;j<19;j+=3.3){
        solid.rod(corner(k,far+j),corner(k^1,far+j+3.3),.082,c,4)
        solid.rod(corner(k,far+j),corner(k^2,far+j+3.3),.074,c,4)
      }
    }
    const t=far+12
    solid.box(u,t,v,3.1,.55,3.1,c)
    solid.box(u-1.1,t+.55,v+.7,1.8,2.2,1.9,0xf3d197)
    solid.box(u-1.1,t+1.12,v+.7,1.84,1.17,1.94,ink)
    for(const s of [-1,1]){
      const a=v+s*.91
      solid.rod([u-34,t,a],[u+12,t,a],.136,c,4)
      for(let k=-34;k<12;k+=2){
        solid.rod([u+k,t,a],[u+k+1,t+1.52,v],.096,c,4)
        solid.rod([u+k+1,t+1.52,v],[u+k+2,t,a],.096,c,4)
      }
      solid.rod([u,t+7,a],[u-29,t+.16,a],.041,frame,5)
      solid.rod([u,t+7,a],[u+11,t+.16,a],.041,frame,5)
    }
    solid.box(u+10,t-2,v,4,2.46,2.3,0x585958)
    solid.rod([u-25,t,v],[u-25,far-12,v],.051,ink,4)
    solid.box(u-25,far-13,v,1.2,1.35,.66,c)
  }else{
    solid.box(x,far-.22,z,w+.32,.39,d+.32,edgeTint)
    if(clock){
      for(let i=0;i<4;i++){
        const base=far+i*1.62
        solid.box(x,base,z,w-4-i*4,1.62,d-3-i*3,copper)
        solid.box(x,base+1.42,z,w-3.67-i*4,.28,d-2.67-i*3,bronze)
      }
      solid.box(x,far+6.47,z,4,2.6,4,stone)
      solid.box(x,far+9,z,4.4,.69,4.4,copper)
      solid.rod([x,far+9.6,z],[x,far+17,z],1.91,copper,4,.084)
      solid.rod([x,far+16,z],[x,far+19,z],.115,bronze,6)
      return
    }
    const ht=tower?5.8:3.2
    solid.box(x,far+.12,z,w*.71,ht,d*.73,frame)
    for(const side of [-1,1]){
      for(let j=0;j<8;j++)solid.box(x,far+.31+j*ht*.12,z+side*d*.37,w*.72,.13,.2,edge)
      solid.box(x+side*(w*.36),far,z,.26,ht+.62,d*.74,0xa3a092)
    }
    if(tower){
      solid.rod([x+4,far,z-2],[x+4,far+16,z-2],.182,ink,8,.048)
      solid.box(x+4,far+15.91,z-2,.26,.67,.26,0xfe5333)
      for(const side of [-1,1])solid.rod([x+4,far+11,z-2],[x+4,far+ht,z+side*d*.38],.034,ink,4)
    }
  }
}
