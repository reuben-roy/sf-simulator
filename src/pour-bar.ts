import * as T from 'three'
import {RoomKit,revolved,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import {sculptedHands} from './hands'
import {sleeve} from './wardrobe'
import {crema,pourFrom,example,wet} from './milk'
import type {Mark} from './postcard'
import type {V} from './geometry'

const silver=0xd0cbbd,brass=0xb38345,red=0xab3925,vanilla=0xfff0d8
const size=256,radius=.0762
const h=.088
const tilt=-1.22,distance=.467
function jug(k:RoomKit){
  const root=new T.Group(),cup=new T.Group(),arm=new T.Group(),body=new Form()
  root.add(arm,cup)
  const shell=new Form()
  const lip=(t:number,y:number,r:number):V=>{
    const a=t*tau
    const beak=Math.pow(.5+.5*Math.cos(a),47)
    return [.062-r*Math.cos(a)-.015*beak*Math.pow(Math.max(0,1+y/.106),4),y,r*Math.sin(a)]
  }
  const profile=[[0,-.11],[.033,-.111],[.047,-.11],[.05,-.107],[.05,-.096],[.045,-.047],[.045,-.023],[.046,-.005],[.047,-.001],[.047,.001],[.045,.001],[.044,-.002],[.043,-.048],[.046,-.104],[0,-.106]]
  shell.grid(82,profile.length-1,(t,v)=>{
    const [r,y]=profile[Math.round(v*(profile.length-1))]
    return lip(t,y,r)
  },silver)
  const handle:V[]=[[.102,-.012,0],[.122,-.011,0],[.13,-.014,0],[.133,-.026,0],[.134,-.078,0],[.13,-.087,0],[.106,-.094,0]]
  shell.path(handle,.006,silver,11)
  for(const y of [-.012,-.094])shell.rod([.105,y,0],[.112,y,0],.011,silver,16)
  const steel=k.own(new T.MeshStandardMaterial({color:silver,roughness:.239,metalness:.873,side:T.DoubleSide,envMapIntensity:2.63}))
  k.mesh(shell,steel,cup)
  const fill=new Form()
  fill.grid(76,1,(t,w)=>[.062-.043*w*Math.cos(t*tau),-.032,.043*w*Math.sin(t*tau)],vanilla)
  const foam=k.mesh(fill,k.porcelainPaint,cup,false)
  const coords=foam.geometry.getAttribute('position')
  function level(pitch:number,flow:number){
    const slope=Math.tan(pitch)
    // Gravity keeps the free surface level as the pitcher tips forward.
    const drop=.032*(1-flow)+.0013
    for(let i=0;i<=76;i++){
      const a=tau*i/76
      let x=.062-.043*Math.cos(a),radius=.043
      for(let j=0;j<5;j++){
        const y=-x*slope-drop
        radius=.043+.003*Math.max(0,(-y-.043)/.061)
        x=.062-radius*Math.cos(a)-.0167*Math.pow(.5+.5*Math.cos(a),47)*Math.pow(Math.max(0,1+y/.106),4)
      }
      coords.setXYZ(i,.062,-.062*slope-drop,0)
      coords.setXYZ(i+77,x,-Math.min(.104,x*slope+drop),radius*Math.sin(a))
    }
    coords.needsUpdate=true
    foam.geometry.computeVertexNormals()
  }
  const milk=k.own(new T.CylinderGeometry(.0043,.00283,1,14,5))
  const stream=new T.Mesh(milk,k.finish(0xffefcc,undefined,[1,1],.3))
  root.add(stream)
  sculptedHands(k,'pour-hand.bin',[arm])
  const cloth=sleeve(k.world.lead)
  body.oval([.116,-.0018,.004],[.0061,.002,.0067],new T.Color(cloth.tone).lerp(new T.Color(0xffc6a9),.285).getHex(),[.56,-.478,.15])
  body.rod([.188,-.081,.027],[.429,-.27,.233],.041,cloth.cloth,29,.082)
  for(let i=0;i<4;i++){
    const t=i*.004
    body.rod([.187+t,-.082-t,.026+t],[.191+t,-.086-t,.03+t],.042+t*.245,i===2?0xab957e:cloth.cloth,29)
  }
  k.mesh(body,k.bare,arm)
  let pressure=0
  return {root,pose(down:boolean,high:boolean,dt:number){
    pressure+=((down?1:0)-pressure)*(1-Math.exp(-dt*31))
    const pitch=.211+.587*pressure+(high?.018:0)
    level(pitch,pressure)
    cup.rotation.z=arm.rotation.z=pitch
    cup.rotation.y=arm.rotation.y=-.347
    const lift=(high?.096:.061)-pressure*(high?.009:.021)
    arm.position.y=cup.position.y=lift
    stream.visible=pressure>.037
    const d=high?.51:1
    stream.scale.set(pressure*d,lift+.004,pressure*d)
    stream.position.y=lift*.5
  }}
}

function skewer(k:RoomKit){
  const tip=new Form(),root=new T.Group()
  const p=(q:number):V=>[.615*q,.251*q,.747*q]
  tip.rod(p(0),p(.177),.00072,brass,8,.0027)
  tip.rod(p(.076),p(.183),.0047,0x68351d,11,.0039)
  for(const t of [.077,.085,.175])tip.rod(p(t),p(t+.003),.005,brass,16)
  tip.rod([.132,-.062,.101],[.261,-.199,.287],.035,sleeve(k.world.lead).cloth,24,.072)
  k.mesh(tip,k.bare,root)
  sculptedHands(k,'brush-hand.bin',[root])
  root.rotation.z=.611
  root.rotation.y=.413
  return root
}

export function coffeeBar(k:RoomKit,x:number,y:number,z:number){
  const origin:V=[x,y+h,z]
  const eye:V=[x,y+h-Math.sin(tilt)*distance,z-Math.cos(tilt)*distance]
  const root=new T.Group()
  k.static.add(root)
  root.position.set(x,y,z)
  root.rotation.y=pi
  const cake=k.carpentry
  const china=new Form(),metal=new Form()
  revolved(china,0,0,0,[[.001,.001],[.069,.001],[.123,.016],[.126,.023],[.122,.027],[.088,.016],[.07,.009],[.001,.009]],vanilla,64)
  revolved(china,0,0,0,[[.12,.024],[.121,.026],[.119,.026],[.119,.024]],red,64)
  revolved(china,0,.009,0,[[.001,0],[.036,0],[.041,.006],[.051,.016],[.065,.026],[.077,.047],[.081,.073],[.081,.083],[.079,.086],[.077,.086],[.075,.082],[.075,.072],[.062,.04],[.025,.018],[.001,.013]],vanilla,74)
  revolved(china,0,.009,0,[[.041,.006],[.052,.015],[.066,.027],[.078,.046],[.0815,.071],[.0817,.079]],0x2f675e,74)
  china.line(36,u=>{
    const r=.075+.043*Math.sin(u*pi)-.012*u
    return [-r,.055+.015*Math.cos(u*pi),.029*Math.sin(u*tau)]
  },.008,0x326558,13)
  k.mesh(china,k.porcelainPaint,root)
  k.shade([0,.002,0],.364,.367,.868,root)
  metal.oval([.093,.026,-.059],[.014,.0041,.021],silver,[.056,-.21,.06])
  metal.path([[.094,.026,-.052],[.093,.014,-.011],[.087,.02,.056],[.083,.037,.122]],.0043,brass,9,.0052)
  k.mesh(metal,k.detail,root)
  const r=k.entropy
  for(let i=0;i<13;i++){
    const a=x+.156+r()*.072,b=z+.129+r()*.073
    const ang=r()*pi
    cake.oval([a,y+.004,b],[.005,.0037,.007],i%2?0x543022:0x482b16,[0,ang,0],false)
    cake.box([a,y+.0074,b],[.00095,.00064,.009],0x321509,[0,ang,0])
    k.shade([a,y+.001,b],.031,.025,.891)
  }
  k.prop('board',[x+.372,y,z-.003],.199,.68)
  k.prop('pastry',[x+.352,y+.026,z+.002],-.155,.798)
  const pixels=new Uint8Array(size*size*4)
  k.box([x-.226,y+.001,z+.041],[.148,.002,.191],k.finish(0xfff5ce,'cloth'),.0004,-.167)
  k.decal([x-.208,y+.0023,z+.07],.086,.041,g=>{
    g.fillStyle='#366152';g.font='italic bold 89px Georgia';g.textAlign='center'
    g.fillText('The Coffee',256,107,467);g.fillText('Window',256,191,446)
  },[-quarter,pi-.167,0],k.static,512,248)
  const map=k.own(new T.DataTexture(pixels,size,size,T.RGBAFormat))
  map.flipY=true
  map.colorSpace=T.SRGBColorSpace
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
  map.anisotropy=4
  const fluid=k.own(new T.MeshStandardMaterial({map,roughness:.42,metalness:.013,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.114}))
  const drink=new T.Mesh(k.own(new T.CircleGeometry(radius,84)),fluid)
  drink.rotation.x=-quarter
  drink.position.y=h
  drink.receiveShadow=true
  root.add(drink)
  const air=crema(size)
  function show(line:Mark[]){
    pixels.set(air.render(line));map.needsUpdate=true
  }
  let version=''
  function refresh(){
    const code=k.world.flags['latte'+k.world.lead]??''
    show(code?pourFrom(code):example(1))
    version=code
  }
  refresh()
  const pot=jug(k),tip=skewer(k)
  root.add(pot.root,tip)
  const picker=new T.Raycaster()
  const uv=new T.Vector2()
  let active=false,moving=false,tool=0,px=.684,py=.512,last=0
  k.animation.push((time,w)=>{
    const dt=Math.min(.12,time-last)
    last=time
    const code=w.flags['latte'+w.lead]??''
    if(!active&&code!==version){
      show(code?pourFrom(code):example(1))
      version=code
    }
    const mix=1-Math.exp(-dt*27)
    for(const part of [pot.root,tip]){
      const targetX=active?2*radius*(px-.5):.225,targetZ=active?2*radius*(py-.5):-.107
      part.position.x+=(targetX-part.position.x)*mix
      part.position.z+=(targetZ-part.position.z)*mix
    }
    pot.root.visible=active&&tool!==2
    tip.visible=active&&tool===2
    tip.position.y=h+(moving?-.003:.013)
    pot.root.position.y=h
    pot.pose(moving,tool===1,dt)
  })
  k.mark('latte',origin,'Pour latte art',['@latte'],eye,5.512)
  return {
    begin(){show([]);active=true},
    close(){moving=false;active=false;refresh()},
    show,
    dip(x:number,y:number,ink:number,pouring:boolean){
      moving=pouring;px=x;py=y;tool=ink
    },
    hit(clientX:number,clientY:number,surface:HTMLElement,camera:T.PerspectiveCamera){
      const bounds=surface.getBoundingClientRect()
      uv.set(2*(clientX-bounds.left)/bounds.width-1,1-2*(clientY-bounds.top)/bounds.height)
      picker.setFromCamera(uv,camera)
      const point=picker.intersectObject(drink,false)[0]?.uv
      if(point&&wet(point.x,1-point.y))return {x:point.x,y:1-point.y}
    },
    layout(w:number,h:number){
      const ratio=w/h
      const fill=Math.min(ratio*.781,h<522?.508:.566)
      const half=radius/(distance*fill)
      return {zoom:2*Math.atan(half)*180/pi/(ratio<.87?79:61),tilt:tilt-Math.atan(half*(ratio<.8?-.132:-.044))}
    }
  }
}
export type MilkCounter=ReturnType<typeof coffeeBar>
