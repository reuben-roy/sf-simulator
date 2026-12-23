import * as T from 'three'
import {Form} from './workshop'
import {RoomKit,pi} from './room-kit'
import {sleeve} from './wardrobe'
import {sculptedHands} from './hands'
import type {V} from './geometry'

export function baker(k:RoomKit,parent:T.Group){
  const {tone,cloth}=sleeve(k.world.lead)
  const nail=new T.Color(tone).lerp(new T.Color(0xffdac7),.437).getHex()
  const flour=0xeed9c5
  function cuff(group:T.Group,begin:V,mid:V,end:V){
    const arm=new Form()
    arm.path([begin,mid,end],.042,cloth,28,.089)
    arm.oval(mid,[.057,.052,.047],cloth)
    const at=(n:number):V=>begin.map((a,i)=>a+(mid[i]-a)*n) as V
    for(let i=0;i<7;i++){
      const c=i%3===1?flour:cloth,r=.044+.0031*i
      arm.rod(at(i*.131),at(i*.131+.09),r,c,21,r+.0026)
      arm.rod(at(i*.131+.09),at(i*.131+.134),r+.0026,cloth,21,r+.0012)
    }
    k.mesh(arm,k.bare,group)
  }
  function palm(s:number){
    const hand=new T.Group(),tips=new Form()
    parent.add(hand);hand.scale.x=s
    for(const [x,y,z]of [[-38,16.21,-92],[-9,16.84,-102],[18,16.21,-93],[41,13.97,-70]])
      tips.oval([x*.001,y*.001,z*.001],[.00596,.00177,.00688],nail,[-.11,0,0])
    tips.oval([-.074,.022,-.031],[.007,.002,.0084],nail,[-.231,.192,-.266])
    k.mesh(tips,k.bare,hand)
    cuff(hand,[.028,.071,.124],[.047,.093,.205],[.179,.207,.559])
    hand.visible=false
    return hand
  }
  const hands=[palm(-1),palm(1)]
  const skin=new T.Group()
  hands[0].add(skin)
  const ready=sculptedHands(k,'bread-hand.bin',[skin])
  k.setups.push(ready.then(()=>hands[1].add(skin.clone())))
  const knife=new T.Group()
  parent.add(knife);knife.visible=false
  const steel=new Form(),parts=new Form()
  sculptedHands(k,'brush-hand.bin',[knife])
  cuff(knife,[.139,-.068,.109],[.186,-.105,.168],[.298,-.235,.496])
  steel.box([.009,.012,.011],[.039,.0178,.00121],0xc3c7c7,[-.18,-.853,.335])
  steel.rod([.01,.015,.011],[.037,.022,.033],.0035,0xc09b5a)
  parts.rod([.02,.012,.025],[.109,.045,.136],.0064,0x78421c,15,.009)
  for(const n of [.032,.038,.122,.127])steel.rod([.619*n,.251*n,.747*n],[.619*n+.003,.251*n+.001,.747*n+.003],.009,0xd6a44c,14)
  parts.oval([.049,.0347,.045],[.0067,.002,.0064],nail,[.123,.205,-.27])
  k.mesh(steel,k.detail,knife);k.mesh(parts,k.bare,knife)
  return {
    hide(){knife.visible=false;for(const h of hands)h.visible=false},
    fold(step:number,press:number,slide:number,stretch:number,exit:number){
      knife.visible=false
      for(const [i,obj]of hands.entries()){
        const s=i===0?-1:1
        const forward=step%2===i
        const weight=forward?press:press*.87
        const lean=Math.sin(stretch*pi)
        obj.visible=true
        obj.position.set(s*(.067+.086*(1-press)+exit*.315),
          .065-.031*weight+.023*lean+exit*.142,
          .093-slide*(forward?.083:.055)+exit*.337)
        obj.rotation.set(.071-.24*weight,-s*(.164+.078*press),s*(.641-.544*weight))
      }
    },
    score(x:number,y:number,z:number,active:boolean){
      for(const h of hands)h.visible=false
      knife.visible=true
      knife.rotation.set(-.911,.171,.074,'YXZ')
      knife.position.set(x,y+(active?.007:.033),z)
    }
  }
}
