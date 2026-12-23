import * as T from 'three'
import {Form,tau} from './workshop'
import {RoomKit,pi,quarter,revolved,clamp} from './room-kit'
import type {V} from './geometry'
import {day} from './world'
import {crop,ounces} from './peaches'
import {fruit} from './orchard'
import {seeded} from './terrain'

const brass=0xcbae70,pine=0x834722,green=0x235041,steel=0xb5aea0
const zero=pi*.826
const pointer=(oz:number)=>zero*(1-oz/16)

function face(g:CanvasRenderingContext2D){
  const r=seeded(1254)
  g.translate(384,384)
  const base=g.createRadialGradient(0,133,100,0,0,384)
  base.addColorStop(0,'#fff7dd');base.addColorStop(.86,'#f9f1d6');base.addColorStop(1,'#bda987')
  g.fillStyle=base;g.beginPath();g.arc(0,0,381,0,tau);g.fill();g.clip()
  for(let i=0;i<8201;i++){
    g.fillStyle=i%2?'#a457213b':'#90764b35'
    g.fillRect(r()*768-384,r()*768-384,2.2*r(),1.3*r())
  }
  g.strokeStyle='#443723';g.fillStyle='#1d3930'
  g.textAlign='center';g.textBaseline='middle'
  g.beginPath();g.arc(0,0,348,-zero-quarter,zero-quarter);g.lineWidth=3;g.stroke()
  for(let i=0;i<=128;i++){
    const t=pointer(i/4)
    g.save()
    g.rotate(-t)
    g.lineWidth=i%4===0?6:i%2===0?3:2
    g.beginPath();g.moveTo(0,-346);g.lineTo(0,i%4===0?-288:i%2===0?-310:-327);g.stroke()
    g.restore()
    if(i%8===0){
      g.fillStyle=i%32===0?'#9c3822':'#142c26'
      g.font='bold 43px Georgia'
      g.fillText(String(i/4),-Math.sin(t)*248,-Math.cos(t)*248)
    }
  }
  g.fillStyle='#a13e2c';g.font='italic bold 72px Georgia'
  g.fillText('Haight',0,127)
  g.font='bold 22px Georgia';g.fillStyle='#223a31';g.fillText('S A N   F R A N C I S C O',0,183)
  g.font='bold 33px Georgia';g.fillText('OUNCES',0,-119)
  g.font='bold 24px Georgia';g.fillText('2 LB   ×   ¼ OZ',0,-75)
  g.font='bold 22px Georgia';g.fillText('NO.  4018',0,301)
}

function balance(k:RoomKit,parent:T.Group){
  const enamel=k.finish(green,undefined,undefined,.242)
  const foot=new T.Group(),drum=new T.Group(),scale=new Form(),frame=new Form()
  foot.position.set(-.252,0,0)
  parent.add(foot)
  k.shade([0,.002,0],.785,.704,.833,foot)
  for(const x of [-1,1])for(const z of [-1,1]){
    scale.rod([x*.139,.002,z*.102],[x*.139,.035,z*.102],.026,0x231f18,13,.024)
    frame.rod([x*.139,.025,z*.102],[x*.139,.04,z*.102],.027,brass,12)
  }
  k.box([0,.061,0],[.384,.067,.312],enamel,.028,0,foot)
  k.box([0,.092,0],[.359,.019,.285],k.finish(brass,undefined,undefined,.251),.008,0,foot)
  k.box([0,.164,0],[.237,.167,.222],enamel,.036,0,foot)
  frame.rod([0,.262,0],[0,.419,0],.067,steel,28)
  drum.position.set(0,.228,.035);drum.rotation.x=-.21
  foot.add(drum)
  const bronze=new Form(),body=new Form(),red=new Form()
  body.rod([0,0,-.129],[0,0,.075],.167,green,72,.18)
  body.oval([0,0,-.122],[.168,.009,.168],green,[quarter,0,0])
  bronze.rod([0,0,.062],[0,0,.091],.181,brass,76)
  bronze.rod([0,0,.091],[0,0,.097],.181,brass,76,.169)
  bronze.rod([0,0,.097],[0,0,.085],.169,0xaf8b49,76,.166)
  bronze.rod([0,0,.093],[0,0,.105],.014,brass,22)
  bronze.oval([0,0,.105],[.014,.006,.014],brass,[quarter,0,0])
  for(const s of [-1,1]){
    bronze.oval([.085*s,0,.089],[.006,.003,.006],steel,[quarter,0,0])
    bronze.box([.085*s,0,.092],[.008,.0016,.001],0x2c241e,[0,0,.3*s])
  }
  red.rod([0,-.047,0],[0,.147,0],.0059,0xba2820,8,.0018)
  red.oval([0,-.039,0],[.009,.013,.0032],0xb01b14)
  const dial=k.mesh(red,k.porcelainPaint,drum,false)
  dial.position.z=.093;dial.rotation.z=zero
  k.decal([0,0,.088],.339,.339,face,[0,0,0],drum,768,768)
  const glass=new T.Mesh(new T.CircleGeometry(.166,72),k.own(new T.MeshStandardMaterial({
    color:0x93ab9f,roughness:.18,metalness:.16,transparent:true,opacity:.076,depthWrite:false
  })))
  k.own(glass.geometry);glass.position.z=.099;drum.add(glass)
  k.mesh(body,k.porcelainPaint,drum);k.mesh(bronze,k.detail,drum)
  const plate=new Form()
  revolved(plate,0,0,0,[[0,0],[.124,.006],[.176,.031],[.201,.062],[.202,.07],[.196,.069],[.17,.035],[.12,.013],[0,.008]],steel,66)
  plate.rod([0,-.058,0],[0,.001,0],.044,brass,19)
  const tray=k.mesh(plate,k.detail,foot)
  tray.position.y=.437
  k.mesh(frame,k.detail,foot);k.mesh(scale,k.bare,foot)
  return {tray,dial}
}

function basket(k:RoomKit,group:T.Group){
  const x=.236,z=.041
  const f=new Form(),m=new Form()
  k.box([x,.039,z],[.505,.066,.43],k.finish(0xfcce90,'oak',[.49,.37]),.009,0,group)
  k.shade([x,.002,z],.863,.756,.64,group)
  for(const s of [-1,1]){
    k.box([x+.252*s,.076,z],[.011,.143,.446],k.finish(0xcf9b66,'oak',[.31,.39]),.006,0,group)
    k.box([x,.064,z+s*.221],[.511,.121,.012],k.finish(0xe9ae73,'oak',[.43,.19]),.006,0,group)
    for(const j of [-1,1]){
      f.box([x+.235*s,.088,z+j*.204],[.022,.139,.021],pine)
      for(const v of [.032,.103])m.oval([x+.235*s,v,z+j*.228],[.0037,.0037,.0019],steel)
    }
  }
  const mulch=seeded(78418)
  for(let i=0;i<191;i++){
    const a=mulch(),b=mulch()
    const px=x+(a-.5)*.42,pz=z+(b-.5)*.343
    f.box([px,.076+mulch()*.007,pz],[.019+.04*mulch(),.002,.003+mulch()*.005],i%3===1?0xcf9957:0xffdfa1,[(mulch()-.5)*.53,a*77,.179*mulch()])
  }
  k.decal([x,.064,.27],.385,.08,g=>{
    g.fillStyle='#493222';g.font='bold 59px Georgia';g.textAlign='center'
    g.fillText('FREESTONE',512,78)
    g.font='bold 31px Georgia';g.fillText('C A L I F O R N I A     •     N O .   2',512,133)
  },[0,0,0],group,1024,177)
  k.mesh(f,k.bare,group);k.mesh(m,k.detail,group)
}

export function shopScale(k:RoomKit,x:number,y:number,z:number){
  const group=new T.Group()
  group.position.set(x,y,z);group.rotation.y=pi;k.static.add(group)
  const {tray,dial}=balance(k,group)
  basket(k,group)
  const origin:V=[x,y+.245,z+.006]
  const eye:V=[x,y+1.043,z-1.01]
  const {geo,mat}=fruit(k,'peach',48,28)
  const r=seeded(47),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const pieces=Array.from({length:6},(_,i)=>{
    const actor=new T.Group()
    const surface=mat.clone()
    k.own(surface)
    surface.color.set([0xffdfbe,0xfadac9,0xf5ddb8,0xffc18a,0xfff2db,0xfffbda][i])
    const mesh=new T.Mesh(geo,surface);mesh.castShadow=mesh.receiveShadow=true
    actor.add(mesh)
    const stem=new Form()
    stem.rod([.004,.031,0],[.002,.059,.006],.0028,0x633313,7,.0015)
    if(i%2===0){
      stem.oval([-.013,.057,.001],[.026,.0024,.011],0x466224,[.441,-.221,.273],false)
      stem.rod([-.029,.052,-.002],[.004,.061,.004],.00063,0x9aab4b,4)
    }
    k.mesh(stem,k.bare,actor)
    const shade=k.shade([0,.085,0],.186,.181,.631,group)
    group.add(actor)
    actor.rotation.set(r()*.667-.19,-1.4-r()*1.34,r()-.5,'YXZ')
    const rest=new T.Vector3(.236+((i%3)-1)*.156,.131,.041+(i<3?-.111:.111))
    actor.position.copy(rest)
    return {actor,rest,shade,from:rest.clone(),slot:-1,t:-3,roll:actor.rotation.z}
  })
  let current=-1,set=crop(0),pan:number[]=[],load=0,rate=0,last=0
  const pick=(which:number[])=>{
    pan=which
    for(const [i,p]of pieces.entries()){
      const slot=pan.indexOf(i)
      if(p.slot===slot)continue
      p.from.copy(p.actor.position)
      p.t=last
      p.slot=slot
    }
  }
  let ui:HTMLElement|undefined,camera:T.PerspectiveCamera|undefined
  const pos=new T.Vector3(),target=new T.Vector3()
  k.animation.push((t,w)=>{
    const date=day(w.now)
    if(date!==current){
      current=date;set=crop(date);pick([])
      for(const [i,{actor,rest}]of pieces.entries()){
        const s=1.09*Math.cbrt(set.weights[i]/7)
        actor.scale.setScalar(s)
        rest.y=.083+.048*s
      }
    }
    const mass=ounces(set.weights,pan)
    let delta=clamp(t-last,0,.064)
    last=t
    if(reduced){load=mass;rate=0}
    while(delta>0){
      const dt=Math.min(.008,delta)
      rate+=((mass-load)*346-rate*18.47)*dt
      load+=rate*dt
      delta-=dt
    }
    tray.position.y=.437-load*.000528
    dial.rotation.z=pointer(load)
    for(const [i,p]of pieces.entries()){
      const on=p.slot!==-1,s=p.actor.scale.x
      if(on)target.set(-.252+(p.slot-1)*.122,tray.position.y+.016+.048*s+(p.slot===1?0:.008),p.slot===1?-.046:.052)
      else target.copy(p.rest)
      const f=reduced?1:clamp((t-p.t)/.354,0,1)
      const ease=f*f*(3-2*f)
      p.actor.position.lerpVectors(p.from,target,ease)
      p.actor.position.y+=Math.sin(f*pi)*(on?.343:.289)
      p.actor.rotation.z=p.roll+(on?1:-1)*Math.sin(f*pi)*.45
      p.shade.position.set(target.x,on?tray.position.y+.017:.0845,target.z)
      p.shade.visible=f>.69
      if(!ui||!camera)continue
      const label=ui.children[i] as HTMLElement
      if(!label)continue
      pos.copy(p.actor.position)
      group.localToWorld(pos)
      pos.project(camera)
      label.style.left=(pos.x*.5+.5)*100+'%'
      label.style.top=(.5-pos.y*.5)*100+'%'
    }
  })
  k.mark('balance',origin,'Sort the fruit crates',['@peaches'],eye,3.4)
  return {
    mount(el:HTMLElement,cam:T.PerspectiveCamera){ui=el;camera=cam},
    stop(){ui=undefined;camera=undefined;pick([])},
    pick,
    layout(width:number,height:number){
      const ratio=width/height
      const frame=Math.max(1.133/ratio,height<490?1.297:1.064)
      return {zoom:Math.atan(frame*.5/1.284)*360/pi/(ratio<.87?79:61),tilt:-.66}
    }
  }
}
export type ShopScale=ReturnType<typeof shopScale>
