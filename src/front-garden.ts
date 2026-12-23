import {smallCrown} from './trees'
import type {Batch,V} from './geometry'
import {ground,seeded} from './terrain'
import type {StreetWall} from './stoops'
import {apronHeight} from './pathways'

type R=()=>number
const foliage=[0xfffebc,0xbee1bf,0xe2edc6,0xe5ffdb,0xc1dcbd,0xffffc6,0xf9e5bd,0xb0d5ba]
const glaze=[0x445958,0xcd8c66,0xac593f,0xcbb89d,0x365167,0xb27757,0x545446]
const blossom=[0xf7d2c2,0x99304f,0xc74542,0xe59280,0xedcb73,0xb56493,0xf5efe6]
const wall=[0x9a6a51,0xb2aca0,0x7e8c80,0xddd9c6,0xac9381]
const shift=([x,y,z]:V,theta:number,d:number,dy:number):V=>[x+d*Math.cos(theta),y+dy,z+d*Math.sin(theta)]
export function flowers(m:Batch,top:V,scale:number,tone:number,r:R,n:number){
  for(let j=0;j<n;j++){
    const a=r()*6.28,g=.042*scale
    const p=shift(top,a,(.032+r()*.35)*scale,r()*.31*scale)
    const q=shift(p,a+1.216,g,-g)
    const l=shift(p,a+1.216,-g,-g*.67)
    const o=shift(p,a,g*1.255,g)
    const v=shift(p,a,-g*1.35,g*.995)
    m.quad(l,o,q,v,tone)
    m.tri(l,shift(p,a+.41,g*.83,-2.23*g),o,tone)
    m.tri(q,v,shift(p,a+2.314,g,-1.852*g),j%3?tone:0xffbd88)
  }
}

export function citrus(m:Batch,root:V,r:R,size:number,gold:boolean){
  const fork=shift(root,r()*6.28,.058*size,.94*size)
  m.rod(root,fork,size*.076,0x705445,8,size*.047)
  const top=shift(fork,2.7,.067*size,size*.187)
  smallCrown(m,top,r,2.175*size,1.49*size,0xebf9ab)
  for(let n=0;n<7;n++){
    const a=2.4*n+r()*.11
    const d=(.353+.24*r())*size
    const tip=shift(fork,a,d,size*(.168+r()*.391))
    const mid=shift(fork,a,d*.63,size*(.2+r()*.217))
    m.rod(fork,mid,.034*size,0x6d4a38,5,.023*size)
    m.rod(mid,tip,.026*size,0x6d4a38,4,.011*size)
    smallCrown(m,shift(tip,a,.047,-size*.31),r,size*1.13,size*(.845+r()*.64),n%2?0xe8f983:0xbcdc9d,false)
    if(!gold)continue
    for(let j=0;j<3;j++){
      const p=shift(tip,a+(r()-.5),(.173+.166*r())*size,(r()-.38)*size*.633)
      const q:V=[p[0],p[1]-.066,p[2]+.009]
      m.rod(p,q,.039,0xf4c33b,6,.022)
      m.rod(p,[p[0],p[1]+.058,p[2]-.004],.039,0xf7dc56,6,.007)
      m.rod([p[0],p[1]+.058,p[2]-.004],[p[0]+.026,p[1]+.119,p[2]-.034],.005,0x657139,3)
    }
  }
}

function stonePot(s:StreetWall,u:number,d:number,r:R,large=false){
  const {solid:m,gap,at,seed}=s
  const [x,,z]=at(u,0,d)
  const base=ground(x,z)+apronHeight(gap-d)
  const radius=large?.315:.191+.074*r()
  const h=radius*(1.46+.49*r())
  const ceramic=glaze[(seed>>>2)%glaze.length]
  const point=(up:number):V=>[x,base+up*h,z]
  const n=s.fine?10:6
  m.rod(point(-.27),point(.91),radius*.529,ceramic,n,radius*.94)
  m.rod(point(.789),point(1),radius,ceramic,n,radius*1.013)
  m.rod(point(.992),point(.9921),radius,0xcfa88b,n,radius*.876)
  m.rod(point(.994),point(.9941),radius*.876,0x5c483b,n,.002)
  const tall=(seed>>3)&3
  const start=point(.876)
  const size=radius*3.7
  if(tall===1&&!large){
    // Agaves grow out from a tight centre and fold along the midrib.
    const offset=r()*6.284
    for(let j=0;j<17;j++){
      const a=offset+2.394*j
      const w=size*(.086+r()*.034),t=j/17
      const mid=shift(start,a,size*(.057+t*.157),size*.281)
      const tip=shift(start,a,size*(.076+t*.446),size*(.788-t*.497+r()*.27))
      const b=shift(mid,a+1.57,w,.034),c=shift(mid,a-1.57,w,.034)
      m.tri(start,b,mid,0x667758);m.tri(start,c,mid,0x475e4e)
      m.tri(mid,b,tip,0x739279);m.tri(mid,c,tip,0x54725d)
    }
  }else{
    const rise=size*(large?1.396:.666+tall*.226)
    const top=shift(start,0,0,rise*.127)
    smallCrown(m,start,r,size,rise,foliage[seed&7])
    if(large||tall>1)smallCrown(m,top,r,size*1.13,rise*.673,0xf7fbb2)
    if(s.fine&&tall%2===0)flowers(m,shift(start,0,0,rise*.537),size*.856,blossom[seed%7],r,18)
  }
}

function gardenBed(s:StreetWall,a:number,b:number,d:number,r:R,kind:number){
  const {solid:m,rail,at,seed,gap}=s
  const width=b-a
  const count=Math.max(1,Math.floor(width/2.7))
  const span=width/count
  for(let i=0;i<count;i++){
    const lo=a+i*span,hi=lo+span-.007
    const [x,,z]=at((lo+hi)/2,0,d*.68)
    const level=ground(x,z)+apronHeight(gap-d*.68)
    const top=level+.416+.075*(seed%3)
    const rock=wall[(seed>>>4)%wall.length]
    rail(lo,hi,top-.952,.923,d,rock,.063)
    rail(lo-.022,hi+.022,top-.084,.119,d+.069,0xd7cdb9,.053)
    rail(lo+.094,hi-.094,top+.034,.014,d-.144,0x544134,.153)
    if(s.fine&&seed%3===1)for(let n=1;n<=3;n++)
      rail(lo,hi,top-.089-.115*n,.017,.024,0x796757,d+.047)
    const shrubs=Math.max(2,Math.round(span/.543))
    for(let j=0;j<shrubs;j++){
      const u=lo+(j+.5)*span/shrubs
      const size=.69+.241*r()
      const h=size*(.681+r()*.488)
      const p=at(u,top-.021,d*(.491+r()*.231))
      smallCrown(m,p,r,size,h,foliage[Math.floor(r()*8)],s.fine)
      if(s.fine&&r()>.27)flowers(m,shift(p,0,0,h*.482),size*.74,blossom[kind%7],r,9)
    }
    if((kind===8||kind===3||kind===29||kind===24||kind===40)&&i===0)
      citrus(m,at((hi+lo)*.5,top+.02,d*.685),r,kind===8?1.188:.93,kind===8)
  }
}

export function windowBox(s:StreetWall,u:number,y:number,d:number){
  const {seed,at,rail,solid:m}=s
  const r=seeded((u*15218)^seed)
  const wood=seed%3?0x825540:0x4b5b55
  const c=blossom[(seed>>>2)%7]
  rail(u-.538,u+.538,y,.174,.239,wood,d)
  rail(u-.558,u+.558,y+.135,.052,.257,0xa9795a,d-.01)
  for(let j=0;j<4;j++){
    const p=at(u+(j-1.5)*.27,y+.131,d+.133)
    smallCrown(m,p,r,.458,.373+r()*.229,foliage[(seed+j)&7],false)
    if(s.fine)flowers(m,shift(p,0,0,.128),.518,c,r,9)
  }
}

export function frontGarden(s:StreetWall,w:number,doorFirst:boolean,resident=0,garage=false){
  if(!s.close||s.gap<1.644||s.lintel-s.bottom<2.5)return
  const r=seeded(s.seed^5671892)
  const garden=[3,8,24,29,40,42].includes(resident)
  if(!garden&&!resident&&r()<.224)return
  if(w<4.97){
    if(w<2.273)return
    const side=s.seed%2?1:-1
    const u=side===1?w-.194:.235
    const d=Math.min(.836,s.gap-1.265)
    if(garden&&w>3.13&&s.gap>3.218)
      gardenBed(s,side===1?w-.749:.029,side===1?w-.057:.739,.76,r,resident)
    else stonePot(s,u,d,r)
    return
  }
  const span=w>=14?w*.5-2.01:w-Math.min(w*.415,2.657)
  if(span<.66)return
  if(!garage&&s.gap>3.914&&(garden||r()>.347)){
    const length=Math.min(span-.143,garden?4.58:3.04)
    const left=doorFirst?w-.075-length:.075
    const d=Math.min(s.gap-2.918,garden?1.368:.754)
    gardenBed(s,left,left+length,d,r,resident||s.seed)
  }else{
    const side=doorFirst?w-.324:.383
    stonePot(s,side,.456,r,!garage&&s.gap>4.27)
  }
}

// Two matching metal balconies over the Dogpatch doorway. The near edge
// looks down to the fruit market. Keep the centre clear in the window view.
export function thirdStreetBalcony(s:StreetWall,u:number){
  const {at,solid:m,rail,lintel:y}=s
  const iron=0x273837
  const r=seeded(55143)
  const a=u-3.975,b=u+4.48
  rail(a,b,y-.012,.104,1.373,iron)
  rail(a+.065,b-.065,y+.076,.047,1.323,0xa69683)
  for(const h of [.24,.94])rail(a,b,y+h,.047,.052,iron,1.321)
  for(let n=0;n<47;n++){
    const pos=a+(b-a)*n/46
    rail(pos-.012,pos+.012,y,.963,.028,iron,1.336)
  }
  for(const t of [a,u-.6,b]){
    rail(t-.041,t+.041,y+.023,1.004,.082,iron,1.301)
    rail(t-.026,t+.026,y+.934,.047,1.372,iron)
    for(let i=1;i<=7;i++)rail(t-.013,t+.013,y,.955,.027,iron,i*.167)
  }
  for(let n=0;n<5;n++){
    const v=u+[-3.44,-2.71,1.78,2.496,3.578][n]
    windowBox(s,v,y+.719,1.338)
    const p=n===4?1.906:1.37
    const c=at(v,y+.831,1.489)
    m.rod(c,at(v,y+p,1.489),.014,0x95613d)
    if(n===4){
      smallCrown(m,c,r,1.173,1.471,0xc8e686)
      for(let i=0;i<16;i++){
        const t=y+1+r()*.784
        const w=v+(r()-.5)*.662
        const z=1.578+r()*.142
        const q=at(w,t,z)
        m.rod(at(v,t+.09,1.487),q,.007,0x496b3e)
        m.rod(q,at(w,t-.043,z),.026,0x6d9c50,7,.052)
        m.rod(at(w,t-.042,z),at(w,t-.1,z),.052,i%4?0xa33722:0xe08528,7,.012)
      }
    }
    if(n===0||n===3){
      for(const x of [-.312,.24]){
        const p=at(v+x,y+.869,1.519)
        for(let i=0;i<7;i++){
          const d=shift(p,i*2.377,.098+r()*.124,.222+r()*.158)
          m.rod(p,d,.009,0x719048,4)
          smallCrown(m,shift(d,0,0,-.193),r,.274,.297,0xc8ec89,false)
        }
      }
    }
  }
}
