import * as T from 'three'
import {RoomKit,pi,quarter,clamp} from './room-kit'
import {Form,tau} from './workshop'
import type {V} from './geometry'
import {seeded} from './terrain'
import {doors} from './saturday'

const foil=0xb5b7af, ebony=0x363334, gold=0xdcb954
const meat=[0x742b12,0x89331b,0xac5629,0x873a14,0xc27735]
const squash=[0xcf751a,0xd18a2b,0xb56a27,0xe8a036,0xd28111]
import {labels} from './packing'
export const counterX=-4.106,counterY=.916

function pan(k:RoomKit,x:number,z:number,i:number){
  const f=k.carpentry,m=k.hardware,y=counterY
  const vegetable=labels[i]==='Calabaza'
  const r=seeded(57+i*1298),food=vegetable?squash:meat
  const edge=(s:number):V=>[.232*Math.sign(Math.cos(s))*Math.pow(Math.abs(Math.cos(s)),.235),0,.141*Math.sign(Math.sin(s))*Math.pow(Math.abs(Math.sin(s)),.235)]
  m.grid(80,4,(u,v)=>{
    const a=edge(u*tau),d=.921+.117*v+.009*Math.cos(tau*u*40)
    return [x+a[0]*d,y+v*.097,z+a[2]*d]
  },foil)
  m.line(36,u=>{
    const p=edge(u*tau)
    return [x+p[0]*1.034,y+.098,z+p[2]*1.047]
  },.0052,0xc8c8be)
  f.rod([x,y+.044,z],[x,y+.069,z],.124,vegetable?0x923c11:0x51190f,23)
  f.box([x,y+.055,z],[.379,.033,.208],vegetable?0x923c11:0x51190f)
  for(let a=0;a<6;a++){
    for(let b=0;b<3;b++){
      const px=x+(a-2.5)*.066+(r()-.5)*.016,pz=z+(b-1)*.072+(r()-.5)*.011
      f.oval([px,y+.072+r()*.009,pz],[.041,.02+r()*.015,.043],food[Math.floor(r()*food.length)],[r()*.35,r(),.13],false)
    }
  }
  for(let q=0;q<126;q++){
    const u=x+(r()-.5)*.388,v=z+(r()-.5)*.221
    if(q%2===0)f.box([u,y+.094+r()*.009,v],[.024,.006,.009],[0x30441d,0x859137,0x617c29,0xa5ac45][q%3],[r(),r()*tau,.151])
    else f.oval([u,y+.101+r()*.012,v],[.004,.003,.009],q%3?0xffde8e:0xe5b776,[0,r()*tau,0],false)
  }
  for(const s of [-1,1]){
    f.oval([x+s*.174,y+.113,z+(r()-.5)*.121],[.026,.007,.041],0x90a633,[0,.639,.191])
    m.box([x+s*.258,y+.092,z],[.048,.008,.119],foil)
  }
}
function valve(k:RoomKit,x:number,z:number){
  const m=k.hardware,y=1.061
  m.rod([x,.022,z],[x,1.254,z],.026,0x8b5743,14)
  for(const h of [.174,.64,1.182])m.rod([x,h,z],[x,h+.068,z],.043,0x7a5535,12)
  m.rod([x-.247,y,z],[x+.133,y,z],.039,gold,18)
  m.rod([x-.164,y,z],[x-.074,y,z],.073,0xba8146,9)
  const wheel=new T.Group(),ring=new Form()
  wheel.position.set(x-.234,y,z);k.static.add(wheel)
  ring.line(38,u=>[0,.121*Math.sin(u*tau),.121*Math.cos(u*tau)],.015,0xb0261c,9)
  for(let i=0;i<6;i++)ring.rod([.011,0,0],[0,.119*Math.sin(i*pi/3),.119*Math.cos(i*pi/3)],.012,0xc43222,8)
  ring.rod([-.014,0,0],[.015,0,0],.039,0xc43222,13)
  ring.rod([-.024,0,0],[-.013,0,0],.023,0xd9ba62,6)
  ring.rod([-.024,0,-.121],[.018,0,-.121],.018,0xffc772,9)
  k.mesh(ring,k.bare,wheel)
  return wheel
}

export function hotline(k:RoomKit,ready:boolean,empty=false){
  const f=k.carpentry,m=k.hardware,x=counterX,y=counterY
  const steel=k.finish(0xadaea7,undefined,[1,1],.293)
  steel.metalness=.766
  k.box([x,y-.042,0],[1.319,.082,2.942],steel,.026)
  m.box([x,y-.053,0],[1.322,.069,2.944],foil)
  for(const side of [-1,1]){
    for(const a of [-1,1]){
      m.rod([x+.54*a,.018,1.377*side],[x+.54*a,y-.055,1.377*side],.034,foil,10)
      m.rod([x+.54*a,.003,1.377*side],[x+.54*a,.052,1.377*side],.045,ebony,10)
    }
    m.box([x,y-.243,1.377*side],[1.176,.029,.031],foil)
  }
  m.box([x,.244,0],[1.131,.041,2.787],foil)
  k.shade([x,.007,0],2.34,4.71,.652)
  k.block(x,0,1.327,2.963)
  const covers:T.Group[]=[],centers:V[]=[]
  if(!empty)for(let i=0;i<8;i++){
    const u=x+(i<4?.28:-.28),v=(i%4-1.5)*.386
    centers.push([u,y+.119,v])
    const lid=new T.Group()
    const rolled=new Form()
    lid.position.set(u,y+.109,v)
    k.static.add(lid)
    const mat=k.finish(0xb3b7b9,'ash',[.57,.49],.295)
    mat.metalness=.79
    k.box([0,0,0],[.504,.024,.316],mat,.011,0,lid)
    rolled.box([0,.022,0],[.432,.016,.245],0xbebcb2)
    for(const a of [-1,1]){
      for(let j=0;j<4;j++)rolled.box([a*(.162+j*.015),.031,0],[.006,.008,.214],0xcfcbc1)
    }
    k.mesh(rolled,k.detail,lid)
    k.decal([0,.033,0],.162,.092,c=>{
      c.fillStyle=i%2===0?'#fff0c1':'#fffadf';c.fillRect(0,0,352,200)
      c.fillStyle='#34312d';c.textAlign='center'
      c.font='italic bold 64px Georgia';c.fillText(labels[i],176,87)
      c.font='bold 38px Arial';c.fillText('10   /   LUZ',176,155)
    },[-quarter,-quarter,0],lid,352,200)
    covers.push(lid)
    pan(k,u,v,i)
    k.shade([u,y+.002,v],.714,.47,.62)
    lid.visible=!ready
  }
  for(const dir of [-1,1]){
    for(let i=0;i<9;i++){
      m.box([x+.274*dir,y+.009+i*.014,dir*1.124],[.517,.013,.336],foil)
      m.box([x+.274*dir,y+.015+i*.014,dir*1.124],[.489,.007,.302],0x969995)
    }
    k.box([x-.279*dir,y+.066,dir*1.123],[.361,.126,.304],k.finish(dir>0?0x565e55:0xae5b3b,'cloth',[.74,.56]),.032)
  }
  const wheel=valve(k,x-.594,-1.347)
  k.block(x-.747,-1.334,.36,.28)
  const state={wheel,centers,covers,closed:ready?0:1,quantity:ready?0:8,order:Array.from(k.world.wedding?.packing??'',Number),turning:false,camera:0}
  if(ready)k.mark('rescue',[x,y+.147,0],'Get dinner out',['@trays'],[x-1.179,1.838,0],8.9)
  k.animation.push((t,w)=>{
    if(w.wedding?.trays!==undefined||w.now>=doors){
      state.quantity=w.wedding?.trays??8
      state.closed=1
    }
    wheel.rotation.x=-state.closed*2.25*tau
    if(k.leak)k.leak.open=state.closed<.999
    for(const [i,lid]of covers.entries()){
      const packed=state.order.length?state.order.includes(i):i<state.quantity
      const amount=clamp((lid.userData.depth??(packed?1:0))+(packed?.089:-.17),0,1)
      lid.userData.depth=amount
      lid.visible=amount>.001
      lid.position.y=y+.109+(1-amount)*.537
      lid.rotation.z=(1-amount)*-.58
    }
  })
  return state
}
export function packingView(w:number,h:number,open:boolean){
  const ratio=w/h,wide=ratio>.87
  const fov=wide?61:79
  if(open){
    const width=Math.max(.78,.575/ratio)
    const zoom=2*Math.atan(width/1.094)*180/pi/fov
    return {x:counterX-1.375,y:1.194,z:-1.348,yaw:-quarter,tilt:-.236,zoom}
  }
  const az=wide?-quarter:0
  const radius=1.238
  const height=wide?Math.max(1.95,1.793/ratio,h<470?2.639:2.09):Math.max(2.774,1.359/ratio)
  const tilt=-1.368
  const zoom=2*Math.atan(height*.5/radius)*180/pi/fov
  return {x:counterX+Math.sin(az)*radius*Math.cos(tilt),z:Math.cos(az)*radius*Math.cos(tilt),
    y:counterY+.118-radius*Math.sin(tilt),yaw:az,tilt,zoom}
}
