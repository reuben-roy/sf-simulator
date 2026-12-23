import * as T from 'three'
import {improveGrip} from './fingers'
import {sleeve as wardrobe} from './wardrobe'
import type { V } from './geometry'
import { Form, type Finish, type Finishes, trim, steel, tau } from './workshop'

const hide:Finish=[0x322c27,-.14]
const pad:Finish=[0x18191b,-.16]
const binding:Finish=[0x51483d,-.091]
const stitch:Finish=[0xb29972,.15]

// The first-person gloves and the third-person arm rig use the same grip points.
// The local u axis runs across the knuckles, v over the bar, z into the road.
export function gripPoint(side:number,bike:boolean,steer:number):V {
  if(bike)return [side*.307*Math.cos(steer)-.009*Math.sin(steer),1.115,.34-side*.307*Math.sin(steer)-.009*Math.cos(steer)]
  const a=side*1.31+steer*1.68
  return [.379+.176*Math.sin(a),.869+.1686*Math.cos(a),.316+.0505*Math.cos(a)]
}
export function glove(s:number,bike:boolean){
  const m=new Form()
  const point=(u:number,v:number,z:number):V=>bike?[s*(-u-z*.13),v,z+u*.13]:[s*v,u,z]
  const palm=(u:number,v:number):V=>{
    const a=tau*u
    const width=.035+.012*Math.sin(v*2.74)
    const height=.024+.005*Math.sin(v*2.84)
    return point(Math.cos(a)*width-(bike?0:(1-v)*.019),Math.sin(a)*height+.004*v,-.091+.082*v+.007*Math.cos(a)*v)
  }
  m.grid(22,8,palm,hide)
  for(let i=0;i<4;i++){
    const u=.031-.0204*i
    const fit=[.95,1,.986,.89][i]
    const finger=(v:number,z:number,k=0)=>point(u+k,v*fit,z*fit)
    const path=[finger(.001,-.049),finger(.022,-.032),finger(.03,-.017),finger(.031,.002),finger(.026,.019),finger(.011,.03),finger(-.007,.031),finger(-.018,.022)]
    m.path(path,.0121,i===0?hide:pad,12,.0088)
    m.oval(path[7],[.0083,.0084,.0096],pad)
    m.oval(path[2],[.0115,.0118,.013],hide)
    m.path([finger(.031,-.027,.003),finger(.04,-.016,.003),finger(.041,.001,.003),finger(.036,.018,.003)],.00074,binding,4)
    m.rod(finger(.021,-.029,-.009),finger(.022,-.029,.008),.0012,binding,5)
    for(let h=0;h<3;h++)m.oval(finger(.0392,-.019+h*.006),[.0015,.0016,.0017],trim,undefined,false)
  }
  const thumb=[point(.009,-.002,-.056),point(.029,-.026,-.031),point(.043,-.032,-.02),point(.051,-.025,-.002),point(.052,-.016,.013)]
  m.path(thumb,.021,hide,13,.0126)
  m.oval(thumb[4],[.0127,.0134,.0134],hide)
  m.line(11,t=>palm(.11+.335*t,.38+.027*Math.sin(t*6.28)),.0014,binding)
  for(const f of [.043,.087])m.line(19,t=>palm(t,f),.0011,binding,5)
  return m
}

function sleeve(colour:number,watch:boolean){
  const m=new Form()
  const dye=new T.Color(colour)
  const thread:Finish=[colour,-.082]
  const cuff:Finish=[dye.clone().multiplyScalar(.562).getHex(),-.046]
  const rib:Finish=[dye.clone().multiplyScalar(.839).getHex(),-.043]
  const piping:Finish=[dye.clone().lerp(new T.Color(0xf7e4c6),.218).getHex(),-.064]
  // Work in metres so the wrist opening stays the same size while steering.
  const start=watch?.043:.027
  const body=(u:number,v:number,out=0):V=>{
    const a=u*tau,t=v*(.584-start)
    const fold=Math.sin(a*2+v*8.6)
    const creases=Math.sin(60*v+fold*1.937+Math.sin(a*3.))*.0049+Math.sin(a*3+v*4.03)*.0047
    const size=.046+.038*v+.013*(1-Math.exp(-t*22))+out+Math.min(1,t*59)*creases
    return [Math.cos(a)*size,Math.sin(a)*size*.91,start+t]
  }
  const at=(a:number,z:number,size:number):V=>[size*Math.cos(a),size*.892*Math.sin(a),z]
  const tube=(a:number,b:number,first:number,last:number,tone:Finish)=>{
    m.grid(40,1,(u,v)=>at(u*tau,a+v*(b-a),first+(last-first)*v),tone)
  }
  tube(-.014,-.012,.018,.04,cuff)
  tube(-.012,-.009,.04,.0418,rib)
  tube(-.009,start,.0418,.047,cuff)
  for(let i=0;i<74;i++){
    const a=i*tau/74
    m.rod(at(a,-.009,.0417),at(a,start,.0471),.00087,rib,5)
  }
  for(let i=0;i<2;i++)tube(-.003+.004*i,-.001+.004*i,.044,.044,piping)
  tube(start-.003,start,.045,.049,cuff)
  tube(start,start+.006,.049,.05,rib)
  tube(start+.006,start+.009,.05,.046,thread)
  m.grid(41,63,body,thread)
  m.line(53,t=>body(.113,t,.0004),.00175,rib,6)
  m.line(53,t=>body(.129,t,.0007),.00072,piping,5)
  if(watch){
    // A brushed steel watch on a stitched strap. The hands rotate in
    // game time and stay readable from the driver's side.
    tube(.008,.032,.0465,.048,[0x312221,-.083])
    for(const z of [.009,.029])tube(z,z+.0011,.0469+.0016*(z-.008)/.024,.047+.0016*(z-.008)/.024,stitch)
    m.box([0,.042,.02],[.025,.008,.052],steel)
    const ring=(a:number,b:number,r:number,R:number,tone:Finish)=>{
      m.grid(48,1,(u,v)=>[(r+(R-r)*v)*Math.sin(u*tau),a+v*(b-a),.02+(r+(R-r)*v)*Math.cos(u*tau)],tone)
    }
    ring(.041,.0475,.022,.022,[0x7f7268,.617])
    ring(.0475,.049,.022,.0196,steel)
    ring(.049,.049,.0196,.0178,0x746250)
    ring(.049,.0491,.0178,.0002,[0x19262d,.22])
    m.rod([.02,.044,.019],[.025,.044,.019],.0027,steel,12)
    for(let i=0;i<12;i++){
      const a=i*tau/12
      m.box([.01541*Math.sin(a),.04931,.02-.01541*Math.cos(a)],[i%3?.0008:.0015,.00047,i%3?.00284:.0044],0xf4e4bb,[0,-a,0])
    }
    m.rod([0,.0491,.02],[0,.0518,.02],.00145,[0xe4bb6c,.54],10)
  }
  return m
}
function watchHands(material:T.Material,parent:T.Mesh){
  const add=(len:number,y:number,w:number,tint:number)=>{
    const f=new Form()
    f.box([0,0,.002-len*.5],[w,.00055,len],tint)
    const needle=f.mesh(material,'hand',false)
    needle.position.set(0,y,.02)
    parent.add(needle)
    return needle
  }
  const hour=add(.011,.0501,.0018,0xffda89)
  const minute=add(.016,.051,.00113,0xfff5e1)
  return (time:number)=>{
    hour.rotation.y=-time*tau/720
    minute.rotation.y=-time*tau/60
  }
}
export function hands(finish:Finishes,bike:boolean,id:number) {
  const root=new T.Group()
  const upper=new T.Vector3()
  const right=new T.Vector3(),up=new T.Vector3(),axis=new T.Vector3(0,1,0),frame=new T.Matrix4()
  const arms=[-1,1].map(s=>{
    const hand=glove(s,bike).mesh(finish.paint,'grip',false)
    improveGrip(hand,finish,id,s,bike)
    const cuff=sleeve(wardrobe(id).cloth,s===1).mesh(finish.paint,'coat',false)
    hand.receiveShadow=cuff.receiveShadow=false
    const elbow=new T.Vector3((bike?0:.379)+s*(bike?.385:.293),bike?.907:.616,-.117)
    const wrist=bike?new T.Vector3(s*.029,-.004,-.092):new T.Vector3(.005*s,-.017,-.095)
    root.add(hand,cuff)
    return {hand,cuff,s,wrist,elbow,watch:s===1?watchHands(finish.paint,cuff):undefined}
  })
  function pose(steer:number,time:number){
    for(const {hand,cuff,s,wrist,elbow,watch} of arms){
      hand.position.set(...gripPoint(s,bike,steer))
      if(bike)hand.rotation.set(.02,steer,0,'YXZ')
      else hand.rotation.set(.291,0,-steer*1.68+s*.26)
      cuff.position.copy(wrist).applyQuaternion(hand.quaternion).add(hand.position)
      upper.copy(elbow).sub(cuff.position).normalize()
      right.crossVectors(axis,upper).normalize()
      up.crossVectors(upper,right)
      cuff.quaternion.setFromRotationMatrix(frame.makeBasis(right,up,upper))
      watch?.(time)
    }
  }
  return {root,pose}
}

// The forward stanchion is also used by the exterior car model. Keep the
// knuckles wrapped around that upright when the rider looks over the street.
export function holdRail(finish:Finishes,id:number) {
  const root=new T.Group()
  const left=glove(1,false).mesh(finish.paint,'left hand',false)
  improveGrip(left,finish,id,1,false,true)
  left.position.set(-.995,2.027,4.391)
  left.scale.set(1.21,1.19,1.18)
  left.rotation.set(-.036,-.214,.013,'YXZ')
  const sleeveMesh=sleeve(wardrobe(id).cloth,false).mesh(finish.paint,'jacket',false)
  const wrist=new T.Vector3(.005,-.018,-.11).applyQuaternion(left.quaternion).add(left.position)
  const elbow=new T.Vector3(-1.106,1.78,3.907)
  sleeveMesh.position.copy(wrist)
  sleeveMesh.scale.z=wrist.distanceTo(elbow)/.543
  sleeveMesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),elbow.sub(wrist).normalize())
  root.add(left,sleeveMesh)
  return root
}
