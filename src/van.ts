import * as T from 'three'
import {RoomKit,quarter,pi,revolved,cup} from './room-kit'
import {Form,tau} from './workshop'
import {skyline} from './room-shell'
import {duvet} from './living'
import {bytes,inflate,sculptures} from './pack'
import {seeded} from './terrain'
import {player} from './world'
import type {V} from './geometry'

const steel=0xb6b7b2, dark=0x201f20, gold=0xc29859
export function trunk(k:RoomKit,x:number,y:number,z:number,width:number,h:number,d:number){
  const m=k.hardware,f=k.carpentry
  const a=width*.5-.01,b=d*.5-.01
  k.box([x,y+h/2,z],[width-.013,h-.012,d-.013],k.finish(0x29292b,'cloth',[1,.7]),.023)
  for(const side of [-1,1]){
    for(const v of [y+.015,y+h*.724,y+h*.753,y+h-.019]){
      m.box([x,v,z+side*b],[width,.018,.022],steel)
      m.box([x+side*a,v,z],[.023,.018,d],steel)
    }
    for(const i of [-1,1]){
      m.box([x+side*a,y+h/2,z+i*b],[.026,h,.026],steel)
      for(const v of [y+.024,y+h-.031])m.oval([x+side*a,v,z+i*b],[.032,.026,.032],steel,undefined,false)
    }
    for(const i of [-1,1]){
      const u=x+i*a*.68
      const v=y+h*.71
      m.box([u,v,z+side*(b+.016)],[.071,.093,.011],0x888783)
      m.box([u,v+.005,z+side*(b+.022)],[.056,.077,.003],0x4b4d4a)
      m.box([u,v+.005,z+side*(b+.025)],[.029,.056,.016],steel)
    }
    f.box([x,y+h*.384,z+side*(b+.014)],[.167,.093,.018],dark)
    m.box([x,y+h*.387,z+side*(b+.031)],[.102,.017,.017],steel)
    for(const i of [-1,1]){
      m.box([x+i*.064,y+h*.381,z+side*(b+.027)],[.026,.074,.024],0x999c95)
    }
  }
  k.shade([x,y+.006,z],width*1.66,d*1.78,.88)
}
export function drum(k:RoomKit,x:number,y:number,z:number,r=.181,red=0x903020){
  const h=.146,s=new Form(),a=new Form()
  revolved(s,x,y,z,[[0,.012],[r,.012],[r,h-.011],[0,h-.011]],red,64)
  for(const t of [y,y+h-.021]){
    revolved(a,x,t,z,[[r-.012,.003],[r+.006,.003],[r+.006,.01],[r+.001,.022],[r-.004,.022],[r-.004,.018],[r-.001,.01],[r-.004,.003]],steel,72)
  }
  revolved(s,x,y+h-.008,z,[[.001,0],[r-.002,0]],0xe6e0cf,76)
  for(let i=0;i<10;i++){
    const t=i*tau*.1
    const b=x+(r+.007)*Math.cos(t),d=z+(r+.007)*Math.sin(t)
    a.rod([b,y,d],[b,y+h+.004,d],.0046,steel,6)
    a.rod([b,y+.035,d],[b,y+h-.035,d],.009,0x9d9891,8)
    a.rod([b,y+h,d],[b,y+h+.008,d],.0087,steel,6)
    a.box([b,y+.069,d],[.026,.039,.018],steel,[0,-t,0])
  }
  k.mesh(s,k.porcelainPaint)
  k.mesh(a,k.detail)
  k.shade([x,y+.001,z],r*3.4,r*3.4,.84)
  k.decal([x,y+h-.006,z],r*1.68,r*1.68,c=>{
    const shade=c.createRadialGradient(261,260,0,260,260,205)
    shade.addColorStop(0,'#463d3144');shade.addColorStop(1,'#7c726900')
    c.fillStyle=shade;c.fillRect(0,0,512,512)
    c.fillStyle='#433b304f'
    for(let i=0;i<290;i++){
      const theta=k.entropy()*tau
      const s=Math.pow(k.entropy(),1.46)*185
      c.beginPath()
      c.arc(256+s*Math.sin(theta),251+s*Math.cos(theta),1+k.entropy()*3,0,tau);c.fill()
    }
    c.font='bold italic 32px Georgia';c.fillStyle='#363135';c.textAlign='center';c.fillText('District',258,58)
    c.fillRect(196,66,122,2)
  },[-quarter,0,0])
}
export function sticks(k:RoomKit,x:number,y:number,z:number){
  const batons=new Form(),fresh=new Form()
  for(const i of [-1,1]){
    const end:V=[x+.147,y+.018,z-.106+i*.024]
    const a:V=[x-.149,y+.01,z+.094+i*.02]
    batons.path([a,[x+.088,y+.016,z-.066+i*.024]],.0073,0xc7925d,10)
    batons.path([[x+.088,y+.016,z-.066+i*.024],end],.0073,0xe0b076,10,.004)
    batons.oval(end,[.006,.006,.006],0xdbad74,undefined,false)
    for(let j=0;j<10;j++){
      const u=(c:number):V=>[a[0]+c,y+.01+c*.025,a[2]-c*.67]
      const b=.004+j*.009
      batons.rod(u(b),u(b+.008),.0078,0x485159)
      fresh.rod(u(b),u(b+.008),.009,0xf6f1d8)
    }
  }
  const idle=k.mesh(batons)
  const wrap=k.mesh(fresh)
  const arms=[-1,1].map(s=>{
    const tip=new Form(),shaft=new Form(),fingers=new Form()
    shaft.rod([0,0,.091],[0,0,-.221],.0079,0xb57f4e,10,.006)
    tip.rod([0,0,-.22],[0,0,-.303],.0062,0xc99868,10,.0032)
    tip.oval([0,0,-.305],[.006,.006,.009],0xdaa572)
    for(let i=0;i<12;i++)shaft.rod([0,0,.063-.009*i],[0,0,.071-.009*i],.00872,0x323334,9)
    fingers.oval([-.009*s,.0218,-.0345],[.0084,.002,.0103],0xcf9377,[-.156,0,s*.172])
    fingers.rod([s*.074,.001,.132],[s*.241,-.038,.437],.048,0x252931,31,.084)
    for(let i=0;i<3;i++){
      const v=i*.012
      fingers.rod([s*(.061+v*.484),.002,.094+v],[s*(.066+v*.484),.002,.104+v],.037,i===1?0xbe8a4d:0x211f1c,30,.037)
    }
    const joint=new T.Group()
    k.static.add(joint)
    k.mesh(tip,k.bare,joint)
    k.mesh(shaft,k.bare,joint)
    k.mesh(fingers,k.bare,joint)
    return {joint,sign:s,when:-1,rim:false}
  })
  k.setups.push(bytes('hands.bin').then(inflate).then(buffer=>{
    if(k.aborted)return
    const {pos,geometry}=sculptures(buffer)()
    const g=k.own(geometry)
    const color=new T.Color(0x955a40)
    const warm=new T.Color(0xb87152)
    const colors=new Float32Array(pos.length)
    const noise=seeded(9418)
    for(let i=0;i<pos.length;i+=3){
      const tone=.91+.147*noise()
      const blend=Math.max(0,Math.min(1,(.045-pos[i+2])*7+(.031-pos[i])*9))
      color.clone().lerp(warm,blend).multiplyScalar(tone).toArray(colors,i)
    }
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    for(const arm of arms){
      const model=new T.Mesh(g,k.bare)
      model.scale.x=arm.sign
      model.castShadow=model.receiveShadow=true
      arm.joint.add(model)
    }
  }))
  const skin=new T.Plane(new T.Vector3(0,1,0),-y)
  const p=new T.Vector3()
  const drumPad=(ray:T.Raycaster)=>{
    if(!ray.ray.intersectPlane(skin,p))return
    const r=Math.hypot(p.x-x,p.z-z)
    if(r<.205)return r<.142?1:2
  }
  let at=0,last=0
  k.pad.drums=drumPad
  k.trigger.drums=(n)=>{
    last=n===3?1:n===2?0:1-last
    arms[last].when=at
    arms[last].rim=n>=2
  }
  k.animation.push((t,w)=>{
    at=t
    idle.visible=k.performing!=='drums'&&!k.band
    wrap.visible=idle.visible&&player(w).marks.item!==undefined
    for(const {joint,sign:s,when,rim} of arms){
      joint.visible=k.performing==='drums'
      if(!joint.visible)continue
      const age=t-when
      const hit=Math.exp(-Math.max(0,age-.031)*14)
      const a=-.364+s*(rim?.312:.546)
      const lift=.081-.017*hit+.004*Math.cos(3*t+s)
      const tilt=.022-.205*hit
      const side=rim?.169:.0475
      joint.rotation.set(tilt,a,0,'YXZ')
      joint.position.set(x+.305*Math.sin(a)+s*side*.934,y+lift,z+.305*Math.cos(a)+s*side*.356)
    }
  })
}
function lining(k:RoomKit){
  const x=k.halfWidth,z=k.length,f=k.carpentry,m=k.hardware,h=k.ceiling
  skyline(k)
  const ash=k.finish(0xbdb197,'ash',[2,.87])
  const cream=k.finish(0xdbdfd3,undefined,[1,1],.42)
  k.box([0,-.061,0],[x*2+.11,.116,z*2+.04],k.finish(0x978167,'shabby',[1.7,2.8]),0)
  k.box([0,h+.023,0],[x*2+.11,.047,z*2+.04],cream,0)
  for(const s of [-1,1]){
    k.box([x*s,.374,0],[.055,.761,z*2],ash,.004)
    k.box([x*s,1.496,0],[.055,h-1.331,z*2],cream,.018)
    k.box([x*s,.866,-1.151],[.062,1.12,.69],cream)
    k.box([x*s,.866,1.273],[.062,1.12,.561],cream)
    for(const v of [.759,1.323]){
      f.box([s*(x-.027),v,.101],[.056,.04,1.846],dark)
      m.box([s*(x-.046),v+.007,.101],[.029,.014,1.846],steel)
    }
    for(const v of [-.81,.03,.993])f.box([s*(x-.029),1.055,v],[.063,.59,.049],dark)
    for(const v of [-1.193,-.683,.003,.889,1.308]){
      f.box([0,h-.039,v],[2*x-.11,.074,.084],0xc6c6b8)
      f.rod([s*(x-.189),h-.03,v],[s*(x-.024),h-.291,v],.048,0xc5c9bd)
    }
    k.box([s*x*.5,.852,z],[x-.01,1.685,.078],cream,.026)
    k.box([s*x*.5,1.064,z-.048],[.743,.618,.028],dark,.036)
    k.box([s*x*.5,1.064,z-.068],[.669,.556,.024],0x3d4e58,.042)
    k.box([s*x*.5,.364,z-.058],[.763,.578,.042],ash,.015)
    for(const t of [.159,.373,.61,1.475])m.oval([s*.82,t,z-.064],[.014,.014,.009],steel,undefined,false)
    m.box([s*.694,.589,z-.094],[.047,.047,.041],0x707673)
    m.box([s*.694,.625,z-.116],[.147,.021,.027],steel)
    k.box([s*.66,.222,.253],[.462,.438,.763],cream,.051)
    k.block(s*.712,.253,.374,.763)
    k.box([s*.658,.86,-z],[.58,h,.107],cream,.024)
    for(let i=0;i<4;i++)f.box([s*(.47+i*.121),.82,-z+.071],[.048,1.51,.057],0xc6c8bf)
    k.box([s*.357,1.047,-z+.028],[.132,1.184,.159],dark,.049)
  }
  k.box([0,.84,-z-.062],[.872,1.69,.134],0x29313a)
  const drapes=new Form()
  drapes.grid(128,22,(u,v)=>[(u-.5)*.846,.138+v*1.457+.007*Math.sin(u*30),-z+.015+.054*Math.sin(u*13*pi+.53*v)+.008*Math.sin(v*10)],0xffffff)
  k.mesh(drapes,k.finish(0x907e60,'cloth',[1,2]))
  m.rod([-.49,1.59,-z+.085],[.49,1.59,-z+.085],.013,steel)
  for(let j=0;j<9;j++)m.line(13,u=>[(j-4)*.082+Math.cos(u*tau)*.012,1.593+.029*Math.sin(u*tau),-z+.05+.031*Math.cos(u*tau)],.003,steel)
  const glow=k.own(new T.MeshBasicMaterial({color:0xffdb98}))
  for(const v of [-.943,.455]){
    f.box([0,h-.039,v],[.33,.069,.135],dark)
    k.box([0,h-.074,v],[.293,.029,.113],glow,.013).castShadow=false
  }
  let prev:V=[-.789,1.54,-1.45]
  for(let i=1;i<=14;i++){
    const u=i/14
    const n:V=[-.786,1.551-.1*Math.abs(Math.sin(u*2*pi)),-1.45+2.84*u]
    f.rod(prev,n,.0039,dark)
    if(i%2){
      f.rod(n,[n[0],n[1]-.049,n[2]],.004,dark)
      f.rod([n[0],n[1]-.039,n[2]],[n[0],n[1]-.056,n[2]],.011,dark)
      k.lightbulbs.oval([n[0],n[1]-.071,n[2]],[.019,.023,.019],[0xffc565,1.2],undefined,false)
    }
    prev=n
  }
}
export function van(k:RoomKit){
  k.halfWidth=.941;k.length=1.524;k.ceiling=1.681
  k.start={x:.115,y:1.136,z:1.166,yaw:.046,tilt:-.27}
  lining(k)
  const x=-.554,z=.124
  const wood=k.finish(0xaea185,'oak',[2,.88])
  k.box([x,.243,z],[.696,.246,2.103],wood)
  k.block(x,z,.72,2.11)
  k.shade([x,.004,z],1.338,3.42,.84)
  duvet(k,x,z,.637,2.076,0x718591)
  for(const v of [-.577,.063,.829]){
    k.box([x+.357,.218,v],[.028,.219,.541],wood,.006)
    k.hardware.rod([x+.395,.243,v-.072],[x+.395,.243,v+.072],.011,gold,8)
    for(const i of [-1,1])k.hardware.rod([x+.36,.243,v+i*.066],[x+.397,.243,v+i*.066],.009,gold,7)
  }
  trunk(k,.597,0,-1.111,.49,.569,.563)
  drum(k,.59,.583,-1.092)
  sticks(k,.595,.727,-1.092)
  k.block(.603,-1.122,.535,.597)
  k.prop('case',[-.538,.006,-1.274],.13,.871,.69)
  k.prop('books',[-.43,.005,-1.07],-.25,.841)
  k.block(-.53,-1.227,.732,.461)
  k.prop('alarm',[-.513,.483,1.332],pi,.733)
  k.box([-.562,.233,1.322],[.585,.491,.186],wood,.014)
  k.box([.682,.498,.129],[.421,.11,1.13],wood,.022)
  k.box([.766,.246,.617],[.18,.451,.146],wood,.009)
  k.block(.704,.154,.46,1.155)
  k.prop('plant',[.794,.555,-.319],.082,.662)
  k.prop('kettle',[.706,.557,.204],quarter,.61)
  cup(k,.626,.557,-.08,0x36555c,-1.21)
  k.prop('pastry',[.687,.556,.486],-.24,.77)
  k.prop('apple',[.677,.558,.608],-.36,.783)
  k.decal([.512,1.079,-1.405],.281,.375,c=>{
    c.fillStyle='#ffeed0';c.fillRect(0,0,480,640)
    c.fillStyle='#a43a2b';c.fillRect(16,16,448,608)
    c.fillStyle='#f8e1bc';c.font='bold 43px Georgia';c.fillText('THE LATE SET',42,97,387)
    c.font='bold 27px Arial';c.fillText('SATURDAY    /    8 PM',42,567)
    c.strokeStyle='#eeddbf';c.lineWidth=6
    for(let i=0;i<14;i++){c.beginPath();c.arc(521,378,120+22*i,0,tau);c.stroke()}
    c.font='bold 21px Arial';c.fillText('MISSION      +      24TH STREET',41,606)
  },[0,0,-.043],k.static,480,640)
  k.carpentry.box([.51,1.262,-1.398],[.087,.027,.002],0xd5cca9)
  k.mark('seat',[0,1.262,-1.402],'Get behind the wheel',['@drive'])
  k.mark('drum',[.58,.728,-1.071],'Play the drums',['@drums'],[.381,1.172,-.509])
  k.mark('practice',[.566,.524,-.774],'Flight case',['practice'],[.352,.982,-.579])
  k.mark('sticks',[.734,.776,-1.149],'Drumsticks',['item'],[.478,1.012,-.634])
  k.mark('bunk',[-.538,.655,.006],'Sleeping pad',['sleep','eight','rest'],[.142,1.096,.46])
  k.mark('tea',[.648,.626,-.058],'Enamel mug',['breakfast','eat','meal'],[.151,1.01,.183])
  k.mark('case',[-.566,.436,-1.273],'Gig bag',['routine','room','odd','lead'],[-.143,1.119,-.648])
  k.mark('exit',[.615,.723,1.361],'Back doors',['@exit'])
}
