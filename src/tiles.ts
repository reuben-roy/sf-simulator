import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomKit,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import {texture} from './geometry'
import {numeral,lesson,exchange,type TileLesson} from './mahjong'
import {day} from './world'
import {tableHigh,tables} from './dining'

const vermilion='#b52819',ink='#142745',teal='#066447'
const glyphs=['東','南','西','北','中','發','白']
function tileArt(c:CanvasRenderingContext2D,n:number){
  const label=(str:string,font:string,color:string,x:number,y:number)=>{
    c.font=font;c.fillStyle=color;c.textAlign='center';c.textBaseline='middle'
    c.fillText(str,x,y)
  }
  const face=' "Songti SC", "Noto Serif CJK SC", "PingFang SC", serif'
  c.fillStyle='#fff7db';c.fillRect(0,0,184,246)
  c.strokeStyle='#e3cb9c';c.lineWidth=3;c.strokeRect(6,6,172,234)
  if(n>=27){
    const t=n-27
    const color=t===4?vermilion:t===5?teal:ink
    if(t===6){
      c.strokeStyle=ink;c.lineWidth=12;c.strokeRect(37,49,110,157)
      c.strokeStyle=vermilion;c.lineWidth=2;c.strokeRect(53,63,78,127)
    }else label(glyphs[t],'bold 138px'+face,color,92,140)
    label(['E','S','W','N','R','G','P'][t],'bold 34px Arial',color,27,29)
    return
  }
  const v=n%9+1,bamboo=n>=9
  label(String(v),'bold 36px Georgia',ink,28,30)
  if(n>=18){
    label(numeral[v-1],'bold 91px'+face,ink,98,74)
    label('萬','bold 108px'+face,vermilion,92,179)
    return
  }
  const circle=(x:number,y:number,r:number,color:string)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
  }
  function dot(u:number,w:number,color:string,r=1){
    const x=92+u*51,y=135+w*61
    if(bamboo){
      const thick=17*r
      c.lineWidth=thick;c.strokeStyle=color;c.lineCap='round'
      c.beginPath();c.moveTo(x-3,y-14*r);c.lineTo(x+2,y+14*r);c.stroke()
      c.fillStyle=color
      for(const t of [-1,0,1])c.fillRect(x-thick*.79+t, y+t*13*r-2,thick*1.49,5)
      c.fillStyle='#fcf5ba';c.fillRect(x-2,y-11*r,3,8*r);c.fillRect(x,y+4,3,7*r)
    }else{
      circle(x,y,21*r,color);circle(x,y,15*r,'#ffefcf')
      for(let j=0;j<6;j++)circle(x+11*r*Math.cos(tau*j/6),y+11*r*Math.sin(tau*j/6),3.2*r,color)
      circle(x,y,r*6.2,color)
    }
  }
  if(v===1){
    dot(0,0,teal,2.94)
    if(!bamboo)dot(0,0,vermilion,.8)
  }else if(v===2){dot(0,-.736,teal,1.376);dot(0,.736,ink,1.376)}
  else if(v===3){dot(.7,-1,teal,1.135);dot(-.7,1,ink,1.135);dot(0,0,vermilion,1.135)}
  else if(v===4||v===5){
    for(const x of [-.79,.79])for(const y of [-.882,.882])dot(x,y,x*y<0?ink:teal,1.213)
    if(v===5)dot(0,0,vermilion,1.215)
  }else if(v===9){
    for(const x of [-1,0,1])for(const y of [-1,0,1])dot(x,y,y<0?teal:y===1?ink:vermilion)
  }else if(v===7){
    for(const x of [-.89,.89])for(const y of [.013,1.002])dot(x,y,teal)
    for(const x of [-1,0,1])dot(x,-1,vermilion)
  }else{
    const count=v/2
    for(const x of [-.773,.773])for(let i=0;i<count;i++)dot(x,((i+.5)/count-.5)*3.043,i===0?teal:ink,count===4?.895:1.075)
  }
}

export type SetOfTiles=ReturnType<typeof mahjongTable>
export function mahjongTable(k:RoomKit){
  const {x,z}=tables[7],y=tableHigh+.004
  const top=new T.Group()
  top.position.set(x,y,z)
  k.static.add(top)
  const around=new Form(),inlay=new Form(),crown=new Form()
  const backs=0x255449,ivory=0xffe3a6
  for(let side=0;side<4;side++){
    const a=side*quarter
    const pos=(u:number,h:number,r:number):[number,number,number]=>[u*Math.cos(a)+Math.sin(a)*r,h,r*Math.cos(a)-u*Math.sin(a)]
    const reach=side===2?.347:.428
    if(side!==0){
      around.box(pos(0,.011,reach),[.569,.022,.063],0x422519,[0,a,0])
      for(let i=-6;i<=6;i++){
        const u=i*.038
        crown.box(pos(u,.049,reach-.005),[.036,.052,.021],ivory,[0,a,0])
        inlay.box(pos(u,.049,reach-.017),[.035,.051,.014],backs,[0,a,0])
      }
    }
    for(let i=0;i<8;i++)for(let j=0;j<2;j++){
      const u=i*.042-.151
      if(!side)continue
      crown.box(pos(u,.011+.029*j,reach-.069),[.039,.019,.054],ivory,[0,a,0])
      inlay.box(pos(u,.025+.029*j,reach-.069),[.04,.009,.054],backs,[0,a,0])
    }
  }
  k.mesh(crown,k.porcelainPaint,top)
  k.mesh(inlay,k.porcelainPaint,top)
  k.mesh(around,k.bare,top)
  const felt=k.own(new T.MeshStandardMaterial({color:0x17483c,map:k.own(k.air.plaster.clone()),roughness:.948}))
  felt.map!.repeat.set(1.7,1.7)
  felt.map!.needsUpdate=true
  const table=new T.Mesh(k.own(new T.CylinderGeometry(.515,.516,.006,72)),felt)
  table.receiveShadow=true
  top.add(table)
  const trim=new Form()
  trim.line(78,u=>[Math.sin(tau*u)*.513,.005,Math.cos(tau*u)*.513],.004,0xcc9c56)
  k.mesh(trim,k.detail,top)
  const materials=new Map<number,T.MeshBasicMaterial>()
  const body=k.own(new RoundedBoxGeometry(.04,.021,.055,2,.003))
  const foot=k.own(new RoundedBoxGeometry(.04,.018,.055,1,.002))
  const plane=k.own(new T.PlaneGeometry(.038,.052))
  const ivoryMat=k.finish(0xffedb8,undefined,[1,1],.29)
  function art(n:number){
    let m=materials.get(n)
    if(!m){
      const map=k.own(texture(c=>tileArt(c,n),184,246))
      map.wrapS=map.wrapT=T.ClampToEdgeWrapping
      map.anisotropy=8
      m=k.own(new T.MeshBasicMaterial({map,color:0xf5efdf}))
      materials.set(n,m)
    }
    return m
  }
  const pieces=Array.from({length:17},(_,i)=>{
    const root=new T.Group()
    const face=new T.Mesh(plane,art(0))
    const back=new T.Mesh(foot,k.finish(backs))
    const bone=new T.Mesh(body,ivoryMat)
    face.rotation.x=-quarter
    face.position.y=.0315
    bone.position.y=.0209
    back.position.y=.01
    for(const m of [back,bone])m.receiveShadow=m.castShadow=true
    root.add(back,bone,face)
    top.add(root)
    const shadow=k.shade([0,.004,0],.078,.103,.745,top)
    return {root,face,shadow,i}
  })
  const match={
    active:false,selected:-1,draw:-1,hint:-1,won:false,
    lesson:lesson(k.world.lead,day(k.world.now)),round:0,
    points:pieces.map(()=>new T.Vector3()),
    deal(l:TileLesson){
      match.lesson=l
      match.selected=match.draw=match.hint=-1
      match.won=false
    },
    position(camera:T.PerspectiveCamera,buttons:NodeListOf<HTMLElement>,width:number,height:number){
      if(!match.active)return
      for(let i=0;i<buttons.length;i++){
        const el=buttons[i]
        const p=match.points[i]
        pieces[i].face.getWorldPosition(p).project(camera)
        const u=(p.x+1)*width*.5,v=(1-p.y)*height*.5
        const pix=height/(Math.tan(camera.fov*pi/360)*2)
        const span=.042*pieces[i].root.scale.x*pix/(i>=14?.819:.733)
        el.style.width=span+'px'
        el.style.height=span*1.32+'px'
        el.style.transform='translate3d('+u.toFixed(1)+'px,'+v.toFixed(1)+'px,0) translate(-50%,-50%)'
      }
    },
    layout(w:number,h:number){
      const narrow=w/h<.877
      const rack=w/h<.69
      compact=rack
      const height=rack?Math.min(1.234,.506/(w/h)):Math.max(.586,.795/(w/h))
      return {zoom:Math.atan(height/.834*.5)*360/pi/(narrow?79:61),tilt:rack?-1.197:-1.225}
    }
  }
  let compact=false
  k.animation.push(t=>{
    const narrow=match.active&&compact
    const angles=match.won?exchange(match.lesson,match.selected,match.draw):null
    const values=angles?[...angles.flat(),...match.lesson.draw]:[...match.lesson.hand,...match.lesson.draw]
    for(const {root,face,shadow,i} of pieces){
      const draw=i>=14
      const pick=draw?i===14+match.draw:i===match.selected
      const size=draw?1.535:narrow?1.234:1
      const u=draw?(i-15)*.111:narrow?(i%7-3)*.055:(i-6.5)*.0438
      const a=draw?-.069:narrow?.089+.107*Math.floor(i/7):.094
      const lift=match.active&&!match.won&&pick?.041:0
      const h=lift+(match.active&&match.hint===i?.016+.006*Math.sin(t*5):0)
      root.visible=shadow.visible=!draw||!angles||i!==match.draw+14
      root.position.set(u,.005+h,a)
      shadow.position.set(u,.0056,a-.002)
      shadow.scale.set(size,size,size)
      root.scale.setScalar(size)
      root.rotation.x=match.active?.074:0
      face.material=art(values[i])
    }
  })
  return match
}
