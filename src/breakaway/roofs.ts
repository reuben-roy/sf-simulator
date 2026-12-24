import {Batch,type V} from '../geometry'
import {contains,seeded} from '../terrain'
import type {Target} from './space'

const gunmetal=0x495360,coal=0x2a353b,concrete=0xa5a7a3

// The launch deck follows a diagonal roof edge. Access paint, expansion
// joints and a perimeter drain give the player scale before the first jump.
function deck(b:Batch,y:number){
  const r=Math.SQRT1_2
  const at=(u:number,v:number,h:number):V=>[2242+(u+v)*r,y+h,-1156+(v-u)*r]
  const box=(u:number,v:number,w:number,d:number,h:number,l:number,c:number)=>b.box(...at(u,v,h),w,l,d,c,r,-r)
  const random=seeded(62)
  for(let j=0;j<6;j++)for(let i=0;i<13;i++)
    box(i*1.92+1.05,j*1.92+1,1.907,1.907,0,.019,[0x747679,0x75787b,0x797b7c,0x777978][Math.floor(random()*4)])
  box(18.34,.129,36.54,.28,0,.136,gunmetal)
  box(18.34,.32,36.48,.115,0,.069,0xbdc1bc)
  box(18.34,.635,36.43,.089,.025,.007,0xdba54c)
  for(let k=0;k<60;k++){
    const u=k*.576+.42
    if(k%10<4)box(u,.47,.377,.094,.026,.006,0xf1c371)
    box(u,.31,.036,.134,.046,.029,0x35393c)
  }
  for(let k=0;k<131;k++){
    const u=.6+random()*15,v=.2+random()*7
    const tone=random()>.5?0x666766:0x8a8983
    box(u,v,.027+random()**4*.36,.007+random()*.021,.021,.003,tone)
  }
  // Arc of anti-slip paint around the emplacement, with a bolted center.
  const cu=8.545,cv=3.254
  for(let i=0;i<64;i++){
    const a=i*.098175
    const q=(rad:number,w:number)=>at(cu+rad*Math.sin(a+w),cv+rad*Math.cos(a+w),.034)
    b.quad(q(1.13,0),q(1.21,0),q(1.21,.092),q(1.13,.092),i%8<4?0xf6b240:0x2d3233)
    b.quad(q(.01,0),q(.872,0),q(.872,.099),q(.01,.099),gunmetal)
    if(i%4===0)b.rod(q(.794,0),at(cu+.794*Math.sin(a),cv+.794*Math.cos(a),.061),.036,coal,6)
  }
  for(const start of [.7,13.6,24.8]){
    const end=start===.7?3.48:start+8.75
    for(let i=start;i<end+.2;i+=1.38){
      b.rod(at(i,.15,.1),at(i,.15,.924),.032,gunmetal,7)
      b.rod(at(i,.15,.12),at(i,.15,.238),.07,coal,8)
    }
    for(const h of [.49,.928])b.rod(at(start,.15,h),at(end,.15,h),.036,0x9b9b8b,7)
  }
  for(let j=0;j<3;j++){
    box(16.9+j*1.97,3.75,1.82,2.86,.02,.21,coal)
    box(16.9+j*1.97,3.75,1.65,2.64,.23,.87,concrete)
    box(16.9+j*1.97,3.75,1.76,2.72,1.1,.084,gunmetal)
    for(let i=0;i<9;i++)box(16.9+j*1.97,2.421,1.51,.032,.32+i*.084,.031,gunmetal)
  }
  for(let j=0;j<3;j++){
    b.rod(at(2.66+j*.166,.99,.06),at(2.66+j*.166,9.63,.06),.049,0xb3b1ac)
    b.rod(at(2.66+j*.166,.99,.06),at(2.66+j*.166,1,.61),.05,gunmetal)
    b.rod(at(2.66+j*.166,1,.61),at(2.75+j*.166,.81,.57),.077,coal)
  }
}

export function roofline(b:Batch,t:Target,d:number){
  const {x,z,top:y,points}=t
  if(x===2264&&z===-1160){deck(b,y);return}
  const random=seeded((x*26591+z*8443)|0)
  if(d>144||points.length>30||t.top-t.bottom<11)return
  if(random()>.34)for(let i=0;i<points.length;i++){
    const a=points[i],c=points[(i+1)%points.length],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)
    if(l<1.22)continue
    b.box((a[0]+c[0])*.5,y,(a[1]+c[1])*.5,l,.217,.217,0x999693,dx/l,dz/l)
    b.box((a[0]+c[0])*.5,y+.211,(a[1]+c[1])*.5,l,.058,.254,0x686865,dx/l,dz/l)
  }
  if(random()<.25&&contains(points,x+3.36,z-2)){
    for(const u of [x+2.6,x+3.22]){
      b.rod([u,y,z-2],[u,y+1.05,z-2],.192,concrete,8)
      b.rod([u,y+1.05,z-2],[u,y+1.15,z-2],.238,gunmetal,10)
    }
    b.rod([x+2.67,y,z-2.88],[x+2.67,y+3.45,z-2.88],.039,gunmetal)
    for(let j=0;j<4;j++)b.rod([x+2.38,y+2.6+j*.238,z-2.97],[x+2.95,y+2.6+j*.238,z-2.79],.018,concrete)
  }
}
