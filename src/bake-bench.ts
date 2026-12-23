import * as T from 'three'
import {RoomKit,quarter,pi,clamp} from './room-kit'
import {loafSurface,breadPaint,radius} from './crust'
import type {Bake} from './bakebook'
import {ovenDeck} from './bake-heat'
import {baker} from './knead'
import {seeded} from './terrain'
import type {V} from './geometry'

const sat=(n:number)=>clamp(n,0,1)
function flour(k:RoomKit,board:T.Group){
  const r=seeded(9197)
  const sheet=k.decal([0,.0018,0],.762,.555,c=>{
    for(let i=0;i<22193;i++){
      const a=r()*pi*2,b=r()**.767
      const u=512+Math.cos(a)*434*b+(r()-.5)*96
      const v=380+Math.sin(a)*301*b+(r()-.5)*99
      c.fillStyle='rgba(255,247,215,'+(.07+r()*.39)+')'
      const w=.9+r()**6*6
      c.fillRect(u,v,w,w*.79)
    }
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<4;i++){
      c.beginPath();c.arc(525,575,268+i*19,.77,2.97);c.lineWidth=11;c.stroke()
    }
  },[-quarter,0,0],board,1024,768)
  sheet.material.alphaTest=.036
  sheet.material.depthWrite=false
}


export function bakeBench(k:RoomKit,x:number,y:number,z:number){
  const board=new T.Group()
  k.static.add(board)
  board.position.set(x,y+.042,z)
  board.rotation.y=quarter
  k.box([0,-.022,0],[.784,.044,.585],k.finish(0xffd899,'oak',[.51,.396]),.019,0,board)
  k.shade([0,-.041,.012],1.192,.945,.751,board)
  k.shade([0,.003,0],.459,.441,.815,board)
  flour(k,board)
  const hands=baker(k,board)
  const surface=loafSurface(180)
  const browning={value:0}
  const obj=new T.Mesh(k.own(surface.geo),breadPaint(k,browning))
  obj.castShadow=obj.receiveShadow=true
  board.add(obj)
  const oven=new T.Group()
  k.static.add(oven)
  oven.position.set(-5.243,1.134,.971)
  oven.rotation.y=quarter
  const deck=ovenDeck(k,oven)
  oven.visible=false
  const cast=new T.Raycaster(),coord=new T.Vector2(),v=new T.Vector3(),plane=new T.Plane(new T.Vector3(0,1,0),-y-.105)
  const spot:V=[x,y+.109,z],eye:V=[x+.264,y+.691,z]
  k.mark('dough',spot,'Shape a loaf',['@bread'],eye,8.25)
  let heat=false,oblong=false
  function ready(){
    oblong=false
    surface.prepare({cut:[],heat:1,oblong})
    surface.shape(browning.value=0)
  }
  ready()
  function setOven(on:boolean){
    if(heat===on)return
    heat=oven.visible=on
    hands.hide()
    ;(on?oven:board).add(obj)
    k.sun.shadow.needsUpdate=true
  }
  function rest(){
    heat=false;oven.visible=false
    obj.position.set(0,0,0);obj.rotation.set(0,0,0);board.add(obj)
    hands.hide();ready()
  }
  function knife(u:number,v:number,active:boolean){
    const [w,d]=radius(oblong)
    const r2=sat((u*u+v*v)*1.12)
    const h=.046+.05*Math.pow(1-r2,.445)
    hands.score(u*w*.912,h*(oblong?.922:1),v*d*.937,active)
  }
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let angle=0
  return {
    get baking(){return heat},
    get reduced(){return reduced},
    prepare(b:Bake){
      oblong=b.oblong
      setOven(false)
      surface.prepare(b)
      surface.shape(browning.value=0)
    },
    stretch(n:number,t:number,dx:number,dz:number){
      const f=reduced?1:t
      const reach=Math.sin(pi*f),push=Math.sin(pi*Math.pow(f,1.38))**2
      const end=n===2?sat((f-.65)*2.9):0
      hands.fold(n,push,reach,f,end)
      surface.shape(0,dx*reach*.387,dz*reach*.387,push*.714)
    },
    heat(f:number){
      setOven(true)
      deck(f)
      browning.value=sat(1.41*f-.327)
      surface.shape(f)
    },
    finish(){
      setOven(false)
      surface.shape(browning.value=1);angle=0
    },
    rotate(value:number){angle+=value;obj.rotation.y=angle},
    close:rest,
    hide:hands.hide,
    knife,
    hit(px:number,py:number,view:HTMLElement,camera:T.PerspectiveCamera){
      const rect=view.getBoundingClientRect()
      coord.set(2*(px-rect.left)/rect.width-1,1-2*(py-rect.top)/rect.height)
      cast.setFromCamera(coord,camera)
      const hit=cast.intersectObject(obj,false)[0]
      if(hit)v.copy(hit.point)
      else if(!cast.ray.intersectPlane(plane,v))return
      board.worldToLocal(v)
      const [a,b]=radius(oblong)
      const u=v.x/a/.912,d=v.z/b/.937
      const scale=Math.max(1,Math.hypot(u,d)/.934)
      return {u:u/scale,v:d/scale,inside:!!hit}
    },
    layout(width:number,height:number){
      const ratio=width/Math.max(1,height)
      const size=heat?Math.max(.412,.524/ratio):
         Math.max(height<480?.636:.502,(oblong?.462:.436)/ratio)
      const [x,y,z]=heat?[-4.759,1.414,1.139]:eye
      const tilt=heat?-.409:-1.17
      return {x,y,z,tilt,yaw:heat?1.239:quarter,
        zoom:Math.atan(size*.5/(heat?.556:.639))*360/pi/(ratio<.87?79:61)}
    }
  }
}
export type BakeBench=ReturnType<typeof bakeBench>
