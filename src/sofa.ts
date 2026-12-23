import * as T from 'three'
import {RoomKit,pi,quarter,cup,revolved} from './room-kit'
import {door,shell} from './room-shell'
import {Form,tau} from './workshop'
import {jazzPoster} from './boarding'
import {playerDeck} from './living'
import {player,day} from './world'
import type {V} from './geometry'

export function shears(k:RoomKit,at:V,angle:number){
  const set=new T.Group(),ribbon=new T.Group()
  k.static.add(set);set.add(ribbon)
  set.position.set(...at)
  set.rotation.y=angle
  const leather=k.finish(0x552e24,'cloth',[1.29,1.29],.742)
  k.box([0,.014,0],[.322,.028,.188],leather,.014,0,set)
  k.box([0,.03,0],[.301,.015,.174],k.finish(0x2b2725,'rug',[1.2,1.4]),.007,0,set)
  k.box([0,.073,-.125],[.311,.019,.12],leather,.009,0,set).rotation.x=.912
  const f=new Form(),a=new Form()
  for(let i=0;i<2;i++){
    const sign=i?1:-1,z=sign*.024,y=.041+i*.002
    a.line(24,t=>[-.065+Math.cos(t*tau)*.017,y,z+Math.sin(t*tau)*.0125],.0032,0xbfc3c3,8)
    a.path([[-.053,y,z-.003*sign],[-.031,y,.013*sign],[-.014,y,.011*sign],[.022,y,0]],.00391,0xc7c9c7,7,.0044)
    for(const d of [-1,1])a.face([.018,y+d*.001,0],[.024,y+d*.001,.006*sign],[.122,y-d*.0004,-.031*sign],[.041,y-d*.001,-.008*sign],i?0xdedbd6:0xb6b6b3)
    a.path([[.023,y,.005*sign],[.075,y,-.012*sign],[.122,y,-.031*sign]],.0015,0xbdbdb8,7,.00051)
  }
  a.rod([.02,.039,0],[.02,.047,0],.005,0xa6936d,10)
  a.rod([.02,.047,0],[.02,.048,0],.003,0x786444,10)
  f.box([.013,.039,.068],[.206,.007,.008],0xc8b69c)
  for(let i=0;i<55;i++)f.box([-.085+i*.00367,.039,.054],[.0018,.004,.022],0xc8b69c)
  const thread=new Form()
  for(const sign of [-1,1])thread.grid(23,6,(u,v)=>[-.141+sign*.018*Math.sin(pi*u),.059+.007*Math.sin(tau*u),.007*sign+(.008+u*.012)*(v-.5)+sign*.011*Math.sin(pi*u)],0xf98ca5)
  thread.oval([-.141,.057,0],[.005,.012,.007],0x9d355c)
  k.mesh(thread,k.porcelainPaint,ribbon)
  k.mesh(a,k.detail,set)
  k.mesh(f,k.bare,set)
  k.shade([0,.003,0],.544,.341,.744,set)
  k.animation.push((t,w)=>{ribbon.visible=player(w).marks.item!==undefined})
  return set
}

export function salonDyes(k:RoomKit,x:number,y:number,z:number){
  for(let j=0;j<6;j++){
    const x1=x+.067*(j%3),z1=z+Math.floor(j/3)*.067
    const color=[0x612637,0xb5734c,0xd2ab85,0xde8199,0x75869e,0x794a63][j]
    revolved(k.porcelain,x1,y,z1,[[.002,0],[.024,.002],[.024,.094],[.014,.103],[.011,.113]],color,14)
    revolved(k.carpentry,x1,y,z1,[[.0243,.015],[.0243,.078]],0xe3d9c8,14)
    revolved(k.carpentry,x1,y,z1,[[.012,.106],[.012,.125],[.009,.131],[.003,.167],[0,.167]],0x252121,14)
    const label=String(j+2)+'A'
    k.decal([x1,y+.046,z1+.025],.026,.032,c=>{
      c.fillStyle='#28201f';c.font='bold 74px Georgia';c.textAlign='center';c.fillText(label,64,89)
    },[0,0,0],k.static,128,128)
    k.shade([x1,y+.001,z1],.123,.104,.61)
  }
}

function blanket(k:RoomKit){
  const h=.536,z=-1.781
  const blanket=new Form()
  const edge=new Form()
  const draped=(u:number,v:number):V=>{
    const drop=Math.max(0,v-.602)
    const ridge=.024*Math.sin(13*u+v*2)+.012*Math.cos(37*u-1.69*Math.cos(7*v))
    return [(u-.5)*1.379-.218+.018*Math.cos(v*6),
      h+.083*(1-v)**2+.031*Math.sin(v*11+.6)+ridge-drop*1.109,
      z+Math.min(v,.607)+drop*.18+.021*Math.sin(u*19+3*v)+ridge*.4]
  }
  blanket.grid(83,41,draped,0xffffff,(u,v)=>[u,v])
  for(let i=0;i<89;i++){
    const a=draped(i/88,1)
    edge.rod(a,[a[0]+.023*(k.entropy()-.42),a[1]-.067+k.entropy()*.023,a[2]+.011],.0036,0xd7ad89,5,.0017)
  }
  k.mesh(blanket,k.finish(0xb4949d,'cloth',[2.53,1.96]))
  k.mesh(edge)
}

export function sofa(k:RoomKit){
  k.halfWidth=2.875;k.length=2.319;k.ceiling=3.137
  shell(k,'floor',0xf3e2cb,0xfae4d0)
  door(k,-.397,0x617168)
  k.start={x:-.439,y:1.458,z:1.45,yaw:-.09,tilt:-.25}
  const {halfWidth:x,length:z}=k
  k.prop('settee',[0,0,-1.699],0,1.011)
  k.block(0,-1.716,2.732,.973)
  k.prop('cushion',[.776,.416,-1.618],-.644,.973)
  k.prop('cushion',[-.815,.424,-1.701],.918,.877)
  blanket(k)
  k.mark('sofa',[-.538,.635,-1.52],'Your end of the couch',['sleep','eight','rest','room'],[-.731,1.122,-.424])
  k.prop('coffee',[-.08,0,-.188],0,1.044)
  k.block(-.079,-.188,1.609,1.027)
  k.box([-.152,.002,-.659],[3.282,.012,2.885],k.finish(0xb28878,'rug',[2.83,2.8]),.005)
  const t=.547
  k.prop('plant',[-.491,t,-.494],-.33,1.278)
  k.prop('books',[.54,t,-.489],.198,.754)
  cup(k,-.583,t,.075,0x99ada9,.39)
  k.prop('pastry',[-.538,t,-.131],.284,.893)
  k.mark('tea',[-.587,t+.124,.084],'Takeout',['breakfast','eat'],[-.377,.887,.484])
  shears(k,[-.043,t,-.05],-.156)
  salonDyes(k,.26,t,.038)
  k.mark('hair',[.333,.688,.11],'Mix a color',['practice'],[.386,.884,.363])
  k.mark('shears',[-.046,.598,-.055],'Shears',['item'],[.053,.847,.124])
  k.prop('fern',[-2.251,0,-1.757],2.517,1.617)
  k.block(-2.217,-1.716,.882,.844)
  k.prop('easy',[1.986,0,-.837],-.747,.928)
  k.block(1.986,-.837,.886,1.067,-.747)
  k.prop('pendant',[1.763,1.817,-1.713],0,.978,0)
  const walnut=k.finish(0xb39271,'oak',[.824,.792])
  k.box([1.97,.315,-1.987],[.726,.629,.482],walnut,.018)
  k.prop('plant',[2.052,.632,-1.964],-.369,1.242)
  k.prop('alarm',[1.791,.631,-1.825],-.036,1.064)
  k.mark('deadline',[1.791,.785,-1.825],'Alarm clock',['hour','lead'],[1.45,1.046,-1.235])
  k.prop('cabinet',[-x+.309,0,.113],quarter,[.872,1.041,1])
  k.block(-x+.309,.113,.613,2.14)
  playerDeck(k,-x+.337,.714,.351,quarter)
  k.prop('books',[-x+.319,.719,-.137],quarter,.972)
  k.prop('bush',[-x+.347,.716,-.626],.942,.578)
  const light=new T.PointLight(0xffc59a,2.54,3.009)
  light.position.set(-1.049,1.85,-1.526);k.static.add(light)
  for(const j of [-1,0,1]){
    jazzPoster(k,[j*.863,1.75-j*.048,-z+.051],.668,0,['Castro','Honey','Midnight'][j+1],['ROLLERS   /   FRIDAYS','HALF STEP   /   10 PM','DANCE FLOOR'][j+1],['#48472e','#752640','#096268'][j+1])
  }
  const wire=(u:number):V=>[(u-.5)*5.744,2.563+.267*Math.cos(4*pi*u),-z+.21+.123*Math.sin(u*pi)]
  k.carpentry.line(64,wire,.004,0x363329)
  for(let i=0;i<34;i++){
    const [a,h,v]=wire((i+.5)/34)
    k.hardware.rod([a,h,v],[a,h-.047,v],.009,0x554236)
    k.lightbulbs.oval([a,h-.053,v],[.015,.022,.015],0xffda88)
  }
  k.prop('case',[1.347,.016,1.893],-pi+.083,1.21)
  k.block(1.347,1.899,.864,.32,.091)
  k.mark('bag',[1.347,.608,1.755],'Go bag',['routine','odd'],[1.057,1.191,.93])
  k.prop('shelf',[-x+.237,0,1.697],0,1.006)
  k.block(-x+.237,1.697,.437,1.069)
  k.prop('plant',[-x+.241,1.557,1.861],.035,1.525)
}
