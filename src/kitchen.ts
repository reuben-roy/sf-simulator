import * as T from 'three'
import {RoomKit,cup,pi,quarter,revolved} from './room-kit'
import { Form } from './workshop'
import type {V} from './geometry'
import {person} from './people'
import {day, player} from './world'
import {polishArt} from './enamel'
import {polish} from './sisters'

const aluminium=0xadafae, enamel=0xe3e2d8
export function casework(k:RoomKit,x:number,y:number,z:number,w:number,h:number,color:number,pull=0){
  const f=k.carpentry
  const border=Math.min(w/7,.064,h/6)
  f.box([x,y,z-.012],[w-.008,h-.008,.037],color)
  for(const d of [-1,1]){
    f.box([x+d*(w-border)/2,y,z+.008],[border-.006,h-.006,.035],color)
    f.box([x,y+d*(h-border)/2,z+.008],[w-2*border,border-.006,.035],color)
    f.box([x+d*(w/2-border-.006),y,z+.011],[.011,h-2*border,.017],color)
    f.box([x,y+d*(h/2-border-.006),z+.011],[w-2*border,.011,.017],color)
  }
  const knob=x+pull*(w/2-.05),at=y+(pull?(y>1.38?.085-h/2:h/2-.096):0)
  const m=k.hardware
  if(pull){
    m.rod([knob,at,z+.025],[knob,at,z+.054],.007,0x997642)
    m.oval([knob,at,z+.056],[.017,.017,.009],0xcaaf7d)
  }else{
    m.rod([x-.075,y,z+.06],[x+.075,y,z+.06],.008,0xb0986e)
    for(const s of [-1,1])m.rod([x+s*.071,y,z+.021],[x+s*.071,y,z+.06],.006,0xbba884)
  }
}
function magnets(k:RoomKit,x:number,z:number){
  const id=k.world.lead
  k.decal([x+.082,1.433,z],.246,.183,c=>{
    c.fillStyle='#faf3dc';c.fillRect(0,0,512,384)
    c.strokeStyle='#adc1cf'
    for(let i=0;i<9;i++){c.beginPath();c.moveTo(14,48*i);c.lineTo(497,48*i);c.stroke()}
    c.fillStyle='#323944'
    c.font='italic bold 46px Georgia'
    c.fillText(id===2?'Birthday dinner!':'On the way back',27,96)
    c.font='italic 42px Georgia'
    c.fillText(id===2?'Saturday at seven.':'Eggs, milk, coffee',34,190)
    c.fillText(id===2?'Save me a dance.':'Anything else?',37,240)
    c.font='italic 42px Georgia';c.fillText(id===2?'Love, Dee':'— '+person(id).name,205,327)
  },[0,0,.106],k.static,512,384)
  k.decal([x-.112,1.152,z],.168,.195,c=>{
    c.fillStyle='#e4e0d1';c.fillRect(0,0,512,512)
    c.fillStyle='#9cb9be';c.fillRect(32,31,448,387)
    c.fillStyle='#647571';c.beginPath();c.moveTo(30,287);c.lineTo(220,174);c.lineTo(479,289);c.lineTo(479,418);c.lineTo(30,418);c.fill()
    c.fillStyle='#3c6171';c.fillRect(32,311,448,107)
    c.fillStyle='#fff1be';c.beginPath();c.arc(348,178,66,0,2*pi);c.fill()
    c.fillStyle='#9b4332';c.fillRect(32,268,448,21)
    c.lineWidth=8;c.strokeStyle='#a13a28'
    for(const x of [138,389]){c.fillRect(x,120,20,205);c.fillRect(x+58,120,20,205);for(let y=125;y<286;y+=36)c.fillRect(x+20,y,40,14)}
    c.beginPath();c.moveTo(32,232);c.lineTo(138,120);c.quadraticCurveTo(260,342,389,120);c.lineTo(477,205);c.stroke()
    c.fillStyle='#364045';c.font='italic 44px Georgia';c.fillText("Across the bay",78,475)
  },[0,0,-.087])
  if(id===2){
    const card=k.decal([x+.117,1.036,z],.224,.128,()=>{},[0,0,-.058],k.static,672,384)
    const map=card.material.map!
    const before=k.arrange
    let printed=''
    k.arrange=w=>{
      before?.(w)
      const code=w.flags.dee
      card.visible=!!code
      if(!code||code===printed)return
      printed=code
      const marks=polish(code)
      const g=(map.image as HTMLCanvasElement).getContext('2d')!
      g.fillStyle='#fcf4e3';g.fillRect(0,0,672,384)
      g.fillStyle='#413035';g.fillRect(23,27,626,249)
      const swatch=document.createElement('canvas')
      swatch.width=256;swatch.height=320
      for(let i=0;i<5;i++){
        polishArt(swatch.getContext('2d')!,i,marks)
        g.save()
        g.translate(100+i*118,150-Math.sin(i*pi/4)*18)
        g.rotate(.115*(i-2))
        g.beginPath()
        g.roundRect(-53,-66,106,140,[29,29,17,17])
        g.clip()
        g.drawImage(swatch,-53,-66,106,140)
        g.restore()
      }
      g.fillStyle='#53282a';g.font='italic 54px Georgia'
      g.fillText('Birthday colors. I + D',92,347)
      map.needsUpdate=true
    }
    k.arrange(k.world)
  }
  for(const [a,b,tint] of [[.048,1.518,0xaf3a23],[-.12,1.214,0x246653],[-.22,1.594,0x2e4c70],[.13,1.122,0xc49138]]){
    k.porcelain.oval([x+a,b,z+.005],[.019,.019,.009],tint)
  }
}
export function fridge(k:RoomKit,x:number,z:number){
  const f=k.carpentry
  k.box([x,.914,z],[.842,1.816,.658],0xb8c2ba,.04)
  const door=k.finish(k.kind==='suite'?0x687373:0xe0e5dd,undefined,[1,1],.3)
  for(const [h,y] of [[1.17,.67],[.516,1.531]]){
    k.box([x,y,z+.353],[.833,h,.054],0x383937,.014)
    k.box([x,y,z+.398],[.829,h-.024,.094],door,.029)
    const handle=k.hardware
    const a=x+.321,low=y-h/2+.08,b=y+h/2-.08
    const start=Math.max(.754,low)
    for(const y of [start,b])handle.rod([a,y,z+.42],[a,y,z+.513],.018,aluminium)
    handle.rod([a,start-.028,z+.51],[a,b+.028,z+.51],.016,aluminium,12)
  }
  f.box([x,.043,z+.307],[.749,.084,.094],0x222526)
  magnets(k,x,z+.45)
  k.shade([x,.002,z+.04],1.55,1.51,.86)
  if(k.kind==='kitchen') {
    k.prop('plant',[x-.186,1.825,z+.06],.1,1.55)
    k.prop('books',[x+.12,1.825,z-.01],-.18,1.13)
  }
  k.block(x,z,.84,.93)
  k.mark('fridge',[x,1.334,z+.46],'Fridge',['eat','meal'],[x,1.419,z+1.03])
}
function sink(k:RoomKit,x:number,z:number){
  const m=k.hardware,f=k.porcelain
  for(const d of [-1,1]){
    m.box([x,.924,z+d*.209],[.699,.016,.041],aluminium)
    m.box([x+d*.329,.924,z],[.042,.016,.397],aluminium)
    m.box([x+d*.31,.857,z],[.018,.124,.394],aluminium)
    m.box([x,.857,z+d*.194],[.63,.124,.014],aluminium)
  }
  m.box([x,.815,z],[.626,.028,.391],0x777e81)
  m.line(36,t=>[x,.981+.252*Math.sin(pi*t),z-.114-.147*Math.cos(pi*t)],.014,0xc4c9d1,12)
  revolved(m,x,.918,z-.261,[[.036,.0],[.032,.023],[.024,.03],[.022,.085],[.01,.086]],aluminium)
  for(const d of [-1,1]){
    const a=x+d*.102
    revolved(m,a,.918,z-.26,[[.024,0],[.019,.053],[.015,.065],[.001,.065]],aluminium)
    m.rod([a,.969,z-.26],[a+.063*d,.989,z-.26],.008,aluminium)
  }
  revolved(f,x+.41,.92,z-.181,[[.021,0],[.036,.007],[.036,.093],[.027,.127],[.014,.14],[.014,.156]],0x517e65)
  f.box([x+.421,1.087,z-.181],[.064,.013,.016],enamel)
  f.box([x-.416,.938,z-.109],[.111,.028,.084],0xbba04c,[0,.3,0])
}
function plate(k:RoomKit,x:number,y:number,z:number,s=1,color=enamel){
  revolved(k.porcelain,x,y,z,[[.001,.001],[.077,.001],[.122,.011],[.132,.025],[.131,.028],[.119,.019],[.077,.008],[0,.008]].map(([a,b])=>[a*s,b*s]),color)
}
function hood(k:RoomKit,x:number,z:number){
  const m=k.hardware
  m.box([x,2.319,z+.158],[.356,.183,.313],0x878885)
  m.box([x,1.86,z+.26],[.793,.084,.489],0xa0a19d)
  for(const d of [-1,1]){
    m.face([x+d*.393,1.896,z+.497],[x+d*.173,2.24,z+.312],[x+d*.173,2.24,z+.017],[x+d*.393,1.896,z+.017],0x8e908e)
  }
  m.face([x-.393,1.896,z+.497],[x+.393,1.896,z+.497],[x+.173,2.24,z+.312],[x-.173,2.24,z+.312],0xa1a5a4)
  for(let i=0;i<5;i++)k.carpentry.box([x+.218+i*.026,1.86,z+.511],[.018,.021,.029],i===4?0x993434:0x222222)
  k.lightbulbs.box([x,1.813,z+.318],[.39,.011,.028],0xffdea2)
}
export function installKitchen(k:RoomKit) {
  const rich=k.kind==='suite'
  const id=k.world.lead
  const f=k.carpentry,rand=k.entropy
  const z=-k.length
  const x=-.82
  const paint=rich?0x334541:[0x74908b,0x829182,0x617f78,0x596b78,0x917961,0xc1bb9f,0x7d8671][id%7]
  const marble=k.finish(0xf9f8ed,rich?'stone':'tile',[1.1,.37],.56)
  const slab=(x:number,w:number,depth=.679,d=.373)=>{
    k.box([x,.895,z+d],[w,.056,depth],marble,.008)
    if(d+depth/2>.68)k.box([x,.893,z+d+depth/2],[w,.054,.015],0xc2b8a7,.003)
  }
  const board=k.finish(rich?0xfffffb:0xe7e2d8,'splash',[2.34,.74])
  k.box([.235,1.516,z+.016],[4.83,1.25,.041],board,0)
  fridge(k,-2.606,z+.376)
  for(const [a,b,n] of [[-2.139,-1.143,2],[-.495,2.65,6]]){
    const w=b-a
    f.box([(a+b)*.5,.463,z+.313],[w,.811,.6],0x383e37)
    f.box([(a+b)*.5,.05,z+.51],[w-.12,.098,.103],0x2b2b27)
    k.shade([(a+b)/2,.004,z+.41],w*1.81,1.26,.76)
    k.block((a+b)/2,z+.35,w,.714)
    for(let i=0;i<n;i++){
      const u=a+(i+.5)*w/n
      const b=i%2===0?1:-1
      if(n===6&&i<2)for(let j=0;j<3;j++)casework(k,u,.206+j*.268,z+.642,w/n,.264,paint)
      else{
        casework(k,u,.417,z+.642,w/n,.682,paint,b)
        casework(k,u,.81,z+.642,w/n,.109,paint)
      }
      if(n===2||i<2){
        f.box([u,2.061,z+.155],[w/n,.976,.258],paint)
        casework(k,u,2.061,z+.314,w/n,.979,paint,b)
        f.box([u,2.58,z+.18],[w/n,.054,.346],paint)
      }
    }
    if(n===2)slab((a+b)/2,w)
  }
  const basin=1.076
  slab(.13,1.252)
  slab(2.023,1.263)
  slab(basin,.668,.163,.115)
  slab(basin,.668,.124,.65)
  sink(k,basin,z+.393)
  hood(k,x,z)
  k.prop('range',[x,0,z+.382],0,[1.29,1.066,1.056],.79)
  k.block(x,z+.36,.65,.74)
  k.prop('oven',[-1.786,.927,z+.263],0,.54)
  k.prop('plant',[-1.87,1.21,z+.302],0,.81)
  k.prop('pan',[-1.315,.922,z+.496],.14,1.08)
  k.prop('kettle',[x+.153,.921,z+.207],-.4,.87)
  k.prop('board',[.083,.925,z+.423],-.083)
  k.prop('avocado',[.151,.956,z+.462],.123,.847)
  k.prop('onion',[.039,.952,z+.409],-.5)
  k.prop('lemon',[.36,.919,z+.442],.5)
  const randCup=()=>[0xc6bca7,0x649180,0x8e472e,0x334c50][Math.floor(rand()*4)]
  cup(k,-.316,.925,z+.443,0xa25936,-.93)
  k.prop('milk',[-.21,.923,z+.153],-.67,.71)
  const x1=1.604
  for(let i=0;i<2;i++){
    const y=1.714+i*.496
    k.box([x1,y-.023,z+.196],[2.052,.046,.356],k.finish(0xdcd1c1,'oak',[2.43,.55]),.004)
    for(const s of [-1,1]){
      f.box([x1+.836*s,y-.136,z+.062],[.029,.179,.024],0x323235)
      f.rod([x1+.836*s,y-.207,z+.06],[x1+.836*s,y-.047,z+.301],.014,0x373837)
    }
    for(let j=0;j<7;j++)plate(k,1.368,y+.0092*j,z+.192,1-.19*i)
    for(let j=0;j<3;j++)cup(k,1.616+j*.146,y,z+.186,randCup(),.57-rand())
    for(let j=0;j<3;j++){
      const a=.71+j*.133
      revolved(k.porcelain,a,y,z+.16,[[0,0],[.046,0],[.054,.033],[.054,.19],[.045,.204],[.033,.21],[.033,.24],[.018,.246],[0,.246]],randCup())
      k.carpentry.box([a,y+.106,z+.216],[.066,.06,.004],0xece1cd)
    }
    k.prop(i?'bush':'plant',[2.289,y,z+.136],-.57,i?.441:.95)
  }
  k.prop('bowl',[2.02,.925,z+.413],.19,1.24)
  for(let j=0;j<6;j++){
    const angle=j*pi*2/6
    k.prop(j%2?'apple':'lemon',[2.02+.085*Math.cos(angle),.983,z+.413+.089*Math.sin(angle)],angle,.88,0)
  }
  k.prop('bananas',[2.054,1.03,z+.414],-.66,.93,0)
  k.prop('plant',[2.484,.926,z+.188],.23,1.54)
  k.prop('clock',[-.83,2.593,z+.048],0,.743,0)
  k.prop('plant',[2.79,.003,z+.588],0,2.41)
  k.block(2.79,z+.588,.365,.413)
  if(id===2){
    k.mark('apron',[-2.90,1.206,z+1.64],'Apron hook',['apron','laundry'],[-1.106,1.274,z+1.957])
    apron(k)
  }
  if(k.home)k.mark('stove',[x-.102,1.017,z+.529],'Stove',['breakfast'],[x-.095,1.501,z+1.062])
  return {x:x-.132,y:.924,z:z+.537}
}
function apron(k:RoomKit){
  const parent=new T.Group()
  k.static.add(parent)
  parent.position.set(-2.95,.784,-1.956)
  parent.rotation.y=quarter
  const shape=new Form(),cloth=new Form(),tape=new Form()
  shape.rod([0,1.02,-.24],[0,1.02,0],.012,aluminium,12)
  shape.rod([0,1.02,0],[0,1.08,.021],.012,aluminium,12)
  tape.line(20,t=>[(t-.5)*.236,.715+.32*Math.sin(t*pi),.004],.011,0x9ba4a7)
  cloth.grid(24,30,(u,v)=>[(u-.5)*(.46-.27*v*v*v),-.1+v*.84+Math.sin(u*8)*.019*(1-v),.025+.042*Math.sin(u*19+v*2)*(1.12-v)+.017*Math.sin(v*9)],0x19283d)
  for(const d of [-1,1])tape.line(20,t=>[d*(.211+.048*Math.sin(t*4)),.4-.555*t,.03*Math.cos(t*3)],.009,0xa59c86)
  k.mesh(shape,k.detail,parent)
  const uniform=k.mesh(cloth,k.bare,parent),loops=k.mesh(tape,k.bare,parent)
  k.animation.push((_,w)=>{uniform.visible=loops.visible=player(w).marks.apron!==day(w.now)&&player(w).marks.cat!==day(w.now)})
}
