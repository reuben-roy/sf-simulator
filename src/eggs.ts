import * as T from 'three'
import {Form,tau} from './workshop'
import {RoomKit,clamp,revolved} from './room-kit'

export type Searing={at:number;flipped:number;side:'sunny'|'easy'|'golden';lifted:boolean}
export type Timing = 'warming' | 'runny' | 'ready' | 'set'
export function colorAt(seconds:number):Timing{
  if(seconds<1.6)return 'warming'
  if(seconds<3.28)return 'runny'
  if(seconds<6.9)return 'ready'
  return 'set'
}
export function skillet(k:RoomKit,at:{x:number;y:number;z:number}){
  const root=new T.Group(),pan=new T.Group(),food=new T.Group(),steam=new T.Group()
  k.static.add(root)
  root.add(pan,food,steam)
  root.position.set(at.x,at.y,at.z)
  const bottom=new Form(),iron=new Form(),handle=new Form()
  revolved(bottom,0,0,0,[[0,0],[.104,0],[.119,.005],[.137,.028],[.143,.05],[.141,.054],[.138,.055],[.13,.032],[.116,.017],[.102,.009],[0,.009]],0x252727,78)
  revolved(iron,0,0,0,[[.143,.05],[.144,.052],[.142,.054],[.136,.055]],0xa9a89a,72)
  const grip=new T.Group()
  pan.add(grip)
  grip.rotation.y=.341
  iron.rod([0,.033,.128],[0,.056,.195],.011,0xa2a29d,16)
  for(const d of [-1,1])iron.oval([d*.012,.034,.13],[.006,.006,.004],0xbabbba)
  handle.rod([0,.052,.18],[0,.092,.337],.017,0x59402d,16,.021)
  handle.oval([0,.092,.337],[.021,.021,.023],0x513524)
  k.mesh(bottom,k.bare,pan)
  k.mesh(iron,k.detail,grip)
  k.mesh(handle,k.bare,grip)
  const reflection=new Form()
  const wave=(u:number)=>.091+.002*Math.sin(13*u)+.005*Math.cos(4*u+.4)+.004*Math.cos(6*u)+.002*Math.sin(27*u)
  const white=new Form(),center=new Form(),garnish=new Form(),crust=new Form()
  white.grid(102,14,(u,v)=>{
    const angle=u*tau
    const r=wave(angle)*v
    const w=.001*(Math.sin(7*angle+v*3)+Math.cos(42*angle-v*12))*v
    return [Math.cos(angle)*r,.0052+w+.0019*Math.sin(4*v)*v,-Math.sin(angle)*r*.94]
  },0xfff8ed)
  crust.grid(114,4,(u,v)=>{
    const a=u*tau,h=wave(a)*(1.003+.055*v)
    return [h*Math.cos(a),.005+.002*Math.cos(14*a)+v*.002*Math.sin(47*a),-.94*h*Math.sin(a)]
  },0xcd8742)
  crust.grid(102,15,(u,v)=>{
    const angle=u*tau
    const r=wave(angle)*v
    const b=.0013*Math.cos(31*angle+7*v)*v
    return [Math.cos(angle)*r,.001+b+.004*Math.pow(v,6),-.94*Math.sin(angle)*r]
  },0xffe8c4)
  center.oval([-.013,.01,.004],[.032,.01,.031],0xffa512,undefined,true)
  for(let i=0;i<228;i++){
    const a=tau*k.entropy(),v=Math.sqrt(k.entropy())*.96
    const x=wave(a)*v*Math.cos(a),z=wave(a)*v*Math.sin(a)*.836
    const size=.00038+.0009*k.entropy()
    if(i<64&&v>.608)crust.oval([x,-.00022,z],[size*2,.00165,size*1.72],0xc7904f,undefined,false)
    if(i<91&&(x+.014)**2+z*z>.0011)garnish.oval([x,.0066,z],[size,.0007,size*.74],i%3?0x443021:0xdac590,undefined,false)
    else if(i>102&&v>.7)reflection.oval([x,.0067,z],[size*2,.0015,size*1.77],0xfff5d6,undefined,false)
  }
  const whitePaint=k.own(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,roughness:.4}))
  const yolk=k.own(new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.216}))
  const fried=k.mesh(white,whitePaint,food)
  const rim=k.mesh(crust,k.bare,food)
  k.mesh(garnish,k.bare,food)
  k.mesh(center,yolk,food)
  k.mesh(reflection,k.porcelainPaint,food)
  const glow=k.own(new T.MeshBasicMaterial({color:0xe9542a,transparent:true,opacity:.4}))
  const element=new T.Mesh(k.own(new T.RingGeometry(.084,.117,64)),glow)
  element.rotation.x=-Math.PI/2
  element.position.y=.001
  root.add(element)
  for(let i=0;i<18;i++){
    const haze=k.own(new T.MeshBasicMaterial({map:k.shadow,color:0xffffff,transparent:true,opacity:.035,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}))
    const wisp=new T.Mesh(k.own(new T.PlaneGeometry(.166,.283)),haze)
    steam.add(wisp)
  }
  let current:Searing|undefined
  k.animation.push(time=>{
    const s=current
    food.visible=!!s
    steam.visible=!!s
    element.visible=!!s
    if(!s){pan.position.set(0,0,0);pan.rotation.set(0,0,0);return}
    const heat=clamp((time-s.at)/5,0,1)
    const f=s.flipped>=0?clamp((time-s.flipped)/.895,0,1):0
    const air=clamp((f-.217)/.58,0,1)
    const lift=.057*Math.sin(f*Math.PI)+.031*Math.sin(3*f*Math.PI)
    const travel=.089*Math.sin(2*f*Math.PI)
    const arc=.161*4*air*(1-air)
    const angle=.144*Math.sin(2*Math.PI*f)
    pan.position.set(0,lift,travel)
    pan.rotation.x=angle
    food.position.set(.007*Math.sin(air*Math.PI),.012+lift+arc+air*.012,travel*.77)
    food.rotation.x=-Math.PI*air
    fried.scale.setScalar(.998+heat*.002)
    rim.visible=heat>.38||air>.01
    whitePaint.opacity=.53+heat*.47
    yolk.color.setRGB(1,.95-.1*heat,.61+.35*heat)
    glow.opacity=.31+.12*Math.sin(time)
    steam.children.forEach((obj,i)=>{
      const u=(time*.82+i*.157)%1
      const a=i*46.74
      obj.position.set(.069*Math.sin(a)+.047*Math.sin(a+u*2.8),.052+u*.41,.066*Math.cos(a)-.031*u)
      obj.rotation.x=-.611
      const material=(obj as T.Mesh).material as T.MeshBasicMaterial
      material.opacity=heat*.66*Math.sin(u*Math.PI)
    })
  })
  return {
    get state(){return current},
    start(t:number){current={at:t,flipped:-1,side:'sunny',lifted:false}},
    flip(t:number){
      if(!current||current.flipped>=0)return
      const when=colorAt(t-current.at)
      current.side=when==='ready'?'easy':when==='set'?'golden':'sunny'
      current.flipped=t
    },
    clear(){current=undefined}
  }
}
