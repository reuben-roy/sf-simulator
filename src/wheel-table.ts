import * as T from 'three'
import {Form,tau} from './workshop'
import {enamel,object,softBox,colored,panelArt} from './tabletop'
import {seeded} from './terrain'
import {texture,type V} from './geometry'
import {coating,relief} from './furniture'
import {glazes} from './pottery'
import type {XY} from './terrain'

const green=0x386250, pale=0xffedcf,steel=0x998c77,brass=0xd29954
export function lathe(parent:T.Object3D,profile:XY[],m:T.Material,p:V=[0,0,0],n=110){
  const mesh=object(parent,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),n),m,p)
  return mesh
}
const white=0xf8edda
function slipPan(stage:T.Group,wet:T.Material){
  const spill=texture(c=>{
    const r=seeded(233141)
    c.translate(512,512)
    const wash=c.createRadialGradient(0,0,66,0,0,512)
    wash.addColorStop(0,'#be9170');wash.addColorStop(.81,'#91634e');wash.addColorStop(.986,'#8e5944')
    c.fillStyle=wash;c.fillRect(-514,-514,1029,1029)
    for(let n=0;n<520;n++){
      c.strokeStyle=n%2?'#53312019':'#ecd4b423'
      c.lineWidth=.5+r()*7
      c.beginPath();c.arc(0,0,r()*508,tau*r(),tau*r());c.stroke()
    }
    for(let i=0;i<285;i++){
      const x=r()*976-488,y=r()*976-488
      c.fillStyle=i%2?'#70402f4a':'#ddbc999c'
      c.beginPath();c.ellipse(x,y,1+r()**2*19,.75+r()**2*14,r()*tau,0,tau);c.fill()
    }
  },1024,1024)
  const base=object(stage,new T.CircleGeometry(.241,144),new T.MeshStandardMaterial({map:spill,roughness:.29,bumpMap:spill,bumpScale:.00051}),[0,-.0189,0])
  base.rotation.x=-Math.PI/2
  lathe(stage,[[.222,-.158],[.245,-.116],[.253,-.017],[.255,.011],[.253,.017],[.249,.019],[.238,.018],[.235,.016],[.234,.012],[.229,-.034],[.01,-.049]],enamel(white,.491))
  lathe(stage,[[.251,-.067],[.258,-.063],[.256,-.015],[.254,-.01]],enamel(green))
  const f=new Form(),r=seeded(1425)
  for(let i=0;i<250;i++){
    const a=r()*tau,d=.169+r()*.058,q=.00072+.00982*r()**3
    const over=r()<.33
    const u=over?.232:d,v=over?-.021+r()*.036:-.0196
    f.oval([u*Math.cos(a),v,u*Math.sin(a)],[q*1.64,q*.61,q],i%3?0xb47c59:0x996549,undefined,false)
  }
  stage.add(f.mesh(wet))
}

function wheelHead(spin:T.Group){
  const top=texture(c=>{
    const r=seeded(72338)
    c.translate(512,512)
    c.fillStyle='#9e8978';c.fillRect(-514,-514,1030,1030)
    for(let i=0;i<1351;i++){
      c.strokeStyle=i%3===1?'#3d302822':'#ffeecc27'
      c.lineWidth=.71+r()*1.47
      c.beginPath();c.arc(0,0,r()*516,r()*tau,r()*tau);c.stroke()
    }
    for(let i=1;i<11;i++){
      c.lineWidth=3;c.strokeStyle='#5a4740'
      c.beginPath();c.arc(0,0,i*47,0,tau);c.stroke()
      c.strokeStyle='#ddd6cb';c.lineWidth=1.8
      c.beginPath();c.arc(0,0,i*47+2.71,0,tau);c.stroke()
    }
    for(let i=0;i<440;i++){
      c.lineWidth=.7+r()**2*23
      c.strokeStyle=i%3?'#b8764957':'#d6a7825c'
      c.beginPath();c.arc(0,0,114+r()**2*311,r()*tau,r()*tau);c.stroke()
    }
    for(let i=0;i<715;i++){
      const x=r()*1024-512,y=r()*1024-512
      c.fillStyle=i%2?'#653c266e':'#d0a27a73'
      c.beginPath();c.ellipse(x,y,r()*5,r()**3*5,r()*tau,0,tau);c.fill()
    }
    c.fillStyle='#4e443e';c.font='bold 24px Arial';c.textAlign='center'
    for(let a=0;a<2;a++){
      c.fillText('D O G P A T C H',0,446);c.rotate(Math.PI)
    }
  },1024,1024)
  const turn=object(spin,new T.CircleGeometry(.164,136),new T.MeshStandardMaterial({map:top,metalness:.429,roughness:.411,bumpMap:top,bumpScale:.000394}),[0,-.0001,0])
  turn.rotation.x=-Math.PI*.5
  const alum=enamel(0xc3b6a8,.361,.82)
  lathe(spin,[[.127,-.06],[.131,-.024],[.159,-.021],[.164,-.015],[.165,-.004],[.164,-.0006],[.155,-.00036]],alum)
  for(const s of [-1,1]){
    object(spin,new T.CylinderGeometry(.00565,.0062,.0036,12),alum,[s*.151,0,0])
    object(spin,new T.CylinderGeometry(.00282,.00282,.001,6),enamel(0x453731),[s*.151,.00189,0])
  }
}

function pipework(group:T.Group){
  const chrome=colored(.341,.729),f=new Form()
  const dark=0x2a3834
  f.rod([-.313,-.018,-.26],[-.313,.293,-.26],.027,steel,19)
  for(const y of [-.021,.127,.164,.283])f.rod([-.313,y,-.26],[-.313,y+.013,-.26],.031,brass,20)
  f.rod([-.313,.276,-.26],[-.152,.411,-.057],.014,dark,12)
  f.rod([-.313,.314,-.26],[-.152,.449,-.057],.014,dark,12)
  f.rod([-.152,.387,-.057],[-.152,.476,-.057],.018,brass,16)
  lathe(group,[[.14,0],[.137,.012],[.072,.075],[.053,.106],[.047,.154],[.018,.164]],enamel(green,.41),[-.152,.377,-.057])
  object(group,new T.SphereGeometry(.047,23,14),new T.MeshBasicMaterial({color:0xffebb1}),[-.152,.391,-.057],false)
  const glow=new T.PointLight(0xffd494,.122,.803)
  glow.position.set(-.152,.354,-.057)
  group.add(glow)
  for(let i=0;i<6;i++){
    const x=-.162+i*.063
    f.rod([x,.157,-.511],[x,.237,-.52],.0026,brass,7)
    f.rod([x,.224,-.52],[x,.224,-.53],.007,brass)
    const swatch=new T.Group()
    swatch.position.set(x,.159+Math.sin(i*3)*.008,-.522)
    swatch.rotation.z=Math.sin(i*7.4)*.081
    group.add(swatch)
    softBox(swatch,[0,0,0],[.053,.09,.01],enamel(0xb37951),.003)
    const tint=enamel(glazes[(i+1)%4].base,.148)
    softBox(swatch,[0,-.012,.002],[.053,.058,.012],tint,.003)
    for(let n=0;n<3;n++){
      const x=(n-1)*.01
      softBox(swatch,[x,-.015,.008],[.005,.038,.003],tint,.001)
    }
  }
  group.add(f.mesh(chrome))
}

function jar(group:T.Group,x:number,y:number,z:number,color:number,tall:number,brushes=false){
  const mug=new T.Group()
  group.add(mug);mug.position.set(x,y,z)
  const hue=enamel(color,.289)
  lathe(mug,[[0,0],[.045,.002],[.052,.011],[.055,tall-.042],[.049,tall-.015],[.052,tall-.006],[.051,tall],[.047,tall],[.044,tall-.006],[.045,.018],[0,.018]],hue)
  const trim=enamel(pale)
  lathe(mug,[[.052,tall-.052],[.056,tall-.05],[.056,tall-.044],[.054,tall-.041]],trim)
  if(!brushes){
    object(mug,new T.CylinderGeometry(.047,.046,.009,40),enamel(0xad7b54,.103),[0,tall-.022,0])
    return
  }
  const f=new Form(),r=seeded(42421)
  for(let i=0;i<16;i++){
    const a=tau*r(),h=tall+.051+r()*.108
    const p=(v:number):V=>[Math.sin(a)*v*.185,v,Math.cos(a)*v*.21]
    const hr=.0045+r()*.003
    f.rod(p(.028),p(h),hr,[green,0x553324,pale,0xe0a02c][i%4],9,hr*.71)
    if(i%3===0){
      f.rod(p(h),p(h+.028),.005,steel,9,.008)
      f.rod(p(h+.028),p(h+.049),.0078,0x533019,9,.003)
    }else f.rod(p(h),p(h+.035),hr*.51,0xd5a96d,8,.001)
  }
  mug.add(f.mesh(colored(.74,.08)))
}

function tools(group:T.Group){
  const f=new Form()
  const oak=0x965935,r=seeded(74419)
  for(let i=0;i<3;i++){
    const x=-.277-i*.044
    f.rod([x,-.014,-.041],[x-.048,-.014,.133],.009,oak,14,.013)
    f.rod([x,-.014,-.041],[x+.0034,-.014,-.055],.009,brass,16,.008)
    if(i===0){
      f.rod([x+.0034,-.014,-.055],[x+.018,-.014,-.126],.00127,steel,7,.00051)
    }else{
      f.line(23,t=>[x+.0034+Math.sin(t*tau)*.016+.01*Math.sin(Math.PI*t),-.014,-.055-.047*Math.sin(t*Math.PI)],.00143,steel,7)
    }
  }
  for(let i=0;i<112;i++){
    const x=r()-.5,z=.521*r()-.454
    if(Math.hypot(x,z)<.257)continue
    const radius=.0007+.009*r()**2
    f.oval([x,-.0229,z],[radius,.0008,radius*.75],i%2?0xac785b:0xcc9973,undefined,false)
  }
  group.add(f.mesh(colored(.63,.074)))
  const sponge=texture(c=>{
    const r=seeded(13735)
    c.fillStyle='#c3954c';c.fillRect(0,0,512,256)
    for(let i=0;i<9374;i++){
      c.fillStyle=i%3?'#452a1068':'#f4d7967a'
      c.beginPath();c.arc(r()*512,r()*256,r()**3*4,0,tau);c.fill()
    }
  },512,256)
  const s=object(group,new T.SphereGeometry(1,41,27),new T.MeshStandardMaterial({map:sponge,bumpMap:sponge,bumpScale:.003,roughness:.64}),[.229,.001,-.188])
  s.scale.set(.066,.025,.051)
}

export function wheelTable(group:T.Group,done:()=>boolean){
  const top=enamel(0xab7749,.79,.033)
  coating('oak').then(([oak,h])=>{
    if(done())return
    top.map=oak.clone();top.map.repeat.set(1,.57)
    const normal=h.clone();normal.repeat.set(1,.57)
    relief(top,normal);top.needsUpdate=true
  })
  softBox(group,[0,-.054,-.144],[1.46,.061,.766],top,.012)
  softBox(group,[0,.165,-.572],[1.84,.54,.049],top,.008)
  softBox(group,[0,.287,-.484],[1.84,.026,.162],top,.006)
  softBox(group,[0,.055,-.488],[1.01,.021,.103],top,.003)
  for(let k=0;k<9;k++)jar(group,-.593+k*.147,.302,-.47,[0x80331c,green,0x2c4540,pale][k%4],.116+(k%3)*.047)
  for(const j of [-1,1]){
    jar(group,j*.188,-.023,-.317,j<0?0x395850:0xbe6039,j<0?.112:.141,j>0)
    jar(group,j*.409,-.023,-.117,j<0?0xd79344:pale,.119,j<0)
  }
  jar(group,.016,-.023,-.352,0xe7e4d6,.079)
  pipework(group)
  tools(group)
  const slab=panelArt(1024,512,c=>{
    const r=seeded(1259)
    c.fillStyle='#f4e2c7';c.fillRect(0,0,1024,512)
    c.font='bold 61px Georgia';c.fillStyle='#4b372b';c.fillText('SECTION    /    04',66,94)
    c.lineWidth=5;c.strokeStyle='#9c613f'
    for(let i=0;i<4;i++){
      const x=i*241+141
      c.beginPath();c.moveTo(x-37,371);c.bezierCurveTo(x-143,326,x-56,259,x-82,173);c.lineTo(x+76,173)
      c.bezierCurveTo(x+62,262,x+132,359,x+39,371);c.closePath();c.stroke()
      c.beginPath();c.ellipse(x-4,175,79,17,0,0,tau);c.stroke()
      c.fillRect(x-47,373,89,14)
    }
    for(let i=0;i<1000;i++){c.fillStyle='#812a181f';c.fillRect(1002*r(),501*r(),12*r(),.31)}
  })
  const sketch=object(group,new T.PlaneGeometry(.206,.103),slab,[-.314,-.022,-.175])
  sketch.rotation.set(-Math.PI*.5,0,-1.013)
  const wet=colored(.433,.01)
  slipPan(group,wet)
  const head=new T.Group()
  group.add(head)
  wheelHead(head)
  return head
}
