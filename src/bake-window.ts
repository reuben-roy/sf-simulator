import * as T from 'three'
import {RoomKit,pi,quarter,revolved} from './room-kit'
import {Form,tau} from './workshop'
import {bakeState,bakeryBatch} from './peaches'
import {person} from './people'
import {pending} from './crossings'
import {atWindow,decodeBake,patterns} from './bakebook'
import {breadPaint,loafSurface} from './crust'
import {fruit} from './orchard'
import {paperBag} from './shop-goods'
import {seeded} from './terrain'
import type {World} from './world'
import type {V} from './geometry'

const brown=0x854d21,brass=0xba9665,white=0xfff1cf
export function pastry(f:Form,g:Form,x:number,y:number,z:number,r:()=>number,hue=0xee8421){
  const base: [number,number][]=[[.001,0],[.049,.002],[.064,.021],[.063,.029],[.056,.032],[.049,.018],[0,.018]]
  f.grid(72,base.length-1,(u,v)=>{
    const [radius,b]=base[Math.round(v*(base.length-1))]
    const a=u*tau,r=radius*(1+.033*Math.cos(24*a))
    return [x+r*Math.cos(a),y+b,z-r*Math.sin(a)]
  },0xcc7f30)
  revolved(f,x,y+.018,z,[[.052,0],[.044,.008],[0,.014]],0xffcd73,24)
  const turn=r()*tau
  for(let j=0;j<11;j++){
    const a=j*tau/11+turn
    const dx=.028*Math.cos(a),dz=-.028*Math.sin(a)
    g.oval([x+dx,y+.029+r()*.002,z+dz],[.03,.007,.0113],j%3===1?0xf3a527:hue,[.049,a+.497,.256],false)
    g.oval([x+1.77*dx,y+.035,z+1.77*dz],[.007,.002,.007],0xbe4b11,[0,a,-.052],false)
  }
  g.oval([x,y+.036,z],[.016,.006,.012],0xdda844,undefined,false)
  for(let n=0;n<9;n++){
    const a=r()*tau,radius=.034+r()*.024
    f.oval([x+Math.cos(a)*radius,y+.036,z+Math.sin(a)*radius],[.002,.001,.0015],white,undefined,false)
  }
}

function tray(k:RoomKit,parent:T.Group){
  const f=new Form(),metal=new Form()
  f.box([0,.018,0],[.634,.027,.469],brown)
  f.box([0,.033,0],[.597,.006,.449],0xffe5bd)
  for(const s of [-1,1]){
    metal.box([s*.318,.029,0],[.009,.043,.485],brass)
    metal.box([0,.029,s*.237],[.641,.04,.009],brass)
  }
  k.mesh(f,k.bare,parent)
  k.mesh(metal,k.detail,parent)
  k.shade([0,.002,0],1.098,.813,.83,parent)
}
function tarts(k:RoomKit,parent:T.Group){
  const f=new Form(),g=new Form(),r=seeded(488)
  for(let i=-1.5;i<2;i++)for(const j of [-1,0,1]){
    pastry(f,g,i*.148,.039,j*.14,r)
    k.shade([i*.148,.037,j*.14],.194,.207,.62,parent)
  }
  k.mesh(f,k.bare,parent);k.mesh(g,k.porcelainPaint,parent)
}
function preserves(k:RoomKit,parent:T.Group){
  const jam=new Form(),tops=new Form(),tag=new Form()
  const jar=k.own(new T.MeshPhysicalMaterial({
    color:0xffdcaa,metalness:.13,roughness:.108,transparent:true,opacity:.201,depthWrite:false
  }))
  const glass=new Form()
  const points:V[]=[]
  for(const i of [-1,0,1])for(const j of [-1,1]){
    const x=.175*i,z=j*.101,y=.037
    revolved(jam,x,y,z,[[0,.005],[.059,.005],[.068,.014],[.068,.14],[.061,.156],[.053,.16],[0,.16]],j===1?0xd76212:0xba490c,24)
    revolved(glass,x,y,z,[[.06,0],[.071,.009],[.071,.15],[.058,.165],[.057,.187]],white,32)
    revolved(tops,x,y,z,[[.059,.166],[.061,.181],[.058,.189],[.05,.19],[.049,.188],[0,.188]],brass,32)
    revolved(tag,x,y,z,[[.072,.041],[.072,.123]],white,28)
    points.push([x,y+.082,z+.073])
    k.shade([x,y+.001,z],.257,.241,.612,parent)
  }
  const label=k.decal([0,0,0],.102,.081,c=>{
    c.fillStyle='#f9e8ca';c.fillRect(0,0,416,319)
    c.textAlign='center';c.fillStyle='#662d1d'
    c.font='italic bold 68px Georgia';c.fillText('Early Bird',208,87,395)
    c.fillStyle='#e26524';c.beginPath();c.arc(208,175,69,0,tau);c.fill()
    c.fillStyle='#436132';c.beginPath();c.ellipse(238,115,42,16,-.341,0,tau);c.fill()
    c.font='bold 46px Georgia';c.fillStyle='#4c3020';c.fillText('PEACH JAM',208,299)
  },[0,0,0],parent,416,319)
  points.forEach((p,i)=>{
    const id=i===0?label:label.clone()
    id.position.set(...p)
    if(i)parent.add(id)
  })
  k.mesh(jam,k.porcelainPaint,parent)
  k.mesh(glass,jar,parent,false)
  k.mesh(tops,k.detail,parent)
  k.mesh(tag,k.bare,parent)
}

function arrived(k:RoomKit,parent:T.Group){
  const f=new Form(),stem=new Form()
  paperBag(f,-.185,.039,-.047,.208,.281,.168,false)
  const {geo,mat}=fruit(k,'peach',34,23)
  for(const [x,z,u,size]of [[.036,.099,3.482,1.423],[.112,-.083,4.449,1.655],[.21,.072,5.126,1.753]]){
    const mesh=new T.Mesh(geo,mat)
    mesh.scale.setScalar(size)
    mesh.rotation.set(.35,u,.073,'YXZ')
    mesh.position.set(x,.037+size*.048,z)
    mesh.castShadow=mesh.receiveShadow=true;parent.add(mesh)
    stem.rod([x,.11,z],[x,.044+size*.104,z],.004,0x563119)
    stem.oval([x+.022,.044+size*.099,z],[.039,.003,.017],0x4a6422,[.05,u,.364],false)
    k.shade([x,.037,z],.285,.263,.68,parent)
  }
  k.mesh(f,k.bare,parent);k.mesh(stem,k.bare,parent)
}
function tag(k:RoomKit,parent:T.Group,at:V,angle:number){
  k.box(at,[.434,.149,.009],0xffedc9,.004,0,parent).rotation.x=angle
  const card=k.decal([at[0],at[1]+.002,at[2]+.006],.426,.143,()=>{},[angle,0,0],parent,864,304)
  const map=card.material.map!
  const c=(map.image as HTMLCanvasElement).getContext('2d')!
  return (title:string,line:string)=>{
    c.fillStyle='#ffedca';c.fillRect(0,0,864,304)
    c.strokeStyle='#b17240';c.lineWidth=4;c.strokeRect(9,9,846,286)
    c.textAlign='center'
    c.fillStyle='#4f2216';c.font='italic bold 108px Georgia';c.fillText(title,432,157,766)
    c.fillStyle='#7b371b';c.font='bold 55px Georgia';c.fillText(line,432,234,742)
    map.needsUpdate=true
  }
}

function story(w:World){
  const batch=bakeryBatch(w)
  if(!batch)return 'A tray of twelve tarts is cooling here. The little ones go to the crew who come in at three.'
  if(pending(w)===batch)return batch.text
  const owner=person(batch.from).name
  switch(bakeState(w)){
    case 'waiting': return owner+' sent three peaches from Pilar’s. The name on the bag is '+person(batch.to).name+'’s.'
    case 'tarts': return owner+'’s peaches are in the window. There’s a thumbprint in the flour on the price card.'
    case 'jam': return 'The morning crew put a spoon in the jar. A small one has a paper tag with '+owner+'’s name on it.'
    default: return 'The last of '+owner+'’s peaches are gone. The crew kept the little handwritten card.'
  }
}
export function fruitTray(k:RoomKit,x:number,y:number,z:number){
  const set=new T.Group()
  set.position.set(x,y,z);set.rotation.y=quarter
  k.static.add(set)
  tray(k,set)
  const baked=new T.Group(),jar=new T.Group(),bag=new T.Group()
  set.add(baked,jar,bag)
  tarts(k,baked)
  preserves(k,jar)
  arrived(k,bag)
  const write=tag(k,set,[.069,.079,.279],-.54)
  k.exhibit('peaches',[x+.046,y+.154,z],'The pastry tray',[x+1.144,y+.861,z-.205],{
    label:'Look at the card',text:story,
    select:(w,a)=>pending(w)?.object==='peaches'&&a.group==='crossing'
  },6.424)
  let step=-1
  k.animation.push((_,w)=>{
    if(step===w.step)return
    step=w.step
    const batch=bakeryBatch(w),state=bakeState(w)
    baked.visible=state!=='waiting'&&state!=='jam'
    jar.visible=state==='jam'
    bag.visible=state==='waiting'
    const from=batch?person(batch.from).name:''
    if(bag.visible)write('For '+person(batch!.to).name,'From '+from+' on Haight')
    else if(jar.visible)write('Early shift jam','Peaches from '+from)
    else if(state==='tarts')write('Peach tarts','Peaches from '+from)
    else write('Apricot tarts','Early Bird  •  Bayview')
  })
}

export function showLoaf(k:RoomKit,x:number,y:number,z:number){
  const set=new T.Group()
  set.position.set(x,y,z);set.rotation.y=-quarter
  k.static.add(set)
  tray(k,set)
  const surface=loafSurface(104)
  const bread=new T.Mesh(k.own(surface.geo),breadPaint(k))
  bread.position.set(0,.069,-.021)
  bread.scale.setScalar(1.39)
  bread.rotation.x=.075
  bread.castShadow=bread.receiveShadow=true
  set.add(bread)
  k.shade([0,.037,0],.608,.544,.654,set)
  const write=tag(k,set,[0,.077,.265],-.51)
  k.exhibit('window-bread',[x-.069,y+.176,z],'The window loaf',[x-1.14,y+.747,z],{
    label:'Read the card',
    text:w=>{
      const latest=atWindow(w)
      if(!latest)return 'The house loaf goes here until a neighbor makes one. There’s fresh dough at the bench by the ovens.'
      return 'Baked by '+person(latest.id).name+'. The scoring opened up in the oven. People coming up Innes can see it from the sidewalk.'
    }
  })
  let before=''
  k.animation.push((_,w)=>{
    const item=atWindow(w)
    const mark=item?item.code+item.id:'house'
    if(mark===before)return
    before=mark
    surface.prepare(item?decodeBake(item.code):{oblong:false,cut:patterns.Cross,heat:1});surface.shape(1)
    if(item)write('Today’s loaf',person(item.id).name+'  •  Early Bird')
    else write('Bake with us','Your loaf could go here')
  })
}
