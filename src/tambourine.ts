import * as T from 'three'
import {Form,tau} from './workshop'
import {sculptedHands} from './hands'
import type {RoomKit} from './room-kit'
import {sleeve} from './wardrobe'
import type {V} from './geometry'

function instrument(k:RoomKit){
  const ring=new T.Group(),b=new Form(),f=new Form(),m=new Form()
  const radius=.127
  const point=(n:number,r:number,y:number):V=>[-radius+r*Math.cos(n),y,r*Math.sin(n)]
  for(let j=0;j<12;j++){
    const a=tau*j/12,d=tau/12
    if(!j){
      f.rod([0,0,-.064],[0,0,.064],.011,0x5f3020,14)
      for(let i=0;i<17;i++)f.rod([0,0,-.043+i*.005],[0,0,-.039+i*.005],.0123,0x202226,9)
      continue
    }
    for(const s of [-1,1]){
      if(j===1&&s===-1||j===11&&s===1){
        b.rod(point(a,radius,.034*s),[0,0,j===1?.054:-.054],.01,0x66401c)
      }
      const y=s*.027
      for(const r of [radius-.005,radius+.005])f.grid(8,1,(u,v)=>point(a+d*(u-.5),r,y+(v-.5)*.016),0x9f3624)
      f.line(9,t=>point(a+d*(t-.5),radius,s*.034),.0055,0x9d4627,6)
      m.line(9,t=>point(a+d*(t-.5),radius+.005,s*.03),.00145,0xdbad6b)
      for(const n of [-1,1]){
        m.grid(20,4,(t,v)=>{
          const w=.019*v
          return [Math.cos(t*tau)*w+Math.cos(a)*radius-radius,s*.0096+n*(.001+.004*Math.sin(v*2.793)),Math.sin(t*tau)*w+Math.sin(a)*radius]
        },s===1?0xc9b489:0xc4c8c9)
      }
      m.oval(point(a,radius,s*.036),[.0033,.002,.0033],0xcbb88f,undefined,false)
    }
    const q=a+d/2
    f.box(point(q,radius,0),[.01,.054,.018],0xa13b24,[0,-q,0])
    m.rod(point(a,radius,-.032),point(a,radius,.032),.0015,0xdfbea0)
    m.oval(point(q,radius+.005,0),[.003,.004,.004],0xd19f5b,undefined,false)
  }
  k.mesh(f,k.porcelainPaint,ring,false)
  k.mesh(b,k.bare,ring,false)
  k.mesh(m,k.detail,ring,false)
  return ring
}
export function tambourine(k:RoomKit){
  const band=k.band!
  const stick=instrument(k)
  const bar=new T.Group()
  bar.position.set(1.972,1.476,1.273)
  bar.rotation.set(.67,-1.384,1.16,'YXZ')
  k.static.add(bar)
  bar.add(stick)
  const display=stick.clone()
  const forearm=k.carried=new T.Group()
  const hand=new T.Group()
  const cuff=new Form()
  const {tone,cloth}=sleeve(k.world.lead)
  sculptedHands(k,'hands.bin',[hand]).then(()=>hand.traverse(o=>o.castShadow=false))
  cuff.rod([.074,.001,.132],[.341,-.067,.461],.046,cloth,32,.088)
  for(let i=0;i<5;i++){
    const a=i*.008
    cuff.rod([.059+a*.516,.002,.092+a],[.065+a*.516,.002,.104+a],.038,i===2?0xd6ba8e:cloth,25,.041)
  }
  cuff.oval([-.009,.0218,-.0345],[.0084,.002,.0103],new T.Color(tone).lerp(new T.Color(0xffd4bf),.24).getHex(),[-.156,0,.172])
  k.mesh(cuff,k.bare,hand,false)
  forearm.add(hand,display);forearm.visible=false
  k.mark('set',[1.878,1.467,1.187],'Join the band',['@set'],[.231,1.341,2.027],6.51)
  k.animation.push(t=>{
    bar.visible=!band.active
    forearm.visible=band.active
    if(!band.active)return
    const d=Math.max(0,band.sec-band.lastShake)
    const hit=.089*Math.sin(d*33)*Math.exp(-d*8)
    const m=band.ratio
    const narrow=m<.87
    const size=narrow?.599:.849
    forearm.scale.setScalar(size)
    forearm.position.set(narrow?.145:Math.min(.431,.205*m),-.123+.004*Math.sin(t*1.68)+hit,narrow?-.586:-.573-.548*hit)
    forearm.rotation.set(.956-1.7*hit,-.063,-.433-.041*Math.cos(t*2.097)-hit*2.751,'YXZ')
    display.rotation.z=hit*.87
  })
}
