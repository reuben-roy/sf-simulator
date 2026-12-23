import * as T from 'three'
import type {V} from './geometry'
import {griddle,pickle,tableKnife} from './griddle'
import {tableHands,animateBite} from './table-hands'
import {portions,prepareSpecial} from './specials'
import {Form,tau} from './workshop'
import {revolved,pi,quarter,type RoomKit} from './room-kit'
import {seeded} from './terrain'
import type {Dish} from './neighborhood-counter'

const porcelain=0xfbf3df,trim=0x547977,green=0x628030
const clamp=(x:number)=>Math.max(0,Math.min(x,1))

function noodles(f:Form,id:Dish,r:()=>number,n:number){
  const salad=id==='salad'
  const width=id==='udon'?.0035:.0019
  for(let j=0;j<23;j++){
    const a=tau*(n+r())/3
    const s=.076*r()
    const y=.101+r()*.008
    f.line(13,t=>[Math.sin(a)*s+.016*Math.cos(t*tau+.77*j),y+.002*Math.cos(22*t),Math.cos(a)*s+.014*Math.sin(t*tau)],width,id==='soba'?0xb0865a:0xe7c484,5)
    f.oval([Math.sin(a)*s,y+.003,Math.cos(a)*s],[.008,.0025,.003],j%4?green:0x8ca847,[r(),a,.16])
  }
  if(n===0&&!salad){
    f.oval([-.017,.108,.036],[.031,.012,.037],0xfff2d4,[.294,.11,.084])
    f.oval([-.017,.118,.036],[.019,.011,.019],0xf39821,[.29,.105,.04])
  }
  if(n===1)for(let j=-1;j<=1;j++)f.oval([j*.024,.11,-.038],[.017,.01,.026],id==='udon'?0x834824:0xb46030,[0,.282,.118])
  if(n===2)for(let j=0;j<3;j++)f.box([.047,.122,-.027+j*.021],[.007,.071,.044],0x1c321a,[.147*j,-.35,.371])
}
function bake(f:Form,id:Dish,r:()=>number,n:number){
  if(id==='pear'){
    f.oval([0,.031,0],[.033,.034,.034],0x9fac37)
    f.oval([0,.057,0],[.024,.031,.023],0xa5b241,[0,0,.13])
    f.rod([0,.08,0],[-.009,.098,.005],.0021,0x654520)
    f.oval([.014,.094,.005],[.021,.001,.009],green,[.5,0,.153])
  }else if(id==='loaf'){
    f.oval([(n-1)*.056,.024,(n-1)*.022],[.033,.022,.059],0xab551d,[.12,-.571,.2])
    f.oval([(n-1)*.056,.03,(n-1)*.022],[.032,.022,.055],0xe6b36e,[.1,-.627,.2])
  }else{
    const radius=.019+.016*n
    const coil=(u:number):V=>[Math.sin(u*tau)*radius,.035-n*.005,Math.cos(u*tau)*radius]
    f.line(41,coil,.017,0xc07223,11)
    for(let j=0;j<100;j++){
      const [x,y,z]=coil(r())
      f.oval([x,y+.016,z],[.0018,.001,.0016],j%5===1?0xe9961f:0xf4dfbd,undefined,false)
    }
  }
}

function course(k:RoomKit,id:Dish){
  const r=seeded(2287)
  const rack=new T.Group(),ware=new Form(),crumbs=new Form()
  const cup=id==='coffee'||id==='tea',bowl=id==='soba'||id==='udon'||id==='salad'
  const holder=new T.Group()
  rack.add(holder)
  const sandwich=id==='beef'||id==='cheese'?griddle(k):undefined
  const diameter=cup?.092:.151
  const profile: [number,number][]=[[0,.001],[.048,.001],[.05,.005],[diameter,.018],[diameter,.022],[diameter*.95,.024],[diameter*.7,.01],[.054,.009],[0,.009]]
  revolved(ware,0,0,0,profile,porcelain,64)
  revolved(ware,0,0,0,[[diameter,.021],[diameter*.984,.024],[diameter*.963,.024]],trim,64)
  if(bowl){
    revolved(ware,0,.011,0,[[0,0],[.05,0],[.058,.018],[.089,.055],[.111,.112],[.107,.113],[.083,.06],[.042,.009],[0,.009]],0x1e454b,58)
    revolved(ware,0,.011,0,[[.111,.111],[.112,.116],[.106,.118],[.105,.111]],0xe6aa54,64)
    revolved(ware,0,.011,0,[[0,.087],[.099,.087]],0x8e4826,48)
    for(const s of [0,1])ware.rod([.146,.024,-.062+s*.022],[.167,.015,.171+s*.011],.003,0x732218,8,.005)
  }else if(cup){
    const mug=new Form()
    revolved(mug,0,.01,0,[[0,0],[.036,0],[.043,.012],[.047,.094],[.046,.098],[.042,.098],[.04,.094],[.038,.026],[.027,.009],[0,.009]],porcelain,54)
    mug.line(20,t=>[.042+.034*Math.sin(t*pi),.061+.031*Math.cos(t*pi),0],.007,porcelain,10)
    revolved(mug,0,.01,0,[[.046,.076],[.047,.082]],trim,48)
    k.mesh(mug,k.porcelainPaint,holder)
  }else {
    for(let j=0;j<59;j++){
      const a=r()*tau,d=.067+r()*.072
      crumbs.oval([Math.cos(a)*d,.011+.013*clamp((d-.091)*18),Math.sin(a)*d],[.001+r()*.002,.001,.0017],j%3?0xb27441:0xdda953,undefined,false)
    }
    if(id==='beef'||id==='cheese'){
      pickle(crumbs,r)
      tableKnife(crumbs)

    }
  }
  k.mesh(ware,k.porcelainPaint,rack)
  k.shade([0,.002,0],diameter*2.887,diameter*2.653,.69,rack)
  if(!cup&&!bowl)k.mesh(crumbs,k.bare,rack,false)
  const special=portions(id)
  const count=special??(cup||id==='beef'||id==='cheese'?2:id==='pear'?1:3)
  const pieces=[]
  for(let n=0;n<count;n++){
    const part=new Form(),piece=new T.Group()
    if(cup)holder.add(piece)
    else rack.add(piece)
    if(cup)revolved(part,0,0,0,[[0,.092-n*.035],[.041,.092-n*.035]],id==='tea'?0xba7b2e:0x341611,50)
    else if(bowl)noodles(part,id,r,n)
    else {
      piece.position.y=.012
      if(sandwich){
        sandwich(part,piece,id==='beef',r)
        piece.position.x=-.017
        piece.rotation.y=n?-.18:pi-.176
        piece.position.z=n?.036:-.036
      }else if(special){
        const {x,z,yaw}=prepareSpecial(part,id,r,n)
        piece.position.set(x,.011,z)
        piece.rotation.y=yaw
      }else bake(part,id,r,n)
    }
    k.mesh(part,k.bare,piece)
    pieces.push({piece,base:piece.position.clone(),turn:piece.rotation.y})
  }
  return {pieces,rack,holder,cup,bowl,id}
}

export function placeSetting(k:RoomKit,i:number){
  const bar=i===9,tea=i===5,noodles=i===10
  const point:V=bar?[0,1.014,-1.687]:tea?[1.289,.846,-.937]:noodles?[1.51,.786,-.929]:[1.379,.792,.601]
  const eye:V=[point[0],point[1]+.386,point[2]+.406]
  if(!bar&&!tea&&!noodles){
    k.prop('table',[point[0],0,point[2]],0,[.58,1,.83])
    k.block(point[0],point[2],1.001,.714)
    k.prop('chair',[point[0],.001,point[2]+.701],pi,.972)
    k.block(point[0],point[2]+.701,.536,.536)
  }
  const [x,y,z]=point
  const paper=new Form()
  paper.box([x-.179,y+.002,z],[.118,.004,.218],0xeee2cf,[0,-.07,0])
  paper.box([x-.168,y+.005,z],[.093,.003,.21],0xf4eeda,[0,-.014,0])
  k.mesh(paper)
  const hands=tableHands(k)
  const menu=new Map<Dish,ReturnType<typeof course>>()
  let active:ReturnType<typeof course>|undefined
  let now=0,start=0,bit=-1,index=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  const steam=new T.Group()
  const material=k.own(new T.MeshBasicMaterial({color:0xfff3d0,side:T.DoubleSide,transparent:true,opacity:.093,depthWrite:false}))
  const plume=new Form()
  for(let j=-1;j<=1;j++){
    plume.grid(1,18,(u,v)=>[(u-.5)*.009+Math.sin(v*8+j)*.009+j*.029,v*.125,Math.cos(v*3+j)*.021],porcelain)
  }
  k.mesh(plume,material,steam,false)
  k.scene.add(steam)
  steam.visible=false
  function clear(){
    if(active)active.rack.visible=false
    hands.visible=false
    active=undefined
    steam.visible=false
    bit=-1
  }
  function place(id:Dish){
    clear()
    index=0;start=now
    if(!menu.has(id)){
      const entry=course(k,id)
      k.scene.add(entry.rack)
      menu.set(id,entry)
    }
    active=menu.get(id)!
    active.rack.visible=true
    active.rack.position.set(...point)
    steam.visible=id!=='donut'&&id!=='pear'&&id!=='loaf'&&id!=='salad'&&id!=='bun'
    return active.pieces.length
  }
  function eat(){
    if(!active||index>=active.pieces.length||bit>=0)return
    bit=now
    return ++index
  }
  k.animation.push(t=>{
    now=t
    if(!active)return
    const {rack,pieces}=active
    const arrival=reduced?1:clamp((t-start)*2.77)
    const a=bit>=0&&!reduced?clamp((now-bit)/.65):1
    if(a>=1)bit=-1
    rack.position.set(x,y+Math.sin(arrival*pi)*.017,z-.239*(1-arrival)**2)
    animateBite(active,index,a,hands)
    if(index>=pieces.length&&a===1)steam.visible=false
    steam.position.set(x+.011*Math.sin(t*3),y+.12+.035*Math.sin(t*4)+active.holder.position.y,rack.position.z+active.holder.position.z)
    steam.rotation.y=t*.59
    material.opacity=.058*arrival*(a===1?1:0)
  })
  return {place,eat,clear,eye,point,get active(){return !!active}}
}
