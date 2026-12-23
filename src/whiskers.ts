import * as T from 'three'
import {Form,tau} from './workshop'
import type {Canter} from './canine'
import type {V} from './geometry'

const ebony=0x171310,black=0x090b0d,coffee=0x492b17,cocoa=0x733719
const cream=0xe3dacc,muzzle=0x392021

function ear(s:number,dark:boolean,material:T.Material){
  const f=new Form()
  const pricked=dark&&s===-1
  const shape=(u:number,v:number,out:number):V=>{
    const w=(u-.5)
    const a=v*3.923-.657
    const fold=pricked?Math.pow(v,.719)*.072:.0221*Math.sin(a)-.032*v+.0113
    const span=.0567*Math.pow(1.006-v,.54)*(.81+.24*Math.sin(v*4.13))
    return [s*(.022*Math.sin(1.7*v)+v*.009+span*w-out*.25),
       fold-.26*span*w-.039*Math.pow(Math.abs(w),1.75)*v+out*(pricked?0:Math.cos(a)),
       .009+(pricked?.013*v*v:.031*(1-Math.cos(v*2.34)))+w*.015-w*w*.064+out*(pricked?1:Math.sin(a))]
  }
  const rim=dark?ebony:cocoa
  f.grid(19,24,(u,v)=>shape(u,v,.00256),rim)
  f.grid(19,24,(u,v)=>shape(u,v,-.00256),pricked?0x743e32:0x4a2119)
  for(let edge=0;edge<2;edge++){
    f.grid(24,2,(u,v)=>shape(edge,u,(v-.5)*.00512),dark?0x503628:0x351c14)
    f.line(24,t=>shape(edge,t,0),.0026,rim,6)
  }
  if(pricked)f.grid(18,22,(u,v)=>shape(u*.737+.141,v*.86+.087,.00301),0x723a31)
  const mesh=f.mesh(material)
  mesh.position.set(s*.051,.045,.003)
  return mesh
}
function collar(neck:T.Bone,index:number,mat:T.Material){
  const f=new Form()
  const thread=index?0x43b6bb:0xf06934,dye=index?0x0c5363:0xb72714
  const ring=(t:number,y:number,r=0):V=>{
    const a=t*tau
    const b=(.071+r-y*.19)*Math.cos(a)-.011
    return [(.0565+r-y*.167)*Math.sin(a),.024+y*.843-b*.538,.024+b*.843+y*.538]
  }
  f.grid(60,5,(u,v)=>ring(u,(v-.5)*.023),dye)
  for(const h of [-.012,.012])f.line(60,t=>ring(t,h),.0013,thread,6)
  for(let i=0;i<37;i++){
    const a=(i+.015)/37
    f.rod(ring(a,.007,.00017),ring(a+.016,.007,.00022),.00061,0xe5c18e,4)
  }
  f.box([.058,.022,.015],[.004,.021,.032],0xbca474,[.567,0,.01])
  const tag=new T.Group()
  tag.position.set(...ring(0,-.013,.0041))
  const back=new Form()
  for(let j=0;j<2;j++)back.line(20,t=>[.0056*Math.cos(t*tau)*j,-.0047*(1+j)+.0056*Math.sin(t*tau),.0056*Math.cos(t*tau)*(1-j)],.00115,0xe3bd65,7)
  back.rod([0,-.0276,-.0015],[0,-.0276,.0015],.01449,0xcb952d,26)
  back.line(26,t=>[.0135*Math.cos(t*tau),-.0276+.0135*Math.sin(t*tau),.0017],.00101,0xf1d29a,6)
  back.oval([0,-.03,.00171],[.005,.004,.001],0x8d5e1b)
  for(const j of [-2,-1,1,2]){
    back.oval([j*.0036,-.023+(Math.abs(j)-1)*-.003,.00187],[.00174,.00226,.0009],0x855322)
  }
  tag.add(back.mesh(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:65})))
  neck.add(f.mesh(mat),tag)
  return tag
}

export function expression(head:T.Bone,throat:T.Bone,index:number){
  const matte=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const moist=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:38,specular:0x4c4545})
  const outer=new Form(),nose=new Form()
  const ears:T.Mesh[]=[]
  const pupils:T.Group[]=[]
  const mouth=new T.Object3D()
  mouth.position.set(0,-.0582,.146)
  head.add(mouth)
  const tag=collar(throat,index,matte)
  const snout=.147
  nose.oval([0,-.0013,snout],[.021,.0139,.0136],0x272124,[.129,0,0])
  nose.oval([0,-.007,snout+.00463],[.014,.0123,.0106],ebony)
  outer.line(12,t=>[0,-.012-.017*t,.151-.0074*t],.0017,0x4f3b33)
  outer.oval([0,-.027,.111],[.029,.008,.036],muzzle)
  outer.oval([0,-.029,.066],[.026,.011,.042],0x251312)
  for(const s of [-1,1]){
    const earFlap=ear(s,!!index,matte)
    ears.push(earFlap);head.add(earFlap)
    nose.oval([s*.0112,-.003,.15727],[.00552,.00475,.0036],black,[0,.413*s,.32*s])
    outer.line(13,t=>[s*(.0106+.0092*t),-.003+.0021*Math.sin(t*3.141),.1587-.0088*t],.00129,black)
    outer.line(12,t=>[s*(.002+.024*t),-.027-.001*Math.sin(4*t),.14+.002*Math.sin(5*t)-.025*t],.00214,muzzle)
    outer.line(18,t=>[s*(.021+.011*Math.sin(t*2.83)), -.031-.0014*Math.sin(t*3.14)+.0098*t*t,.13-.069*t],.00289,0x1c1717)
    outer.rod([s*.0238,-.026,.102],[s*.0234,-.0408,.099],.00415,0xceb99f,9,.00092)
    for(let j=0;j<3;j++){
      for(let k=0;k<4;k++){
        const a=.03231-.0015*j-.00093*k,d=.099+.009*k+.003*j
        const b=-.011-.0041*j-.002*Math.sin(k*1.27)
        outer.oval([s*a,b,d],[.00125,.0015,.00128],0x715543,undefined,false)
        if(k===0||(j+k)%3===1){
          outer.line(7,t=>[s*(a+.041*t),b+.008*t*(1.51-j)-.016*t*t,d+(.014*k-.037)*t],.000236,j?0xaf9b85:0x563b30,4)
        }
      }
    }
    const orb=new T.Group()
    orb.position.set(.031*s,.02,.0795)
    orb.rotation.y=.33*s
    pupils.push(orb);head.add(orb)
    const globe=new Form()
    globe.oval([0,0,0],[.01128,.00986,.00962],0x241916)
    globe.oval([s*-.0009,0,.0046],[.00816,.00787,.00545],coffee)
    globe.oval([s*-.0011,.00035,.0078],[.00571,.00584,.00323],black)
    globe.oval([-.00322,.00318,.010076],[.00168,.00107,.000576],0xeee9cd)
    globe.oval([.0027,.0031,.00998],[.00053,.00066,.00031],0xbbbeb9)
    orb.add(globe.mesh(moist))
    const rim=new Form()
    for(const d of [-1,1])rim.line(21,t=>[s*(.01275-.0255*t),d*.008123*Math.sin(t*Math.PI)+.0024*(.5-t),.0043+.00114*Math.sin(t*Math.PI)],d>0?.00216:.001517,0x1c1312,8)
    orb.add(rim.mesh(matte))
    outer.line(18,t=>[s*(.017+t*.029),.032+.0044*Math.sin(t*3.14)-.0054*t,.082-.0185*t],.00275,index?0x774021:0x692b0d,6)
  }
  head.add(nose.mesh(moist),outer.mesh(matte))
  const jaw=new T.Group(),lower=new Form(),inside=new Form()
  jaw.position.set(0,-.025,.067)
  lower.oval([0,-.018,.033],[.024,.014,.046],index?0xc9c3b0:cream)
  lower.oval([0,-.013,.035],[.0248,.011,.0478],0x29181a)
  lower.oval([0,-.022,.066],[.017,.008,.0196],0x564438)
  for(const s of [-1,1]){
    lower.rod([s*.0183,-.012,.051],[s*.0199,.0008,.056],.00328,0xede0c4,9,.00081)
    lower.oval([s*.0207,-.015,.06],[.0031,.00354,.01106],0x3f2b2b)
    lower.line(13,t=>[s*(.014+.009*Math.cos(t*1.51)),-.014-.005*t,.031+.051*t],.00312,0x2a1715,7)
  }
  inside.grid(23,27,(u,v)=>{
    const w=(u-.5)*2
    const out=.038+v*(.066-.011*w*w*w*w)
    return [.0165*w*(1-.13*v),-.0028+.005*Math.sin(v*3.36)-.019*v**4-.0016*w*w,out]
  },0xc0656d)
  inside.line(19,t=>[0,-.002415+.005*Math.sin(t*3.36)-.019*t**4,.038+.066*t],.000574,0x83313b,7)
  const tongue=inside.mesh(moist)
  jaw.add(tongue,lower.mesh(matte))
  head.add(jaw)
  function pose({t,speed,bite,phase,bow,lean}:Canter){
    const moving=Math.min(1,speed*.338)
    const flap=Math.cos(phase*tau-.24)*moving
    const blink=1-.974*Math.pow(Math.max(0,Math.sin(t*1.952+index*2.63)),512)
    for(const [i,pupil]of pupils.entries()){
      pupil.scale.y=blink
      const s=i?1:-1
      ears[i].rotation.set(-moving*.667-.538*flap+.179*Math.sin(t*19.39)*bow,.05*s-.257*flap*s,s*(-.102+.121*Math.sin(t*2.916+i*.378)-.239*moving))
    }
    tag.rotation.set(-.267-.396*flap+lean,.389*Math.sin(t*2.47),.269*Math.sin(t*5.78))
    const pant=Math.sin(t*18.3)
    jaw.rotation.x=bite?.659:.247+.066*pant+.109*level(t)
    tongue.visible=!bite
    tongue.scale.z=1.073+.073*Math.cos(t*5.14)+.051*pant
    tongue.rotation.set(-.076+.036*pant,.064*Math.sin(t*4.82),.145*Math.sin(t*2.22))
  }
  return {pose,mouth}
}
function level(t:number){return .5+.5*Math.sin(t*2.7)}
