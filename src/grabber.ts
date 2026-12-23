import * as T from 'three'
import {Form,tau} from './workshop'
import {colored,enamel,softBox,object} from './tabletop'
import {type Rig,poseAt,fit} from './claw'
import type {V} from './geometry'

const graphite=0x273333,steel=0xb5c2c6,copper=0xb47936,gold=0xdbb75b
const red=0xa72e24
function prong(material:T.Material){
  const limb=new Form()
  const shoulder:V=[.03,0,0],elbow:V=[.096,-.052,0],wrist:V=[.119,-.133,0]
  const hook:V=[.093,-.192,0],tip:V=[.074,-.207,0]
  for(const dir of [-1,1]){
    const a:V=[.019,.005,dir*.012],b:V=[.039,-.013,dir*.012]
    const c:V=[.092,-.058,dir*.009],d:V=[.101,-.049,dir*.009]
    limb.face(a,b,c,d,steel)
    limb.face(c,d,[.126,-.135,dir*.007],[.111,-.135,dir*.007],gold)
    limb.rod([.011,-.056,.008*dir],[.091,-.057,.008*dir],.0043,copper,9)
  }
  for(const [a,b] of [[shoulder,elbow],[elbow,wrist],[wrist,hook],[hook,tip]]){
    limb.rod(a,b,.009,steel,10,.0064)
  }
  for(const [x,y] of [shoulder,elbow,wrist]){
    limb.rod([x,y,-.016],[x,y,.016],.0096,copper,12)
    for(const dir of [-1,1])limb.oval([x,y,dir*.016],[.006,.006,.003],graphite)
  }
  limb.oval(tip,[.012,.009,.011],graphite,[0,0,.709])
  const part=limb.mesh(material,'hinged finger')
  const group=new T.Group()
  part.position.x=-.03
  group.position.set(.03,0,0)
  group.add(part)
  return group
}
export function grabber(scene:T.Scene){
  const cart=new T.Group(),bridge=new T.Group(),head=new T.Group()
  scene.add(cart,bridge,head)
  const chrome=colored(.206,.879)
  const brass=enamel(copper,.336,.718),cherry=enamel(red,.239,.277)
  const line=new Form(),motor=new Form(),body=new Form(),fixed=new Form()
  const cord=new Form()
  for(const s of [-1,1]){
    fixed.rod([s*.481,.791,-.389],[s*.481,.791,.389],.012,steel,16)
    for(let n=0;n<36;n++){
      const z=n*.021-.37
      fixed.box([s*.507,.787,z],[.016,.013,.011],copper)
    }
    line.rod([-.485,.79,s*.045],[.485,.79,s*.045],.01,steel,13)
    line.box([.479*s,.788,0],[.084,.058,.153],graphite)
    line.box([.479*s,.795,0],[.092,.011,.163],gold)
    for(let j=0;j<3;j++)line.box([.479*s,.763,(j-1)*.04],[.088,.007,.026],steel)
    motor.rod([s*.047,.758,-.061],[s*.047,.758,.056],.022,graphite,12)
    motor.rod([s*.047,.758,.044],[s*.047,.758,.066],.0123,steel,14)
    body.rod([s*.028,.014,0],[s*.028,.056,0],.006,copper,10)
  }
  motor.box([0,.782,0],[.152,.053,.124],steel)
  motor.box([0,.788,.064],[.122,.024,.007],graphite)
  softBox(cart,[0,.749,0],[.104,.046,.107],cherry,.011)
  for(let j=0;j<7;j++)motor.box([(j-3)*.015,.79,.068],[.006,.018,.006],j===0?red:gold)
  scene.add(fixed.mesh(chrome))
  cart.add(motor.mesh(chrome))
  bridge.add(line.mesh(chrome))
  for(const [a,b,w,d,c] of [[-.043,-.037,.034,.038,steel],[-.032,.015,.018,.018,graphite],[0,.023,.041,.047,steel],[.021,.026,.049,.049,copper],[.026,.047,.037,.033,graphite],[.046,.052,.037,.037,steel],[.049,.069,.037,.015,copper],[.066,.075,.014,.011,steel]]){
    body.rod([0,a,0],[0,b,0],w,c,28,d)
    body.rod([0,b,0],[0,b+.0001,0],d,c,28,.001)
    body.rod([0,a,0],[0,a-.0001,0],w,c,28,.001)
  }
  head.add(body.mesh(chrome,'brass coupling'))
  const fingers=Array.from({length:3},(_,n)=>{
    const pivot=new T.Group()
    pivot.rotation.y=tau*n/3+Math.PI*.083
    head.add(pivot)
    const p=prong(chrome)
    pivot.add(p)
    return p
  })
  const lead=object(scene,new T.CylinderGeometry(.0026,.0026,1,10),brass,[0,0,0])
  // The coiled lead stretches on the way down without scaling the steel.
  cord.line(231,t=>[Math.cos(tau*17*t)*.012,t,Math.sin(tau*17*t)*.012],.0027,graphite,6)
  const wire=cord.mesh(chrome,'coiled lead')
  scene.add(wire)
  const a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0)
  function pose(k:Rig,p:ReturnType<typeof poseAt>){
    bridge.position.z=p.z
    cart.position.set(p.x,0,p.z)
    const top=p.height-.043
    head.position.set(p.gripX,top,p.z-.003)
    head.rotation.z=p.swing
    head.rotation.y=.185+.082*Math.sin(2*k.time)+p.down*.31
    for(const [j,finger] of fingers.entries()){
      const quick=j===1?fit(p.held*1.52):p.held
      finger.rotation.z=.146-(k.last?.index===-1?.498:.371)*quick
    }
    a.set(p.gripX,top+.058,p.z-.003);b.set(p.x,.736,p.z)
    const d=Math.max(.001,a.distanceTo(b))
    lead.position.lerpVectors(a,b,.5)
    lead.scale.y=d
    lead.quaternion.setFromUnitVectors(up,b.sub(a).normalize())
    wire.position.copy(a);wire.scale.y=d;wire.quaternion.copy(lead.quaternion)
  }
  return {head,pose}
}
