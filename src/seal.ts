import * as T from 'three'
import {bytes,inflate,sculptures} from './pack'
import {seeded} from './terrain'
import {Form,tau} from './workshop'
import {swell} from './sailing'
import type {V} from './geometry'

function pelt(g:T.BufferGeometry,face:boolean){
  const random=seeded(84452)
  const color=new T.Color()
  const p=g.getAttribute('position')
  const colors=new Float32Array(3*p.count)
  const back=new T.Color(0x6b706e),belly=new T.Color(0xc6bba4)
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const mottled=Math.cos(67*x+Math.sin(38*y)+Math.cos(81*z))+Math.cos(71*z+59*y-Math.sin(x*37))+.736*Math.sin(x*26+45*z-96*y)
    const nose=face?T.MathUtils.smoothstep(z,.1,.19):0
    const d=face?(y-.066)*5.28:(y-.091)*2.78+.14*Math.sin(z*13.6)
    const ring=.41*Number(mottled>1.271)*(1-.893*nose)
    color.copy(belly).lerp(back,T.MathUtils.smoothstep(d,-.61,.69)*(1-nose*.773))
    color.multiplyScalar(.913+random()*.147-ring+.087*Math.sin(42*x+19*y+14*Math.cos(61*z)))
    if(!face&&z<-.43)color.multiplyScalar(1-T.MathUtils.smoothstep(-z,.48,.731)*.48)
    color.toArray(colors,3*i)
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3))
}

function pontoon(){
  const f=new Form()
  const woods=[0x918374,0x817467,0x958a78,0xa39683,0x776b5b]
  const r=seeded(924),iron=0x584e43
  f.box([0,.122,0],[3.47,.504,2.07],0x394648)
  for(let j=0;j<19;j++){
    const x=(j-9)*.186
    f.box([x,.416+r()*.005,0],[.181,.109,2.2+r()*.054],woods[Math.floor(r()*5)])
    for(const d of [-1,1]){
      for(let k=0;k<2;k++)f.oval([x+.078*k-.039,.479,d*1.017],[.009,.003,.009],iron,undefined,false)
    }
    for(let i=0;i<5;i++){
      const v=(r()-.5)*.149
      f.box([x+v,.477,(r()-.5)*1.113],[r()*.013,.004,r()*.786],woods[Math.floor(r()*5)])
    }
  }
  for(const s of [-1,1]){
    f.box([0,.318,1.073*s],[3.53,.215,.078],0x524c44)
    f.box([1.731*s,.321,0],[.08,.231,2.21],0x5a5143)
    f.box([1.694*s,.38,0],[.119,.065,2.222],0x635346)
    f.rod([s*1.502,.407,-.766],[s*1.502,.733,-.766],.071,iron,12)
    f.rod([s*1.502,.693,-.766],[s*1.502,.717,-.766],.112,0xa19787,13)
    for(let j=0;j<6;j++)f.line(22,u=>[s*1.502+.119*Math.sin(tau*u),.494+(j+u)*.025,-.766+.117*Math.cos(tau*u)],.013,0xd2b786,5)
    f.line(10,t=>[s*(1.501+.817*t),.511-1.56*t*t,-.731-1.166*t],.017,0xa68f68,5)
    for(const v of [-1,1]){
      const x=s*.98
      f.line(6,t=>[x+.04*t,.494-.359*t,1.024*v+.177*t*v],.02,0xb38d66)
      f.line(32,t=>[x+.198*Math.sin(t*tau),.21+.208*Math.cos(t*tau),v*1.178],.067,0x232728,10)
      f.box([1.684*s,.326,1.074*v],[.168,.217,.094],0x8d8980)
    }
  }
  return f
}

export function harborSeal(mat:T.Material,signal:AbortSignal){
  const root=new T.Group()
  const body=new T.Group(),head=new T.Group()
  body.add(head)
  head.position.set(0,.375,.414)
  body.position.set(.011,.467,-.081)
  body.rotation.y=1.027
  root.add(body,pontoon().mesh(mat,'Swimming raft',false))
  const features=new Form()
  const r=seeded(972)
  features.oval([0,.151,.252],[.037,.024,.019],0x332c29)
  for(const s of [-1,1]){
    features.oval([s*.013,.149,.268],[.0047,.012,.004],0x130f0e,[0,0,-.41*s])
    features.oval([s*.074,.176,.162],[.023,.023,.026],0x121217)
    features.oval([s*.074-.007,.187,.185],[.0049,.0047,.0033],0xe4e9eb)
    features.oval([s*.071,.181,.184],[.011,.012,.004],0x221c16)
    features.line(16,t=>[s*.078*t,.092-.011*Math.sin(t*Math.PI),.247-.026*t*t],.0032,0x312721)
    for(let i=0;i<25;i++){
      const x=.024+r()*.052,y=.099+r()*.036,b=.089+.041*r(),z=.228+r()*.021
      const p=(t:number):V=>[s*(x+b*t),y+(.118*Math.sin(i*1.197)-.051)*t*t,z+.169*t-.162*t*t]
      features.oval(p(0),[.0024,.0026,.0021],0x433831,undefined,false)
      features.line(5,p,.00143,i%3?0xf8ebcf:0x584c47,3)
    }
  }
  const shadow=new Form()
  shadow.oval([.031,.008,-.027],[.222,.011,.631],0x473f33)
  body.add(shadow.mesh(mat,'Shade',false))
  body.visible=false
  void bytes('pinniped.bin').then(inflate).then(buffer=>{
    if(signal.aborted)return
    const next=sculptures(buffer)
    for(const [i,parent]of [body,head].entries()){
      const {geometry}=next()
      pelt(geometry,i>0)
      parent.add(new T.Mesh(geometry,mat))
    }
    head.add(features.mesh(mat,'Whiskers',false))
    body.visible=true
  }).catch(e=>console.warn('Seal',e))
  function tick(t:number){
    const x=-179+.247*Math.sin(t*.227),z=-4240+.619*Math.sin(t*.416)
    root.position.set(x,.73*swell(x,z,t),z)
    root.rotation.set(.021*Math.sin(1.41*t),-.113+.047*Math.sin(t*.22),.024*Math.sin(t*1.163),'YXZ')
    head.rotation.set(.104+.14*Math.sin(t*1.18)-.153*Math.sin(t*.523),-.658+.429*Math.cos(t*.59),.064*Math.sin(t*.713))
    head.position.y=.351+.029*Math.cos(t*.963)
    body.scale.y=1+.017*Math.sin(t*2.59)
  }
  return {root,tick}
}
