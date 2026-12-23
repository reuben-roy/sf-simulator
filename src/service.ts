import * as T from 'three'
import {type RoomKit,type Spot} from './room-kit'
import {type V} from './geometry'
import {Form} from './workshop'
import {tables,tableHigh} from './dining'
import {dishes,type Dish} from './teahouse'
import {sculptedHands} from './hands'
import {sleeve} from './wardrobe'
import {type Ticket} from './orders'

export type ServiceLine=ReturnType<typeof serviceLine>
export function serviceLine(k:RoomKit,meals:T.Group[]){
  const carried=new T.Group(),hands=new T.Group()
  const tray=new Form(),right=new T.Group(),left=new T.Group()
  const {tone}=sleeve(k.world.lead)
  carried.add(hands)
  hands.add(right,left)
  right.position.set(.201,-.001,.017)
  left.position.set(-.201,-.001,.017)
  left.scale.x=-1
  sculptedHands(k,'tray-hand.bin',[right])
  k.setups.push(k.setups.at(-1)!.then(()=>{
    if(!k.aborted)left.add(right.children[0].clone())
  }))
  const cloth=0x223946
  const nail=new T.Color(tone).lerp(new T.Color(0xffe5c7),.413).getHex()
  for(const s of [-1,1]){
    const pt=(x:number,y:number,z:number):V=>[s*(.201+x),y-.001,z+.017]
    tray.oval(pt(-.023,.025,-.02),[.009,.0023,.0068],nail,[-.39,-.481*s,.13*s])
    tray.path([pt(.048,-.059,.107),pt(.054,-.063,.129),pt(.073,-.083,.203),pt(.089,-.147,.43)],.044,cloth,18,.078)
    for(const j of [0,1,2]){
      tray.rod(pt(.048+.003*j,-.059-.002*j,.101+.01*j),pt(.051+.003*j,-.061-.002*j,.111+.01*j),.045+.002*j,j===1?0xe6d2a2:0x142d34,20)
    }
  }
  tray.box([0,-.008,0],[.402,.016,.369],0x531c10)
  tray.box([0,.001,0],[.39,.003,.345],0xb04729)
  for(const s of [-1,1]){
    tray.box([s*.196,.004,0],[.009,.011,.364],0x532614)
    tray.box([0,.009,.181*s],[.397,.027,.009],0x4d2015)
    tray.box([0,.022,.181*s],[.395,.003,.008],0xc49255)
  }
  k.mesh(tray,k.bare,carried,false)
  carried.visible=false
  const starts=meals.map(x=>x.position.clone())
  const counter:Spot={key:'counter',title:'The counter',ids:['@pass'],at:[-.843,1.083,-4.089],eye:[-.882,1.47,-3.327]}
  const plates:Spot[]=meals.map((m,i)=>({title:dishes[i],key:'dish-'+i,at:[m.position.x,1.105,m.position.z],ids:['@tray']}))
  const delivery=(n:number):Spot=>{
    const {x,z}=tables[n-1]
    return {key:'service-'+n,title:'Table '+n,ids:['@deliver'],at:[x,tableHigh+.094,z],eye:[x,1.471,z+.986]}
  }
  const paper=new T.Group()
  const host=tables[1]
  paper.position.set(host.x+.221,tableHigh+.003,host.z+.212)
  paper.rotation.y=-.36
  k.static.add(paper)
  paper.visible=false
  k.shade([0,.001,0],.203,.293,.64,paper)
  k.box([0,.002,0],[.106,.003,.202],0xe7ddbb,.001,0,paper)
  k.decal([0,.004,0],.102,.198,c=>{
    c.fillStyle='#fff4d8';c.fillRect(0,0,264,514)
    c.textAlign='center'
    c.fillStyle='#18292a';c.font='bold 39px Georgia';c.fillText('MINA’S',132,54)
    c.font='24px monospace';c.fillText('TABLE   02',132,95)
    c.font='18px monospace'
    for(const [i,text] of ['--------------------','2   Jasmine tea     ','1   Shrimp dumplings','1   Pork buns       ','1   Scallion noodles','--------------------','Guests            2'].entries())c.fillText(text,132,144+i*31)
    c.fillStyle='#2d5371';c.font='italic 40px Georgia';c.fillText('Imani',132,394)
    c.strokeStyle='#2d5371';c.lineWidth=3;c.beginPath();c.moveTo(62,411);c.lineTo(203,388);c.stroke()
    for(let i=0;i<47;i++)c.fillRect(38+4*i,456,1+.922*(i*3%4),26)
  },[-Math.PI/2,0,0],paper,264,514)
  let active=-1,wobble=0,lean=.123
  function reset(){
    paper.visible=false
    active=-1
    carried.visible=false
    for(const [i,m] of meals.entries()){
      k.static.add(m);m.position.copy(starts[i])
    }
  }
  function lift(index:Dish){
    active=index
    const meal=meals[index]
    carried.visible=true
    carried.add(meal)
    meal.position.set(0,.005,0)
  }
  function put({table,dish}:Ticket,party:boolean){
    if(table===2)paper.visible=party
    const meal=meals[dish]
    const {x,z}=tables[table-1]
    k.static.add(meal)
    meal.position.set(x,tableHigh+.003,z)
    carried.visible=false
    active=-1
  }
  function sway(phase:number,walking:boolean,ratio:number,tilt:number){
    if(active<0)return
    wobble+=(Number(walking)-wobble)*.136
    const scale=ratio<.87?Math.min(1,ratio*1.27):1
    carried.scale.setScalar(scale)
    const z=ratio<.87?-.607:-.561
    const y=ratio<.87?-.329:-.246
    carried.position.set(-.031+.007*Math.sin(phase)*wobble,y+.006*Math.sin(phase*2)*wobble,z)
    lean+=(Math.min(.4,Math.max(.11,-tilt*.712))-lean)*.16
    carried.rotation.set(lean-.01*Math.sin(phase*2)*wobble,.02*Math.sin(phase)*wobble,.008*Math.sin(phase)*wobble,'YXZ')
  }
  return {carried,counter,delivery,plates,sway,reset,lift,put}
}
