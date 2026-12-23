import * as T from 'three'
import {RoomKit,revolved,pi,quarter} from './room-kit'
import {drum,sticks} from './van'
import {Form,tau} from './workshop'
import type {V} from './geometry'
const chrome=0xc1bfba,rubber=0x232126,brass=0xc69d4a
function tripod(k:RoomKit,x:number,z:number,h:number,w:number,silver:boolean){
  const f=k.carpentry,m=silver?k.hardware:f,c=silver?chrome:rubber
  for(let n=0;n<3;n++){
    const a=tau*n/3
    const p=(s:number,y:number):V=>[x+s*Math.sin(a),y,z+s*Math.cos(a)]
    m.rod(p(0,.223),p(w,.024),.009,c)
    m.rod(p(0,.069),p(w*.674,.089),.005,c)
    f.rod(p(w-.021,.018),p(w+.023,.019),.018,rubber)
  }
  m.rod([x,.047,z],[x,h*.634,z],.016,c,10)
  m.rod([x,h*.59,z],[x,h,z],.009,c,10)
  for(const v of [.062,.213,h*.62])f.rod([x,v,z],[x,v+.036,z],.021,0x282729,9)
  k.shade([x,.009,z],w*2.9,w*2.47,.466)
}
export function mic(k:RoomKit,x:number,z:number,y=.0){
  const f=k.carpentry,m=k.hardware
  tripod(k,x,z,1.516+y,.296,false)
  const t=(v:number):V=>[x+.126*v,1.523+y+.198*v,z+.941*v]
  f.rod(t(-.317),t(.321),.011,0x242124)
  f.rod(t(-.327),t(-.225),.027,rubber)
  m.rod([x-.033,1.52+y,z],[x+.037,1.52+y,z],.039,0x716c65,19)
  f.rod(t(.209),t(.389),.019,0x1d1817,17,.024)
  m.rod(t(.21),t(.23),.0192,chrome,16)
  m.oval(t(.393),[.033,.031,.044],0xb9b5ae)
  f.rod(t(.373),t(.379),.032,0x4a4541,18)
  f.path([t(.233),t(.168),[x+.073,1.384+y,z-.027],[x+.028,1.23+y,z],[x-.031,.879,z+.01],[x+.027,.512,z],[x+.012,.085,z],[x+.09,.021,z+.034],[x+.294,.013,z+.126]],.0042,rubber,6)
  f.line(80,s=>[x+.294+Math.sin(tau*3*s)*(.152+.06*s),.013+s*.018,z+.303-Math.cos(tau*3*s)*(.178+.06*s)],.0044,rubber,5)
  k.block(x,z,.246,.237)
}
function liveKit(k:RoomKit,x:number,z:number){
  const f=k.carpentry,m=k.hardware
  const dx=x+.187,dz=z-.602,y=.331
  const point=(v:number):V=>[dx,y,dz+v]
  const mahogany=0x953d21
  f.rod(point(-.212),point(.212),.294,mahogany,52)
  for(const s of [-1,1]){
    for(const d of [.195,.236])m.rod(point((d-.007)*s),point((d+.007)*s),.307,chrome,54)
    f.rod(point(.198*s),point(.238*s),.304,0x4f2213,52)
    f.oval(point(.241*s),[.291,.291,.0045],s<0?0xf2debe:0x3a2a29)
    for(let i=0;i<10;i++){
      const a=tau*i/10
      const p=(v:number):V=>[dx+.311*Math.sin(a),y+.311*Math.cos(a),dz+v*s]
      m.rod(p(.106),p(.259),.006,chrome,6)
      m.rod(p(.096),p(.148),.012,chrome,7)
    }
    m.rod([dx+s*.24,.239,dz-.103],[dx+s*.345,.019,dz-.173],.011,chrome)
    f.rod([dx+s*.344,.008,dz-.171],[dx+s*.341,.037,dz-.17],.015,rubber)
  }
  k.shade([dx,.01,dz],1.037,.916,.828)
  k.decal([dx,y,dz-.249],.45,.45,c=>{
    c.beginPath();c.fillStyle='#261412';c.arc(256,256,253,0,tau);c.fill()
    c.lineWidth=6;c.strokeStyle='#eaa83c';c.stroke()
    c.fillStyle='#ffeebb';c.font='italic bold 101px Georgia';c.textAlign='center'
    c.fillText('24th',256,238);c.fillText('Street',256,338)
  },[0,pi,0],k.static,512,512)
  f.box([dx,.04,z-.093],[.093,.034,.269],rubber,[.199,0,0])
  for(let i=0;i<3;i++)m.box([dx+(i-1)*.023,.059,z-.104],[.006,.004,.211],chrome,[.199,0,0])
  m.rod([dx,.026,z-.24],[dx-.032,.347,z-.316],.0056,chrome)
  k.carpentry.oval([dx-.032,.351,z-.329],[.022,.031,.027],0xeee0cf)
  const snare=.731
  tripod(k,x,z,snare-.123,.211,true)
  drum(k,x,snare-.144,z,.181,0x98401e)
  sticks(k,x,snare,z)
  for(const [a,b,h,r] of [[.012,-.56,.689,.149],[.396,-.547,.678,.174],[.637,-.137,.452,.206]]){
    drum(k,x+a,h,z+b,r,0x9f4020)
    if(r>.2)for(let i=0;i<3;i++){
      const t=i*tau/3
      m.rod([x+a+.207*Math.cos(t),h+.051,z+b+.207*Math.sin(t)],[x+a+.234*Math.cos(t),.011,z+b+.234*Math.sin(t)],.008,chrome)
    }
    else m.rod([x+a,.582,z+b],[x+a,h+.005,z+b],.019,chrome)
  }
  tripod(k,dx+.027,z+.393,.45,.22,true)
  revolved(f,dx+.027,.41,z+.393,[[0,0],[.148,0],[.169,.013],[.169,.064],[.156,.078],[0,.082]],rubber,29)
  const metal=k.own(new T.MeshStandardMaterial({metalness:.757,roughness:.353,vertexColors:true,side:T.DoubleSide}))
  const mounts=[[-.338,-.133,.93,.175],[-.385,-.684,1.136,.214],[.694,-.627,1.025,.249]]
  const discs=mounts.map(([a,b,h,r],i)=>{
    tripod(k,x+a,z+b,h+.06,.26,true)
    const disc=new Form()
    for(const offset of (i? [0]:[0,-.028])){
      revolved(disc,0,offset,0,[[.003,.052],[.023,.048],[.039,.027],[r*.66,.012],[r,-.001],[r,-.004],[.034,.023],[.021,.043],[.003,.046]],brass,48)
    }
    for(let n=0;n<5;n++){
      const d=.167+(n-2)*.004
      revolved(disc,0,.023-d*.111,0,[[d,0],[d+.002,0]],0xb18438,36)
    }
    const obj=k.mesh(disc,metal)
    obj.position.set(x+a,h,z+b)
    f.rod([x+a,h+.038,z+b],[x+a,h+.062,z+b],.016,rubber)
    return obj
  })
  const pad=k.pad.drums!,bang=k.trigger.drums!
  const p=new T.Vector3(),up=new T.Vector3(0,1,0)
  k.pad.drums=ray=>{
    for(const [a,b,h,r] of mounts)if(ray.ray.intersectPlane(new T.Plane(up,-h),p)&&Math.hypot(p.x-x-a,p.z-z-b)<r)return 3
    if(ray.ray.intersectPlane(new T.Plane(up,-.844),p)&&p.z<z-.3&&p.x>x-.21&&p.x<x+.59)return 0
    if(ray.ray.intersectPlane(new T.Plane(up,-.59),p)&&Math.hypot(p.x-x-.637,p.z-z+.137)<.211)return 0
    return pad(ray)
  }
  let time=0,lastHit=-2
  k.trigger.drums=n=>{bang(n);if(n===3)lastHit=time}
  k.animation.push(t=>{
    time=t
    const swing=Math.sin((t-lastHit)*45)*Math.exp(-6*(t-lastHit))
    discs.forEach((m,i)=>{m.rotation.z=i===0?.084+swing*.109:i===1?.19:-.235;m.rotation.x=i===0?.035:.161})
  })
}
export function arrangeKit(k:RoomKit,x:number,z:number,yaw:number){
  const frame=new T.Group()
  const room=k.static,wood=k.carpentry,metal=k.hardware
  k.static=frame;k.carpentry=new Form();k.hardware=new Form()
  liveKit(k,0,0)
  k.mesh(k.carpentry);k.mesh(k.hardware,k.detail)
  k.static=room;k.carpentry=wood;k.hardware=metal
  frame.position.set(x,0,z)
  frame.rotation.y=yaw
  room.add(frame)
  frame.updateMatrixWorld(true)
  const pos=(u:number,v:number,w:number):V=>new T.Vector3(u,v,w).applyMatrix4(frame.matrixWorld).toArray()
  const [cx,,cz]=pos(.16,0,-.146)
  k.block(cx,cz,1.384,1.657,yaw)
  k.mark('drum',pos(.097,.756,-.105),'Play the drums',['@drums'],pos(.174,1.295,.47))
  const pad=k.pad.drums!,local=new T.Raycaster(),inverse=frame.matrixWorld.clone().invert()
  k.pad.drums=pointer=>{
    local.ray.copy(pointer.ray).applyMatrix4(inverse)
    return pad(local)
  }
  return frame
}
