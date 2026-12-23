import {Form,tau,type Finish} from './workshop'
import type {V} from './geometry'

type Rng=()=>number
const foliage=[0x314427,0x4c622e,0x6d792a,0x647743,0x97a050]
const leaves=(r:Rng)=>foliage[Math.floor(r()*foliage.length)]

// A spray of leaves, curved petals and a fluted paper collar. Sizes are
// shared by the flower stall, the rehearsal space and the dining tables.
export function blossom(f:Form,r:Rng,base:V,head:V,size:number,tone:number,open=.72){
  const [x,y,z]=head,[bx,by,bz]=base
  const twist=Math.atan2(z-bz,x-bx)
  const roll=Math.min(1.25,Math.hypot(z-bz,x-bx)*2.715+r()*.647)
  const c=Math.cos(roll),s=Math.sin(roll),a=Math.cos(twist),b=Math.sin(twist)
  const at=(u:number,h:number,v:number):V=>[x+size*((u*c+h*s)*a-v*b),y+size*(h*c-u*s),z+size*((u*c+h*s)*b+v*a)]
  f.rod(base,head,size*.048,leaves(r),4,size*.036)
  for(let i=0;i<3;i++){
    const side=twist+i*2.33+r()*.6
    const t=.842-i*.179+r()*.048
    const length=size*(1.21+r()*1.393)
    const tip=.034+.09*r()
    f.grid(3,2,(u,v)=>{
      const across=(v-.5)*size*.663*Math.sin(u*Math.PI)
      return [bx+(x-bx)*t+length*u*Math.cos(side)-across*Math.sin(side),
        by+(y-by)*t+tip*u+size*(.731*Math.sin(u*Math.PI)-.396*Math.abs(v-.5)),
        bz+(z-bz)*t+length*u*Math.sin(side)+across*Math.cos(side)]
    },leaves(r))
  }
  const k=7+Math.floor(r()*4)
  const incline=.081+.122*r()
  for(let j=0;j<k*2;j++){
    const t=tau*j/k+(j>=k?.314:0),cos=Math.cos(t),sin=Math.sin(t)
    const d=j<k?1:.714
    const lift=(j<k?.77:1.218)-open*.429+r()*.24
    const spread=.655*d
    f.grid(3,3,(u,v)=>{
      const point=.128+d*u*(.597+.412*open)
      const across=spread*(v-.5)*Math.pow(Math.sin(2.977*u),.461)
      const h=u*lift+incline*Math.sin(u*4.273)+Math.abs(v-.5)*.286*u+Math.sin(v*tau*2)*u*.049
      return at(point*cos-across*sin,h,point*sin+across*cos)
    },tone)
  }
  f.oval(at(0,.324,0),[size*.307,size*.247,size*.306],r()>.391?0x9c541b:0xe4ab39,undefined,false)
}
export function bouquet(f:Form,r:Rng,base:V,size:number,color:number,count=11){
  const [x,y,z]=base
  for(let k=0;k<count;k++){
    const a=k*2.4+r()*.041
    const width=size*(.033+.159*Math.sqrt(k/count))
    const height=size*(.473-.143*k/count+r()*.103)
    blossom(f,r,base,[x+width*Math.cos(a),y+height,z+width*Math.sin(a)],size*(.054+.029*r()),color,r()*.75+.21)
  }
}
export function bucket(f:Form,r:Rng,at:V,tint:number,hue:Finish=[0x715a51,.736],scale=1){
  const [x,y,z]=at
  const v=(n:number):V=>[x,y+n*scale,z]
  f.rod(v(.016),v(.341),.118*scale,hue,19,.174*scale)
  f.rod(v(.328),v(.35),.18*scale,hue,20)
  f.oval(v(.327),[.168*scale,.01*scale,.168*scale],0x27221c)
  for(const t of [.073,.088,.291])f.rod(v(t-.003),v(t+.007),(.126+t*.169)*scale,hue,17)
  bouquet(f,r,v(.221),scale,tint,13)
}


// Paper-thin, ruffled florets packed into cupped rings. At arm’s length the
// distinct amber undersides and the feathered leaves show between the heads.
export function marigoldBunch(f:Form,x:number,y:number,z:number){
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  let seed=573802
  for(let n=0;n<6;n++){
    const a=n*2.401+rand()*.417
    const c=Math.cos(a),s=Math.sin(a),reach=.028+n*.0265
    const h=.537-n*.033+rand()*.047
    const roll=.311+reach*5.003+rand()*.371
    const u=Math.sin(roll),v=Math.cos(roll)
    const bend=rand()*.023
    const stem=(t:number):V=>[x+c*reach*t+s*bend*Math.sin(t*3.14159),y+h*t,z+s*reach*t-c*bend*Math.sin(t*3.14159)]
    const [dx,dy,dz]=stem(1)
    const frame=(r:number,h:number,w:number):V=>[dx+(r*v+h*u)*c-w*s,dy+h*v-r*u,dz+(r*v+h*u)*s+w*c]
    f.line(8,stem,.00295,0x456326,7)
    for(let k=0;k<4;k++){
      const index=.334+k*.131+rand()*.064
      const [ox,oy,oz]=stem(index)
      const dir=a+2.4*k+.537*rand()
      const depth=.068+.067*rand(),height=.02+.053*rand()
      const co=Math.cos(dir),si=Math.sin(dir)
      const at=(t:number,side:number,drop=0):V=>[ox+depth*(co*t+side*si),oy+height*t+.017*Math.sin(t*3.163)+drop,oz+depth*(si*t-side*co)]
      f.line(10,t=>at(t,0),.00127,0x618342)
      for(let j=0;j<9;j++){
        const sign=j%2===0?-1:1
        const a=j*.079+.13
        const edge=j===8
        f.grid(12,4,(q,r)=>{
          const sides=(r-.5)*(1+.13*Math.sin(q*35))*.103*Math.sin(q*Math.PI)**.746
          return at(a+q*(edge?.421:.232)+sides*.508,q*sign*(edge?0:.312-.018*j)+sides,.009*(1-2*Math.abs(r-.5))*Math.sin(3.14159*q)-q**3*.008)
        },leaves(rand))
      }
    }
    f.rod(frame(0,-.034,0),frame(0,.002,0),.0054,0x4f6529,12,.024)
    const scale=.776+.248*rand()
    const pigments=[0xbb4511,0xe46509,0xff9b08,0xffb52b,0xfc7811,0xff9e16,0xf48209]
    for(let layer=0;layer<7;layer++){
      const row=1-layer/7
      const count=Math.floor(5+row*14)
      for(let j=0;j<count;j++){
        const angle=(j+rand()*.335)*tau/count+layer*.761
        const R=Math.cos(angle),W=Math.sin(angle)
        const flare=.034+.018*rand(),curl=rand()*.029
        const tone=layer===0?1:1+Math.floor(rand()*6)
        for(let panel=0;panel<2;panel++){
          f.grid(4,8,(t,p)=>{
            const q=(t+panel)*.5
            const across=(p-.5)*(.013+.018*q)*(.78+row*.219)
            const wave=Math.sin(p*15.708+j*.437)*.00296*q*q
            const r=scale*(row*(.016+q*flare)-q*q*q*curl*.388+wave)
            const a=scale*(.002+.044*(1-row)+(.012+.041*(1-row))*q-q*q*(.009+.021*(1-row))+.012*Math.sin(q*2.75)+wave+Math.abs(p-.5)*.018*q)
            return frame(R*r-W*across,a,W*r+R*across)
          },panel===0?pigments[layer===0?0:1]:pigments[tone])
        }
      }
    }
  }
}
