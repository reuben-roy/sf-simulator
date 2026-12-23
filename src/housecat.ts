import * as T from 'three'
import {bytes,inflate,sculptures} from './pack'
import {day,player} from './world'
import {RoomKit,clamp,pi,revolved} from './room-kit'
import {Form} from './workshop'
import {seeded} from './terrain'
import type {V} from './geometry'

function coat(k:RoomKit,geometry:T.BufferGeometry,head:boolean,curl:boolean){
  const root=new T.Group()
  const random=seeded(head?378:46)
  const shape=geometry.getAttribute('position')
  const normals=geometry.getAttribute('normal')
  const colors=new Float32Array(shape.count*3)
  const fraction=9
  const points=new Float32Array(shape.count*fraction*6),tints=new Float32Array(points.length)
  const charcoal=new T.Color(0x323439),silver=new T.Color(0xd5cbb9),peach=new T.Color(0x8a635c)
  const temp=new T.Color()
  const p=new T.Vector3(),n=new T.Vector3(),tip=new T.Vector3(),flow=new T.Vector3()
  for(let i=0;i<shape.count;i++){
    p.fromBufferAttribute(shape,i)
    n.fromBufferAttribute(normals,i)
    const x=Math.abs(p.x*1000),y=p.y*1000,z=p.z*1000
    const white=head?
      (y<-11&&x<21+.74*(-y-9)&&z>17)||(x<Math.max(0,9-.49*y)&&z>44):
      (y<(curl?33:44)+x*.16&&z>11)||
      (curl?(z>130&&x<49&&(y>30||z>120)):(z>91&&x<Math.min(49,10+.24*(y-120))&&y>113))
    const ear=head&&y>34&&z>-7&&z<6&&x>21
    temp.copy(ear?peach:white?silver:charcoal).multiplyScalar(.61+random()*.66)
    temp.toArray(colors,i*3)
    flow.set(p.x*.54,head?(y>8?.062:-.035):-.122,-.091).normalize()
    flow.addScaledVector(n,-flow.dot(n)).normalize()
    const scale=head?(z>34?.0016:.0039):.0069
    for(let j=0;j<fraction;j++){
      const a=(i*fraction+j)*6
      tip.copy(p)
      const jitter=scale*.71
      tip.x+=jitter*(random()-.5);tip.y+=jitter*(random()-.5);tip.z+=jitter*(random()-.5)
      tip.addScaledVector(n,-scale*.12).toArray(points,a)
      tip.addScaledVector(flow,scale*(.62+.59*random())).addScaledVector(n,scale*(.32+.25*random())).toArray(points,a+3)
      temp.toArray(tints,a)
      const v=.52+1.68*random()
      for(let c=0;c<3;c++)tints[a+c+3]=tints[a+c]*v
    }
  }
  geometry.setAttribute('color',new T.BufferAttribute(colors,3))
  const fur=k.own(new T.MeshStandardMaterial({vertexColors:true,roughness:.93}))
  const mesh=new T.Mesh(geometry,fur)
  mesh.castShadow=mesh.receiveShadow=true
  root.add(mesh)
  const strand=k.own(new T.BufferGeometry())
  strand.setAttribute('position',new T.BufferAttribute(points,3))
  strand.setAttribute('color',new T.BufferAttribute(tints,3))
  const fuzz=k.own(new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.22,depthWrite:false}))
  root.add(new T.LineSegments(strand,fuzz))
  return root
}
function expression(k:RoomKit,head:T.Group){
  const face=new Form()
  const shines=new Form()
  const r=seeded(7839)
  const gaze=new T.Group()
  gaze.position.set(0,.004,.045)
  head.add(gaze)
  const iris=new Form()
  for(const d of [-1,1]){
    iris.oval([d*.024,.001,.002],[.0116,.0104,.0109],0x151210)
    iris.oval([d*.024,.0001,.0051],[.0102,.0094,.0093],0xadab5c)
    iris.oval([d*.024,.0002,.0125],[.004,.0081,.003],0x111311)
    shines.oval([d*.024-.0027,.0043,.0154],[.0019,.0014,.0011],0xfff7dc)
    face.line(12,t=>[d*(.012+t*.023),.0025+.01*Math.sin(pi*t)+.004*t,.053-.008*t],.00164,0x17171a,6)
    face.line(9,t=>[d*(.016*t),-.022-.002*Math.sin(pi*t)-.001*t,.0685+.003*Math.sin(3*t)],.00065,0x322926)
    for(let j=0;j<12;j++){
      const x=.012+r()*.015,y=-.012-.011*r(),a=.064+.033*r(),b=r()*.033-.025
      face.line(8,t=>[d*(x+a*t),y+Math.sin(t*pi)*.009+t*b,.067+.022*t-.027*t*t],.00019,0xd9d2c2,4)
    }
  }
  face.oval([0,-.013,.069],[.0081,.0046,.0041],0x594144)
  face.rod([0,-.015,.072],[0,-.024,.069],.00061,0x453635)
  k.mesh(face,k.bare,head)
  k.mesh(iris,k.porcelainPaint,gaze)
  k.mesh(shines,k.bright,gaze,false)
  return gaze
}

export function housecat(k:RoomKit){
  const x=-1.944,z=-1.945
  const food=new T.Group(),dish=k.porcelain
  k.static.add(food)
  revolved(dish,x+.208,0,z+.162,[[.089,.001],[.086,.031],[.077,.049],[.071,.048],[.057,.018],[.004,.018],[0,.018]],0x587477)
  k.shade([x+.208,.002,z+.162],.267,.287,.73)
  const kibble=new Form()
  for(let i=0;i<115;i++){
    const a=k.entropy()*2*pi,h=.058*Math.sqrt(k.entropy())
    kibble.oval([x+.208+h*Math.cos(a),.046+k.entropy()*.009-.113*h,z+.162+h*Math.sin(a)],[.0056,.0038,.0056],i%2?0x7a4625:0x87532c,undefined,false)
  }
  k.mesh(kibble,k.bare,food)
  const cloth=new Form()
  cloth.grid(35,29,(u,v)=>[.62*(u-.5)+.036*Math.sin(4*v),.018+.012*Math.sin(24*u+4*v)+.006*Math.sin(22*v-2*u),.44*(v-.5)+.016*Math.cos(28*u)],0x202d48)
  cloth.line(29,u=>[.282+.147*Math.sin(u*pi),.012,.218*(u-.5)],.009,0xaaa798)
  const blue=k.mesh(cloth)
  blue.position.set(x,0,z)
  const shade=k.shade([x,.003,z],.67,.637,.79)
  k.block(x+.036,z,.528,.407)
  k.mark('cat',[x+.084,.199,z+.051],'Dish',['cat'],[x+.655,.498,z+.534])
  k.setups.push(bytes('housecat.bin').then(inflate).then(buffer=>{
    if(k.aborted)return
    const next=sculptures(buffer)
    const part=(face=false,curled=false)=>coat(k,k.own(next().geometry),face,curled)
    const head=part(true),sit=part(),loaf=part(false,true)
    const eyes=expression(k,head)
    const tail=new Form()
    tail.path(Array.from({length:25},(_,i)=>{
      const a=i/24
      return [-.185*Math.sin(2.89*a+.06),.031+.011*Math.cos(a*7),-.203*Math.cos(3*a)]
    }),.027,0x2d2d31,12,.018)
    tail.oval([-.032,.041,.199],[.024,.016,.018],0x2d2d31)
    const root=new T.Group()
    k.static.add(root)
    root.add(head,sit,loaf)
    const sweep=k.mesh(tail,k.bare,root)
    root.position.set(x,.003,z)
    const spot=k.hot.get('cat')!,hook=k.hot.get('apron')!,start={...hook}
    let transition=-8,wasFed=player(k.world).marks.cat===day(k.world.now)
    k.animation.push((t,w)=>{
      const fed=player(w).marks.cat===day(w.now)
      const packed=player(w).marks.apron===day(w.now)
      if(fed!==wasFed){
        transition=fed?t:-8
        wasFed=fed
      }
      const bend=clamp((t-transition)/.43,0,1)
      const eat=clamp((t-transition-1.23)/.42,0,1)
      const resting=fed&&eat>.59
      if(fed&&!packed){hook.at=spot.at;hook.eye=spot.eye;hook.title='Navy apron'}
      else {hook.at=start.at;hook.eye=start.eye;hook.title=start.title}
      loaf.visible=resting;sit.visible=!resting
      eyes.visible=!resting
      sit.scale.z=1+(fed?.38*bend:0)
      const fold=fed?bend:0
      food.visible=fed
      blue.visible=resting&&!packed
      const dx=resting&&packed?4.444:0,dz=resting&&packed?.234:0
      root.position.set(x+dx,blue.visible?.017:.003,z+dz)
      shade.position.set(x+dx,.0031,z+dz)
      root.rotation.y=resting?(dx?-.67:.32):.84
      head.position.set(0,(resting?.12:.327-.212*fold)+Math.sin((resting?3:8)*t)*.003,resting?.154:.122+.126*fold)
      head.rotation.set((resting?.451:-.32+1.21*fold)+.044*Math.sin(t*1.775),.142*Math.cos(1.06*t),.038*Math.sin(t*.68),'YXZ')
      eyes.scale.y=1-.938*Math.pow(Math.max(0,Math.cos(1.65*t+1.35)),191)
      sweep.rotation.y=.104*Math.sin(1.87*t)
      loaf.scale.y=1+.012*Math.sin(3*t);sit.scale.y=loaf.scale.y-.556*fold
    })
  }))
}
