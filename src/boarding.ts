import * as T from 'three'
import {RoomKit,cup,revolved,pi,quarter} from './room-kit'
import {door,shell} from './room-shell'
import {Form,tau} from './workshop'
import {duvet,playerDeck} from './living'
import {casework} from './kitchen'
import {bass} from './bass'
import {moviola} from './reel'
import {skillet} from './eggs'
import {player} from './world'
import {trunk} from './van'
import type {V} from './geometry'

export function jazzPoster(k:RoomKit,at:V,width:number,yaw:number,title:string,sub:string,tint='#873d2c',letter='#f7deaa'){
  const [x,y,z]=at
  const h=width*1.372
  k.box(at,[width+.042,h+.042,.027],0x403529,.003,yaw)
  k.decal([x+.016*Math.sin(yaw),y,z+.016*Math.cos(yaw)],width,h,c=>{
    c.fillStyle='#e6ddbd';c.fillRect(0,0,616,844)
    c.fillStyle=tint;c.fillRect(23,21,570,800)
    c.fillStyle=letter
    c.font='bold 42px Arial';c.fillText('SAN FRANCISCO',52,88)
    c.font='italic 158px Georgia';c.fillText(title,42,241,529)
    c.save()
    c.beginPath();c.rect(45,286,526,419);c.clip()
    c.strokeStyle=letter
    c.lineWidth=8
    for(let i=0;i<24;i++){
      c.beginPath();c.moveTo(49,713-i*8)
      c.bezierCurveTo(188,694-i*14,457-i*24,487,462-i,276+i*4)
      c.lineTo(532+i*3,210);c.stroke()
    }
    c.fillRect(44,677,527,26)
    c.fillStyle='#221f1b';c.beginPath();c.arc(431,515,122,0,tau);c.fill()
    c.fillStyle=letter;c.beginPath();c.arc(431,515,42,0,tau);c.fill()
    c.fillStyle=tint;c.beginPath();c.arc(431,515,7,0,tau);c.fill()
    c.restore()
    c.font='bold 38px Arial';c.fillText(sub,49,776,512)
  },[0,yaw,0],k.static,616,844)
}

function galley(k:RoomKit,x:number,z:number){
  const f=k.carpentry,m=k.hardware
  const color=k.world.lead===20?0x74796a:0x874e3d
  const y=.873
  k.box([x,.43,z],[1.53,.851,.586],color)
  k.box([x,y-.023,z+.016],[1.57,.046,.643],k.finish(0xd6c7ab,'stone',[1.3,.51]),.006)
  k.box([x,1.245,z-.302],[1.566,.752,.016],k.finish(0xeff4e7,'splash',[1.63,.921]),.001)
  k.box([x+.251,1.894,z-.147],[.98,.679,.298],color,.001)
  casework(k,x-.016,.452,z+.333,.473,.746,color,1)
  casework(k,x+.477,.452,z+.333,.483,.746,color,-1)
  casework(k,x+.011,1.892,z+.01,.471,.669,color,1)
  casework(k,x+.492,1.892,z+.01,.468,.669,color,-1)
  k.box([x-.527,.438,z+.341],[.462,.797,.084],0xc9c7b7,.032)
  m.rod([x-.398,.57,z+.391],[x-.398,.746,z+.391],.012,0x625c59)
  k.box([x-.354,y+.031,z+.046],[.531,.062,.437],0x373a3b,.016)
  for(const r of [.059,.071,.083,.096,.108,.12,.135])m.line(34,u=>[x-.414+Math.sin(tau*u)*r,y+.062,z+.022+Math.cos(tau*u)*r],.0024,0x494849,7)
  for(const t of [-.13,.17])m.rod([x-.195,y+.033,z+t],[x-.195,y+.089,z+t],.028,0x6d6a67,12)
  k.block(x,z+.021,1.571,.699)
  k.shade([x,.003,z+.103],2.41,1.13,.78)
  cup(k,x+.244,y+.001,z+.127,0x5c7468,1.48)
  k.prop('kettle',[x+.544,y,z-.093],-.283,.817)
  k.prop('pastry',[x+.544,y,z+.201],.123,.871)
  k.prop('milk',[x+.074,y,z-.127],.174,.77)
  k.prop('plant',[x-.593,1.626,z-.13],-.277,1.254)
  k.box([x-.528,1.605,z-.148],[.542,.039,.371],0x654331,.003)
  f.box([x-.526,1.562,z-.21],[.352,.032,.126],0x654132)
  k.mark('stove',[x-.413,y+.12,z+.026],'Hot plate',['breakfast'],[x-.416,1.297,z+.59])
  return skillet(k,{x:x-.414,y:y+.067,z:z+.022})
}

function cot(k:RoomKit,x:number,z:number){
  const a=k.hardware,f=k.carpentry
  k.box([x,.271,z],[1.157,.107,1.939],0x583c29,.013)
  duvet(k,x,z,1.148,1.895,k.world.lead===25?0xf3eccd:0xd0ac85)
  for(const sx of [-1,1]){
    for(const sz of [-1,1]){
      const v=z+.962*sz
      a.rod([x+.574*sx,.019,v],[x+.574*sx,.548+sz*.25,v],.021,0x433c2b,11)
      a.oval([x+.574*sx,.542+sz*.25,v],[.033,.046,.033],0xa8834f)
    }
    a.rod([x+.575*sx,.15,z-.977],[x+.575*sx,.15,z+.977],.01,0x493727,10)
  }
  a.line(24,u=>[x+1.149*(u-.5),.786+Math.sin(pi*u)*.101,z+.961],.016,0x43382f,12)
  for(let i=-7;i<8;i++)a.rod([x+i*.073,.253,z+.96],[x+i*.073,.786+Math.cos(i*.073*pi/1.145)*.101,z+.96],.006,0x765530)
  k.block(x,z,1.204,1.995)
  k.shade([x,.003,z],1.83,2.91,.82)
  k.mark('bed',[x,.687,z+.263],'Bed',['rest','sleep','eight'],[x+.924,1.331,z-.254])
}

export function single(k:RoomKit){
  const parish=k.world.lead===25
  k.halfWidth=parish?2.094:1.794
  k.length=parish?2.822:2.466
  k.ceiling=parish?3.023:2.822
  const {halfWidth:x,length:z}=k
  const walnut=k.finish(0x926f5a,'oak',[1.59,.725])
  shell(k,parish?'floor':'shabby',parish?0xffecd1:0xe3d8b8,parish?0x784533:0x57625c,1)
  door(k,.052,parish?0x7e5442:0x40564f)
  cot(k,-x+.666,z-1.132)
  const pan=galley(k,-x+.88,-z+.342)
  k.start=parish?{x:.117,y:1.467,z:1.347,yaw:-.212,tilt:-.185}:{x:-.233,y:1.415,z:1.44,yaw:-.288,tilt:-.14}
  const ax=-x+.339
  k.prop('cabinet',[ax,0,-.764],quarter,[parish?.701:.555,.927,1])
  k.block(ax,-.764,.529,parish?1.71:1.36)
  playerDeck(k,ax,.632,-.626,quarter)
  k.prop('books',[ax,.634,-1.046],quarter)
  k.prop('plant',[ax,.632,-.251],-.18,.821)
  k.box([.109,.002,.226],[1.886,.011,3.031],k.finish(parish?0xc9b088:0x928469,'rug',[1.619,2.603]),.004)
  k.prop('pendant',[.119,k.ceiling-1.08,.274],0,.787,0)
  const f=k.carpentry
  const shelf=-x+.124
  for(let j=0;j<3;j++){
    const y=1.265+j*.364
    k.box([shelf,y,-.937],[.266,.032,1.328],walnut,.007)
    for(const end of [-1,1])f.box([shelf-.034,y-.071,-.938+.523*end],[.179,.127,.031],0x724e36)
    for(let i=0;i<7;i++){
      const n=(j*7+i)%13
      k.prop('books',[shelf+.029,y+.0164,-1.437+i*.159],quarter+.037*Math.sin(n),.79+.334*k.entropy())
    }
  }
  k.prop('alarm',[x-.174,.66,.159],-quarter,.86)
  k.prop('fern',[x-.417,0,z-.493],-.35,.964)
  k.block(x-.417,z-.493,.366,.399)
  const s=x-.42
  k.box([s,.32,.216],[.61,.634,.492],walnut,.01)
  k.block(s,.216,.638,.525)
  k.prop('books',[s-.101,.642,.113],quarter,.897)
  k.mark('bills',[s,.792,.174],'Bills and letters',['debt','lead','odd','routine'],[s-.498,1.159,.32])
  if(parish) {
    bass(k,.84,-1.569,-.207)
    k.prop('easy',[x-.642,0,-.541],-1.143,.976)
    k.block(x-.642,-.541,.947,1.024,-1.143)
    k.prop('pendant',[1.771,k.ceiling-1.219,-2.242],.25,.9,0)
    k.block(1.771,-2.239,.45,.439)
    k.prop('case',[.296,0,-2.46],.062,.872)
    k.block(.296,-2.46,.646,.23)
    k.mark('case',[.31,.384,-2.341],'Bass case',['item'],[.156,.792,-1.781])
    k.mark('notes',[1.551,.778,-.686],'Practice scales',['practice'],[.791,1.38,-.64])
    jazzPoster(k,[.958,1.766,-z+.046],.754,0,'Cora','DANCE BAND    /    8 P.M.','#22393d','#fcbb74')
    k.box([-.183,1.968,-z+.056],[.061,.487,.031],walnut,.002)
    k.box([-.183,2.066,-z+.061],[.361,.053,.029],walnut,.002)
  }else{
    const cx=.762,cz=-1.882
    k.prop('desk',[cx,0,cz],0,[.83,1,.899])
    k.block(cx,cz,1.656,.888)
    k.prop('stool',[cx,0,-1.08],0,1.044)
    k.block(cx,-1.08,.467,.467)
    k.prop('task',[1.41,.79,-1.989],-.357,.823)
    k.prop('books',[.111,.791,-1.946],.295,1.028)
    moviola(k,cx,cz)
    jazzPoster(k,[1.12,1.977,-z+.055],.602,0,'The Rialto','FOUR NIGHTS ONLY','#5f3220')
    jazzPoster(k,[.36,1.923,-z+.054],.619,0,'Sundays','HOME MOVIES   /   8 MM','#2a4950')
    trunk(k,x-.404,.002,.992,.659,.391,.384)
    k.block(x-.404,.992,.678,.413)
    k.prop('case',[x-.417,.389,1.039],-pi+.15,.878)
  }
  return pan
}
