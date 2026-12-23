import * as T from 'three'
import {Form} from './workshop'
import {sculptedHands} from './hands'
import type {RoomKit} from './room-kit'
import {sleeve} from './wardrobe'
import type {Dish} from './neighborhood-counter'

export function tableHands(k:RoomKit){
  const pinch=new T.Group(),handle=new T.Group(),sticks=new T.Group(),root=new T.Group()
  root.add(pinch,handle,sticks)
  k.scene.add(root)
  root.visible=false
  sculptedHands(k,'diner-hands.bin',[pinch,handle])
  const {tone,cloth}=sleeve(k.world.lead)
  const nail=new T.Color(tone).lerp(new T.Color(0xffd1b5),.35).getHex()
  const thumb=new Form(),finger=new Form(),sleeves=new Form(),chopsticks=new Form()
  thumb.oval([.021,.0576,.009],[.009,.0018,.0072],nail,[0,-.39,.188])
  finger.oval([.054,.054,-.012],[.007,.0017,.009],nail,[-.52,.731,.2])
  sleeves.rod([.18,-.016,.153],[.319,-.073,.421],.041,cloth,22,.057)
  sleeves.rod([.169,-.011,.136],[.182,-.016,.165],.041,cloth,22,.043)
  sleeves.rod([.179,-.015,.158],[.18,-.015,.16],.0436,new T.Color(cloth).multiplyScalar(.6).getHex(),22)
  for(const s of [-1,1]){
    chopsticks.rod([-.095,.003,.002*s],[.139,.088,.019*s],.0021,0x8e4720,8,.0043)
    chopsticks.rod([.105,.076,.0164*s],[.139,.088,.019*s],.0043,0x371719,8)
    chopsticks.rod([.114,.079,.017*s],[.117,.08,.0173*s],.0046,0xd5ac48,8)
  }
  for(let i=-2;i<=2;i++){
    chopsticks.line(16,u=>[-.091+Math.sin(u*10+i)*.012,-u*.094,-.003+i*.004+u*.006],.0022,0xe4b97a)
  }
  k.mesh(thumb,k.bare,pinch)
  k.mesh(finger,k.bare,handle)
  k.mesh(chopsticks,k.bare,sticks)
  k.mesh(sleeves,k.bare,root)
  return Object.assign(root,{pinch,handle,sticks})
}

type Course={
  id:Dish;cup:boolean;bowl:boolean;holder:T.Group;rack:T.Group
  pieces:{piece:T.Group;base:T.Vector3;turn:number}[]
}
const smooth=T.MathUtils.smoothstep
export function animateBite(d:Course,index:number,a:number,hands:ReturnType<typeof tableHands>){
  const {pieces,cup,bowl,id,holder,rack}=d
  const reach=1-smooth(a,0,.21)+smooth(a,.77,1)
  const up=smooth(a,.198,.542)
  const lift=up*(1-smooth(a,.611,.881))
  hands.visible=a<1
  hands.pinch.visible=!cup&&!bowl
  hands.handle.visible=cup||bowl
  hands.sticks.visible=bowl
  hands.rotation.set(0,0,0)
  hands.scale.set(1,1,1)
  holder.position.set(0,.236*lift,.233*lift)
  holder.rotation.x=.56*lift
  if(cup){
    hands.rotation.x=holder.rotation.x
    hands.position.set(.002,.059,.005).applyQuaternion(holder.quaternion).add(holder.position)
  }else if(bowl){
    hands.position.set(.091,.117+.186*lift,.244*lift)
    hands.rotation.z=.23*lift
  }
  for(const [j,{piece,base,turn}] of pieces.entries()){
    piece.position.copy(base)
    piece.rotation.set(0,turn,0,'YXZ')
    piece.visible=j>=index||j===index-1&&a<(cup?.61:bowl?.382:.532)
    if(j!==index-1||bowl||cup)continue
    const shift=(id==='cheese'||id==='beef'?1:.273)
    const motion=.023*shift*Math.sin(up*Math.PI)
    piece.position.set(base.x*(1-up)+.026*up+motion,base.y+.307*up,base.z*(1-up)+.309*up)
    piece.rotation.z=-.143*up*(j?1:-1)
    const ground=id==='mushroom'||id==='cheeseburger'?1.494:id==='beef'?1.239:id==='pear'?1.16:1
    hands.scale.y=ground
    hands.position.set(base.x*(1-lift)+.026*lift+.023*shift*Math.sin(lift*Math.PI),base.y+.307*lift,base.z*(1-lift)+.309*lift)
    hands.rotation.z=-.143*lift
  }
  hands.position.x+=.327*reach
  hands.position.y+=.075*reach
  hands.position.z+=.329*reach
  hands.position.add(rack.position)
}
