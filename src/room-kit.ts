import * as T from 'three'
import {venueRooms,venueKind} from './fronts'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { texture, type V } from './geometry'
import { Form, type Finish } from './workshop'
import { coating, model, relief, type FinishMap, type Item } from './furniture'
import {makeFigure} from './figures'
import {seeded,type XY} from './terrain'
import {type Act,atHome, here, localSpot, player, type World} from './world'
import type {Outdoors} from './outdoors'
import type {Instrument} from './tape'

export const pi=Math.PI, quarter=Math.PI/2
export const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(x,b))
export type Exhibit={text:(w:World)=>string;label:string;select?:(w:World,a:Act)=>boolean;extra?:(w:World)=>string}
export type Spot={key:string;at:V;title:string;ids:string[];eye?:V;range?:number}
export type RoomView={x:number;y:number;z:number;yaw:number;tilt:number}
export type Wall={x:number;z:number;u:number;v:number;cs:number;sn:number}
export function roomKind(w:World,venue=false){
  const loc=here(w)
  if(atHome(w)&&!venue){
    if(!player(w).hasRoom){
      if(w.lead===19)return 'camp'
      if(w.lead===18)return 'van'
      if(w.lead===20||w.lead===25)return 'single'
      if(w.lead===21)return 'sofa'
      if([3,6,14,15,16,22,37].includes(w.lead))return 'suite'
    }
    return 'kitchen'
  }
  const k=localSpot(loc)?.key||loc.key
  const open=venueKind(k)
  if(open)return open
  if(k==='chinatown')return 'prints'
  if(k==='night'||k==='jazz'||k==='w18'||k==='w15'||k==='w13')return 'music'
  if(k==='w11'||k==='w31')return 'workshop'
  if(k==='portola')return 'library'
  if(k==='hotel')return 'hotel'
  if(k.startsWith('w')&&!['w29','w34'].includes(k))return 'office'
  return 'street'
}

export function hasInterior(w:World,venue=false){
  return ['kitchen','suite','van','camp','single','sofa',...Object.values(venueRooms)].includes(roomKind(w,venue))
}

export class RoomKit {
  front?:import('./fronts').Front
  finder?:import('./lens-frame').Finder
  performance?:import('./turns').Duet
  subjects:import('./lens-frame').Composition[]=[]
  openView=false
  viewpoint=new T.Vector3()
  renderDetail?:(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,t:number)=>void
  listening=0
  task?:{spots:Spot[];use:(key:string)=>void;lock?:boolean;time?:number;walk?:()=>void;speaker?:number}
  service?:import('./service').ServiceLine
  bench?:import('./bake-bench').BakeBench
  counter?:import('./pour-bar').MilkCounter
  books?:import('./bookstall').Paperbacks
  scale?:import('./scale').ShopScale
  easel?:import('./easel').Easel
  tiles?:import('./tiles').SetOfTiles
  reel?:import('./prints').Viewer
  leak?:{x:number;z:number;open:boolean}
  trays?:ReturnType<typeof import('./hotline').hotline>
  carried?:T.Group
  band?:import('./waltz').SessionBeat
  performing:Instrument|null=null
  trigger:Partial<Record<Instrument,(key:number)=>void>>={}
  pad:Partial<Record<Instrument,(ray:T.Raycaster)=>number|undefined>>={}
  scene=new T.Scene()
  static=new T.Group()
  carpentry=new Form()
  hardware=new Form()
  porcelain=new Form()
  lightbulbs=new Form()
  stoves: T.Group[]=[]
  hot=new Map<string,Spot>()
  exhibits=new Map<string,Exhibit>()
  partitionsZ:{z:number;x1:number;x2:number}[]=[]
  partitions:{x:number;z1:number;z2:number}[]=[]
  walls:Wall[]=[]
  setups:Promise<unknown>[]=[]
  animation:((elapsed:number,world:World)=>void)[]=[]
  disposal:(()=>void)[]=[]
  arrange?:(w:World)=>void
  dots=new Map<string,T.Object3D>()
  plants=new T.Group()
  halfWidth=3.18
  length=3.56
  ceiling=2.94
  start:RoomView={x:-.98,y:1.566,z:1.15,yaw:-.25,tilt:-.168}
  sun=new T.DirectionalLight()
  fill=new T.HemisphereLight()
  interior=new T.PointLight(0xffda9c,7,9)
  window=new T.PointLight(0xfff2d7,16,11)
  kind:ReturnType<typeof roomKind>|'shop'
  shop?:import('./pathways').ShopDoor
  serving?:ReturnType<typeof import('./place-setting').placeSetting>
  entropy:ReturnType<typeof seeded>
  shadow:T.Texture
  maps=new Map<string,T.Material>()
  bare:T.MeshStandardMaterial
  detail:T.MeshStandardMaterial
  porcelainPaint:T.MeshStandardMaterial
  bright=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  home:boolean
  private disposed=false
  private resources=new Set< {dispose:()=>void} >()
  constructor(public world:World,public air:Outdoors,venue=false) {
    this.home=atHome(world)&&!venue
    this.kind=roomKind(world,venue)
    this.entropy=seeded(world.lead*8711+here(world).key.length)
    this.scene.add(this.static,this.sun,this.fill,this.interior,this.window,this.sun.target)
    this.bare=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.72})
    this.detail=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.29,metalness:.7})
    this.porcelainPaint=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.23})
    this.shadow=texture(c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      for(const [p,a] of [[0,.82],[.4,.64],[.67,.29],[.87,.07],[1,0]])g.addColorStop(p,'rgba(10,7,5,'+a+')')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    },128,128)
    this.shadow.wrapS=this.shadow.wrapT=T.ClampToEdgeWrapping
    this.resources.add(this.shadow)
    for(const m of [this.bare,this.detail,this.porcelainPaint,this.bright]){m.shadowSide=T.DoubleSide;this.resources.add(m)}
  }
  get aborted(){return this.disposed}
  own<T extends {dispose:()=>void}>(x:T){this.resources.add(x);return x}
  prop(id:Item,at:V,yaw=0,scale:number|V=1,ao=.42,parent:T.Object3D=this.static){
    const group=new T.Group()
    group.name=id
    parent.add(group)
    group.position.set(...at)
    if(typeof scale==='number')group.scale.setScalar(scale)
    else group.scale.set(...scale)
    group.rotation.y=yaw
    this.setups.push(model(id).then(({root,size})=>{
      if(this.disposed)return
      group.add(root.clone())
      if(ao)this.shade([0,.002,0],size[0]*1.59,size[2]*1.6,ao,group)
    }))
    return group
  }
  shade(pos:V,width:number,depth:number,opacity:number,parent:T.Object3D=this.static,yaw=0){
    const key='shade'+opacity
    if(!this.maps.has(key))this.maps.set(key,this.own(new T.MeshBasicMaterial({
      map:this.shadow,transparent:true,opacity,depthWrite:false,polygonOffset:true,
      polygonOffsetFactor:-1,polygonOffsetUnits:-1
    })))
    const floor=new T.Mesh(this.own(new T.PlaneGeometry(width,depth)),this.maps.get(key))
    floor.rotation.set(-quarter,yaw,0,'YXZ')
    floor.position.set(...pos)
    parent.add(floor)
    return floor
  }
  mesh(form:Form,m:T.Material=this.bare,parent:T.Object3D=this.static,cast=true){
    const obj=form.mesh(m,'',cast)
    this.own(obj.geometry)
    parent.add(obj)
    return obj
  }
  finish(color:number,map?:FinishMap,repeat:XY=[1,1],roughness=map?1:.65) {
    const key=[color,map,...repeat,roughness].join()
    if(this.maps.has(key))return this.maps.get(key) as T.MeshStandardMaterial
    const mat=this.own(new T.MeshStandardMaterial({color,roughness,side:T.DoubleSide}))
    mat.shadowSide=T.DoubleSide
    if(map)this.setups.push(coating(map).then(([albedo,surface])=>{
      if(this.disposed)return
      const m=this.own(albedo.clone()),n=this.own(surface.clone())
      m.repeat.set(...repeat)
      n.repeat.set(...repeat)
      mat.map=m
      relief(mat,n)
      mat.normalScale.setScalar(.68)
      mat.needsUpdate=true
    }))
    this.maps.set(key,mat)
    return mat
  }
  box(at:V,dims:V,paint:T.Material|number,radius=.013,angle=0,parent:T.Object3D=this.static){
    const geo=radius>0?new RoundedBoxGeometry(...dims,2,radius):new T.BoxGeometry(...dims)
    const mesh=new T.Mesh(this.own(geo),typeof paint==='number'?this.finish(paint):paint)
    mesh.position.set(...at)
    mesh.rotation.y=angle
    mesh.receiveShadow=mesh.castShadow=true
    parent.add(mesh)
    return mesh
  }
  decal(at:V,w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,angles:V=[0,0,0],parent:T.Object3D=this.static,x=512,y=512,unlit=false){
    const map=this.own(texture(draw,x,y))
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    const opts={map,transparent:true,alphaTest:.3,side:T.DoubleSide}
    const material=this.own(unlit?new T.MeshBasicMaterial(opts):new T.MeshLambertMaterial(opts))
    const sheet=new T.Mesh(this.own(new T.PlaneGeometry(w,h)),material)
    sheet.position.set(...at)
    sheet.receiveShadow=true
    sheet.rotation.set(...angles,'YXZ')
    parent.add(sheet)
    return sheet
  }
  actor(id:number,at:V,angle:number,seated=false){
    const person=makeFigure(id)
    this.static.add(person.root)
    person.root.position.set(...at)
    person.root.rotation.y=angle
    this.setups.push(person.ready)
    this.disposal.push(person.dispose)
    this.animation.push(t=>seated?person.sit(false,0,0,t):person.step(t,false))
    this.shade([at[0],.004,at[2]],.89,.63,.72)
    return person
  }
  block(x:number,z:number,w:number,d:number,angle=0){
    this.walls.push({x,z,u:w/2,v:d/2,cs:Math.cos(angle),sn:Math.sin(angle)})
  }
  clear(x:number,z:number,r=.207){
    if(Math.abs(x)>this.halfWidth-r||Math.abs(z)>this.length-r)return false
    return !this.walls.some(w=>{
      const a=x-w.x,b=z-w.z
      const u=Math.max(0,Math.abs(a*w.cs-b*w.sn)-w.u),v=Math.max(0,Math.abs(a*w.sn+b*w.cs)-w.v)
      return u*u+v*v<r*r
    })
  }
  mark(key:string,at:V,title:string,ids:string[],eye?:V,range?:number){
    this.hot.set(key,{key,at,title,ids,eye,range})
  }
  exhibit(id:string,at:V,title:string,eye:V,detail:Exhibit,range=4.35){
    this.mark(id,at,title,['@inspect'],eye,range)
    this.exhibits.set(id,detail)
  }
  obscured(at:V,eye:T.Vector3){
    for(const p of this.partitionsZ){
      if((at[2]-p.z)*(eye.z-p.z)>=0)continue
      const x=eye.x+(at[0]-eye.x)*(p.z-eye.z)/(at[2]-eye.z)
      if(p.x1<x&&x<p.x2)return true
    }
    for(const p of this.partitions){
      if((at[0]-p.x)*(eye.x-p.x)>=0)continue
      const z=eye.z+(at[2]-eye.z)*(p.x-eye.x)/(at[0]-eye.x)
      if(p.z1<z&&z<p.z2)return true
    }
    return false
  }
  complete(){
    this.mesh(this.carpentry)
    this.mesh(this.hardware,this.detail)
    this.mesh(this.porcelain,this.porcelainPaint)
    this.mesh(this.lightbulbs,this.bright,this.static,false)
    return Promise.all(this.setups)
  }
  destroy(){
    if(this.disposed)return
    this.disposed=true
    this.disposal.forEach(d=>d())
    this.resources.forEach(x=>x.dispose())
    this.sun.shadow.dispose()
    this.interior.shadow.dispose()
    this.scene.clear()
  }
}

export function revolved(f:Form,x:number,y:number,z:number,profile:XY[],finish:Finish,detail=32){
  f.grid(detail,profile.length-1,(u,v)=>{
    const [radius,h]=profile[Math.round(v*(profile.length-1))]
    return [x+radius*Math.cos(u*2*pi),y+h,z-radius*Math.sin(u*2*pi)]
  },finish)
}
export function cup(k:RoomKit,x:number,y:number,z:number,color=0xfff0cf,yaw=0){
  revolved(k.porcelain,x,y,z,[[.001,.0005],[.034,.0005],[.039,.006],[.043,.093],[.042,.097],[.038,.097],[.036,.088],[.035,.007],[0,.007]],color,28)
  k.porcelain.line(16,t=>{
    const s=Math.sin(t*pi)*.033+.039
    return [x+Math.cos(yaw)*s,y+.053+.032*Math.cos(t*pi),z-Math.sin(yaw)*s]
  },.006,color,7)
  revolved(k.porcelain,x,y+.076,z,[[.037,0],[0,0]],0x391c12)
  k.shade([x,y+.002,z],.16,.13,.6)
}
