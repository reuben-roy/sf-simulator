import type {Batch,V} from '../geometry'
import {seeded} from '../seeded'
import {type Bounds,extent,clamp} from './model'
import type {FixtureLight} from './exposure'

const iron=0x373a39,alloy=0x949694,paper=0xe1ddc9,wood=0x805637

// The recessed light, broken acoustic panels and their runners are part of
// the underside of a surviving slab. No new layer crosses a vertical breach.
export function officeCeiling(m:Batch,b:Bounds,lamps:FixtureLight[],seed:number,first:number){
  const [w,,d]=extent(b)
  const [x,,z]=b.lo,cap=b.hi[1]
  const y=cap-.16
  const r=seeded(seed+153)
  const rows=clamp(Math.floor(w/.67),3,10),cols=clamp(Math.floor(d/1.22),2,7)
  const sx=w/rows,sz=d/cols
  const row=Math.floor(rows*.43),col=Math.floor(cols*.51)
  for(let j=0;j<rows;j++){
    const a=x+j*sx
    m.box(a+.014,y-.047,z+d/2,.025,.092,d,alloy)
    for(let k=0;k<cols;k++){
      const start=z+k*sz
      if(row===j&&col===k)continue
      const tone=r()<.62?0xd1caba:0xaaa79a
      const p:V=[a+.011,y,start],q:V=[a+sx-.013,y,start]
      const u:V=[q[0],y,start+sz-.026],v:V=[p[0],y,u[2]]
      const pick=r()
      if(pick>.34)m.quad(p,q,u,v,tone)
      else if(pick>.16){
        const corner:V=[a+sx*.63,y-.069,start+sz*(.17+.68*r())]
        m.tri(p,q,corner,tone);m.tri(p,corner,v,tone)
        m.tri(q,corner,[a+sx*.78,y,start+sz*.52],0x85796c)
      }
    }
  }
  for(let k=0;k<cols;k++)m.box(x+w/2,y-.033,z+k*sz,w,.042,.027,0x626057)
  const middle=x+(row+.5)*sx,c=z+(col+.5)*sz
  m.box(middle,y-.056,c,sx-.025,.085,sz-.019,iron)
  m.box(middle,y-.061,c,sx*.84,.016,sz*.91,0x909c9e)
  const bulb=m.count
  const lamp:V=[middle,y-.068,c]
  for(const i of [-1,1])m.box(middle+i*sx*.177,y-.068,c,sx*.248,.022,sz*.79,paper)
  lamps.push({at:lamp,first,bulb,end:m.count,cool:true})
}

type Face=(u:number,y:number,inset?:number)=>V
export function officeFittings(m:Batch,at:Face,span:number,base:number,cap:number,
  seed:number,floor:boolean,axis:number){
  const r=seeded(seed)
  const [x,,z]=at(0,base),[xx,,zz]=at(1,base)
  const step=(u:number,y:number,w:number,h:number,depth:number,tint:number,start=.106)=>{
    const p=at(u,base+y,start+depth/2)
    m.box(p[0],p[1],p[2],w,h,depth,tint,xx-x,zz-z)
  }
  const panel=(a:number,b:number,y:number,h:number,d:number,color:number)=>{
    m.quad(at(a,base+y,d),at(b,base+y,d),at(b,base+y+h,d),at(a,base+y+h,d),color)
  }
  const high=cap-base,spanHalf=span*.5-.23
  if(axis){
    // Cable run, shallow switchgear and the remains of a wall-mounted map.
    const top=Math.min(high-.43,2.33)
    const u=(r()-.5)*(span-1.6),l=u-.537
    step(u,top-.745,1.075,.789,.049,iron)
    panel(l+.031,l+1.043,top-.719,.718,.16,0xcac3ac)
    for(let i=0;i<8;i++){
      const a=l+.057+r()*.809
      panel(a,a+.095+r()*.063,top-.676+r()*.446,.057+r()*.139,.164,0x7c8981)
    }
    for(const j of [-1,1]){
      const a=l+(j<0?.171:.668)
      panel(a,a+.203,top-.323,.016,.168,0x923a25)
      panel(a,a+.014,top-.537,.226,.168,0x923a25)
    }
    step(0,top+.112,span-.17,.058,.037,0x6d6a61)
    if(!floor)return
    const n=Math.min(4,Math.floor((span-.68)/.516))
    const center=(spanHalf-n*.258)*(r()<.5?-.8:.8)
    for(let i=0;i<n;i++){
      const a=center+(i-(n-1)/2)*.516,h=Math.min(top-.845,i===0?.65:1.17)
      step(a,.024,.505,h,.127,0x565f5d)
      for(let j=.071;j+.216<h;j+=.265){
        const depth=.012+.054*r()**3
        step(a,j,.463,.231,depth,0x89928d,.233)
        panel(a-.084,a+.084,j+.128,.048,.236+depth,paper)
        step(a,j+.045,.143,.026,.02,iron,.234+depth)
      }
    }
    return
  }
  const w=Math.min(2.5,span-.73)
  const u=(spanHalf-w/2)*(r()<.5?-.75:.75)
  if(floor){
    step(u,.04,w,.696,.076,0x554330)
    step(u,.743,w+.054,.064,.166,wood)
    step(u,1.029,w,.068,.055,0x433e36)
    const x=u+w*.163
    step(x,.813,.193,.148,.032,iron,.192)
    step(x,.946,.623,.362,.055,0x161e21,.172)
    panel(x-.289,x+.289,.973,.306,.231,0x344549)
    for(let j=0;j<4;j++)step(u-w*.29,.811+j*.028,w*.139,.027,.119,j%2?paper:0xa18d60,.126)
  }
  const y=Math.min(high-.67,1.74)
  step(u,y,w,.047,.141,wood)
  let a=u-w/2+.04
  for(let j=0;j<20&&a<u+w/2-.109;j++){
    const tw=.058+.033*r()
    if(r()<.18){a+=.163;continue}
    const tone=[0x8d3d32,0x3b4546,0x364955,0x8d865e][Math.floor(4*r())]
    step(a+tw/2,y+.047,tw,.264+.08*r(),.121,tone,.118)
    panel(a+.009,a+tw-.009,y+.175,.114,.243,paper)
    a+=tw+.007
  }
}
