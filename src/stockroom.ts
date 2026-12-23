import * as T from 'three'
import {RoomKit,quarter,pi,cup} from './room-kit'
import {Form} from './workshop'
import {seeded} from './terrain'
import {crate,stock} from './goods'
import {dryStore,paperBag} from './shop-goods'
import {pendant} from './retail'
import {pending} from './crossings'
import {type World} from './world'

const brass=0xcba85c,walnut=0x674227,olive=0x254b40,ivory=0xe3d3a4
export function shelfState(w:World){
  const kit=w.people[19].items
  if(kit.includes('Waterproof paint bin'))return 'bin'
  if(kit.includes('A dry shelf at Pilar’s'))return 'box'
  if(w.people[9].items.includes('Cleared shelf'))return 'reserved'
  return 'onions'
}
export function shelfNote(w:World){
  const reply=pending(w)
  if(reply?.object==='storage')return reply.text
  return {
    onions:'Three crates of onions take up the dry shelf. Bea’s paint box would fit if somebody moved them.',
    bin:'There’s a waterproof bin for Bea beside the onions. The $14 receipt is folded under the lid.',
    reserved:'Two pieces of blue tape mark the exact width of Bea’s paint box. The onions are on the lower shelf.',
    box:'Bea’s brushes are drying by the onions. The paper tag on the shelf has a little gold star on it.'
  }[shelfState(w)]
}

function paintersCase(k:RoomKit){
  const holder=new T.Group()
  const f=new Form(),m=new Form()
  k.box([0,.09,0],[.574,.177,.358],k.finish(0xba7d41,'oak'),.012,0,holder)
  k.box([0,.226,-.154],[.566,.021,.337],k.finish(0x976337,'ash'),.007,0,holder).rotation.x=-1.382
  f.box([0,.207,-.126],[.497,.213,.012],walnut,[-.198,0,0])
  const r=seeded(1821)
  for(const s of [-1,1]){
    for(const y of [.019,.169]){
      m.box([.254*s,y,.178],[.063,.026,.008],brass)
      m.box([.289*s,y,.149],[.007,.026,.065],brass)
      for(const d of [-1,1])m.rod([.254*s+d*.023,y,.181],[.254*s+d*.023,y,.185],.0032,walnut)
    }
    m.box([.186*s,.106,.182],[.056,.081,.009],brass)
    m.box([.186*s,.102,.19],[.034,.05,.009],walnut)
    m.box([.186*s,.108,.198],[.022,.049,.011],brass)
    m.rod([s*.103,.095,.18],[s*.083,.095,.251],.009,brass,9)
  }
  f.rod([-.083,.095,.251],[.083,.095,.251],.015,walnut,11)
  for(let j=0;j<4;j++){
    const x=-.203+.095*j,z=.072-r()*.036
    m.rod([x,.177,z],[x,.251,z],.043,0xb1ab8e,21)
    f.rod([x,.249,z],[x,.256,z],.036,[0xc68f2c,0x3a8584,0xead9b6,0xac4831][j],21)
  }
  f.rod([.182,.16,.03],[.182,.286,.03],.058,0x28483e,23,.067)
  m.rod([.182,.282,.03],[.182,.295,.03],.069,brass,23)
  f.oval([.182,.293,.03],[.061,.008,.061],0x2c2116)
  for(let j=0;j<9;j++){
    const a=j*2.46,b=.194+r()*.095
    const pt=(p:number):[number,number,number]=>[.182+Math.sin(a)*p*.33,.194+p,.033+Math.cos(a)*p*.27]
    f.rod(pt(.051),pt(b),.0066,j%2?0x21495c:0x894721,7)
    m.rod(pt(b-.011),pt(b+.025),.008,brass,11,.009)
    f.rod(pt(b+.024),pt(b+.052),.009,j%2?0x362923:0x68452e,11,.0047)
  }
  k.mesh(f,k.bare,holder);k.mesh(m,k.detail,holder)
  holder.rotation.y=quarter
  k.static.add(holder)
  return holder
}

function inventory(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const x=-5.461,z=.328
  const r=seeded(58264)
  for(const d of [-1,1])for(const s of [-1,1]){
    const a=x+d*.267,b=z+s*1.143
    m.box([a,1.214,b],[.045,2.428,.045],0x4b6660)
    for(let j=0;j<23;j++)f.box([a+.024,.061+j*.104,b],[.002,.019,.012],0x21201e)
  }
  for(const h of [.19,.731,1.31,1.861,2.397]){
    k.box([x,h-.022,z],[.576,.044,2.327],k.finish(0xb88753,'oak'),.005)
    m.box([x+.292,h-.027,z],[.018,.06,2.326],0x576e68)
  }
  for(let j=0;j<4;j++){
    crate(f,x,.19,z+(j-1.5)*.546,.502,.512,j%2?4:1,r)
    const pos=z+(j-1.5)*.542
    f.box([x,2.048,pos],[.527,.369,.481],0xb8844b)
    f.box([x+.265,2.146,pos],[.005,.167,.242],0xcaa270)
    for(const n of [0,1,2])f.box([x+.27,2.196-.026*n,pos+.051],[.004,.01,.106],0x594228)
  }
  for(let j=0;j<3;j++)paperBag(f,-3.672,.806,3.143+j*.181,.211,.29,.158,true)
  const onions=new T.Group(),boxes=new Form()
  const bulbs:Parameters<typeof stock>[1]=[]
  for(let j=-1;j<=1;j++){
    const v=j*.689
    crate(boxes,0,0,v,.505,.635,-1,r)
    for(let s=0;s<2;s++)for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
      if(s&&(a===2||b===2||r()<.331))continue
      const i=(a+s*.5)*.088+r()*.009,h=.175+s*.074,t=v+(b+s*.5)*.113
      bulbs.push({where:[i,h-.049,t],yaw:r()*6.28,scale:1.09+.248*r(),roll:.68*(r()-.5),tint:[0xffedd7,0xfefefe,0xffdbbc][Math.floor(r()*3)]})
    }
  }
  stock(k,bulbs,'onion',onions)
  k.mesh(boxes,k.bare,onions);k.static.add(onions)
  const kit=paintersCase(k);kit.position.set(x,1.311,z-.195)
  const reservation=new T.Group()
  reservation.position.set(x,1.31,z-.195);reservation.rotation.y=quarter;k.static.add(reservation)
  for(const d of [-1,1])k.box([.301*d,.001,0],[.023,.003,.422],0x4877b6,0,0,reservation)
  k.decal([0,-.031,.305],.471,.065,g=>{
    g.fillStyle='#e3d6b5';g.fillRect(0,0,640,90)
    g.fillStyle='#28394a';g.font='italic bold 69px Georgia'
    g.fillText('Bea’s brushes',41,71,482)
    g.fillStyle='#bf8219';g.fillText('★',539,69)
  },[0,0,-.014],reservation,640,90)
  const bin=new T.Group()
  bin.position.set(x,.732,z-.193);bin.rotation.y=quarter;k.static.add(bin)
  k.box([0,.189,0],[.672,.369,.441],0x3f626b,.029,0,bin)
  k.box([0,.386,0],[.699,.059,.477],0x95b5b6,.024,0,bin)
  for(const s of [-1,1])k.box([s*.342,.323,0],[.037,.122,.169],0xca7940,.012,0,bin)
  k.box([.02,.289,.242],[.192,.179,.005],0xe7debe,.002,0,bin)
  k.decal([.02,.289,.247],.171,.162,g=>{
    g.fillStyle='#37433c';g.font='bold 33px monospace'
    g.fillText('LID + BIN',16,87);g.fillText('$14.00',51,144)
  },[0,0,0],bin,231,218)
  k.block(x,z,.64,2.384)
  k.shade([x,.003,z],1.866,3.236,.84)
  k.animation.push((_,w)=>{
    const state=shelfState(w)
    const spot=k.hot.get('storage')!
    spot.at[1]=state==='bin'?1.136:1.419
    reservation.visible=state==='box'||state==='reserved'
    onions.position.set(x,reservation.visible?.733:1.31,z)
    kit.visible=state==='box'
    bin.visible=state==='bin'
  })
  k.exhibit('storage',[x+.298,1.357,z-.156],'Shelf by the onions',[-3.796,1.545,.208],{
    label:'Look at the shelf',text:shelfNote,
    select:(w,a)=>{
      if(w.lead===9&&pending(w)?.object==='storage')return a.group==='crossing'
      return (w.lead===9||w.lead===19)&&a.id.startsWith('story0-')&&shelfState(w)==='onions'
    }
  },5.65)
}

export function stockroom(k:RoomKit){
  const f=k.carpentry,x=-3.076
  const doorway=-1.645
  for(const [a,b]of [[-k.length,doorway-.776],[doorway+.776,k.length]]){
    const center=.5*(a+b)
    k.box([x,1.878,center],[.151,3.756,b-a],0xe4dabc,0)
    k.block(x,center,.178,b-a)
    k.partitions.push({x,z1:a,z2:b})
    f.box([x+.081,.653,center],[.084,1.306,b-a],olive)
    f.box([x+.128,1.263,center],[.148,.069,b-a],walnut)
    f.box([x+.126,.09,center],[.142,.181,b-a],walnut)
  }
  f.box([x,3.084,doorway],[.166,1.485,1.609],ivory)
  for(const s of [-1,1])f.box([x,1.201,doorway+s*.77],[.331,2.404,.153],olive)
  f.box([x,2.422,doorway],[.333,.173,1.698],olive)
  k.decal([x+.174,2.424,doorway],1.146,.142,g=>{
    g.font='bold 58px Georgia';g.textAlign='center';g.fillStyle='#ffeccf';g.fillText('STOCKROOM',305,55)
  },[0,quarter,0],k.static,610,76)
  inventory(k)
  dryStore(k,-5.403,-2.252,2.458,quarter,4)
  const warm=new T.PointLight(0xffdca9,15,5.067,1.89)
  warm.name='back-light';warm.position.set(-4.126,2.641,.243);k.static.add(warm)
  pendant(k,-4.182,2.869,.228,olive,.733)
  k.prop('desk',[-4.443,.012,3.302],pi)
  k.block(-4.443,3.302,2.023,.981)
  k.prop('chair',[-4.301,0,2.329],0)
  k.block(-4.301,2.329,.519,.551)
  k.prop('task',[-4.919,.805,3.282],pi,.677)
  k.prop('books',[-5.136,.805,3.231],0,.946)
  cup(k,-3.971,.811,3.149)
  k.mark('office',[-4.579,1.017,3.24],'At the desk',['rest','hour'],[-4.917,1.455,2.335],4.25)
}
