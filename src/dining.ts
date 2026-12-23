import * as T from 'three'
import {RoomKit,revolved,pi,quarter} from './room-kit'
import {type V} from './geometry'
import {Form,tau} from './workshop'
import {seat,type Seat} from './guests'
import {setting,pot,cookedDish,condiments,tea} from './teahouse'

export const tables=Array.from({length:12},(_,i)=>({
  n:i+1,x:[-3.348,-.221,3.082][i%3],z:-2.523+Math.floor(i/3)*2.33
}))
export const tableHigh=.77

export function chair(k:RoomKit,s:Seat,tint=0x482719,cloth=0x6e2e1d){
  const f=k.carpentry
  const [x,y,z]=s.at,a=s.yaw
  const p=(u:number,h:number,v:number):V=>[x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a)]
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      f.rod(p(i*.207,.007,j*.204),p(i*.163,.453,j*.157),.017,tint,7,.023)
    }
    f.rod(p(.169*i,.411,-.163),p(.187*i,.875,-.245),.021,tint,9)
    f.rod(p(.18*i,.184,-.188),p(.18*i,.184,.185),.012,tint,7)
    f.rod(p(-.185,.21,i*.179),p(.185,.21,i*.179),.014,tint,7)
    f.line(12,u=>p(.211*(u*2-1),.876-.018*(2*u-1)**2+.027*i,-.236+.052*(u*2-1)**2),.022,tint,8)
  }
  for(let i=-2;i<3;i++){
    const u=i*.061
    f.rod(p(u,.415,-.168),p(u,.862,-.23+u*u),.009,tint,6)
  }
  f.rod(p(0,.401,0),p(0,.441,0),.234,tint,28)
  f.rod(p(0,.443,0),p(0,.481,0),.229,cloth,28,.218)
  f.line(28,u=>p(.221*Math.cos(u*tau),.466,.221*Math.sin(u*tau)),.004,tint)
  k.shade(p(0,.002,0),.791,.764,.551)
  k.block(x,z,.441,.483,a)
}

export function bistro(k:RoomKit,x:number,z:number,r=.536,height=tableHigh,paint=0x985e3b,stem=0x281d18){
  const p=k.carpentry,m=k.hardware
  revolved(m,x,0,z,[[.28,.01],[.28,.027],[.241,.038],[.147,.045],[.097,.074],[.062,.132],[.052,.175],[.049,height-.2],[.068,height-.146],[.178,height-.095],[.214,height-.081],[.273,height-.058]],stem,34)
  for(const u of [.127,.163,height-.219])m.rod([x,u,z],[x,u+.018,z],.067,0xc0915b,24)
  revolved(p,x,height,z,[[.3,-.094],[r-.064,-.094],[r-.064,-.051],[r-.025,-.048],[r,-.035],[r,-.023]],0x54301f,52)
  const top=k.own(new T.CylinderGeometry(r,r,.031,56))
  const mat=k.finish(paint,'oak',[1.49,1.49],.531)
  const mesh=new T.Mesh(top,mat)
  mesh.position.set(x,height-.0155,z)
  mesh.rotation.y=(x*x+z*z)*3.21
  mesh.castShadow=mesh.receiveShadow=true
  k.static.add(mesh)
  m.line(56,t=>[x+r*Math.cos(tau*t),height-.028,z+r*Math.sin(tau*t)],.003,0xd79a59)
  k.shade([x,.005,z],1.849*r,1.837*r,.875)
  k.shade([x,.003,z],3.08*r,3.055*r,.65)
  k.block(x,z,1.804*r,1.804*r)
}
export function littleCard(k:RoomKit,x:number,y:number,z:number,yaw:number,n:number){
  const f=k.carpentry
  const pos=(u:number,h:number,v:number):V=>[x+u*Math.cos(yaw)+v*Math.sin(yaw),y+h,z-u*Math.sin(yaw)+v*Math.cos(yaw)]
  f.box(pos(0,.012,0),[.142,.024,.072],0x45281b,[0,yaw,0])
  f.box(pos(0,.068,0),[.129,.108,.005],0xffeac0,[0,yaw,0])
  for(const dir of [-1,1])k.decal(pos(0,.071,.0031*dir),.127,.098,c=>{
    c.fillStyle='#f7e8c5';c.fillRect(0,0,264,206)
    c.fillStyle='#ac311d';c.textAlign='center'
    c.font='bold 27px Arial';c.fillText('M I N A ’ S',132,48)
    c.font='bold 127px Georgia';c.fillText(String(n).padStart(2,'0'),132,167)
    c.lineWidth=4;c.strokeStyle='#ab391d';c.strokeRect(8,6,248,195)
  },[0,yaw+(dir===1?0:pi),0],k.static,264,206)
}
export function ribbedLamp(k:RoomKit,x:number,bottom:number,z:number,r=.242,ruby=true){
  const f=k.carpentry,h=r*1.855
  f.rod([x,bottom+h,z],[x,k.ceiling,z],.007,0x281a14,6)
  f.rod([x,k.ceiling-.053,z],[x,k.ceiling,z],.058,0x43372d,12)
  const profile=(v:number)=>r*Math.sqrt(1-((v-.5)*1.85)**2)
  for(let i=0;i<20;i++){
    const u=i/20
    const next=(i+1)/20
    const col=Math.abs(u-.485)
    const tint=ruby?col<.18?0xff6535:col<.301?0xf85d2c:col<.421?0xe24624:0xcb381e:
      col<.19?0xffefcb:col<.31?0xffe2ac:col<.43?0xffc27d:0xe19254
    k.lightbulbs.grid(28,2,(s,v)=>{
      const t=u+(next-u)*v,radius=profile(t)+.0032*Math.sin(v*pi)
      return [x+Math.cos(s*tau)*radius,bottom+h*t,z+Math.sin(s*tau)*radius]
    },tint)
    f.line(28,s=>[x+Math.cos(s*tau)*profile(u),bottom+h*u,z+Math.sin(s*tau)*profile(u)],.0019,ruby?0x852519:0xb4703e,4)
  }
  for(const v of [0,1])f.rod([x,bottom+h*v-.013,z],[x,bottom+h*v+.013,z],r*.429,0x321611,24)
  k.lightbulbs.rod([x,bottom-.015,z],[x,bottom-.013,z],r*.364,0xffefc4,20)
  if(ruby){
    f.rod([x,bottom-.085,z],[x,bottom,z],.004,0xdfb462,6)
    f.oval([x,bottom-.086,z],[.025,.022,.025],0xd4a141,undefined,false)
    for(let i=0;i<12;i++){
      const a=tau*i/12
      f.rod([x+.025*Math.sin(a),bottom-.233,z+.025*Math.cos(a)],[x+.016*Math.sin(a),bottom-.101,z+.016*Math.cos(a)],.008,0x9a2214,4,.005)
    }
  }
}

export function tableSet(k:RoomKit,reception=false){
  const seats:Seat[]=[]
  const g=k.porcelain
  for(const {n,x,z} of tables){
    if(reception&&(n===11||n===10))continue
    const green=n===8,r=.551
    bistro(k,x,z,r,tableHigh,green?0x437067:0xb47445)
    const spin=Math.sin(n*33)*.137
    const edges=[-quarter,quarter]
    for(const side of edges){
      const theta=side+spin
      const s=seat(x,z,theta,.797)
      const right=side>0
      chair(k,s,0x532916,n%3?0x79503c:0x455549)
      if(n===1&&!right)s.reserve=[13]
      if(n===2&&right)s.reserve=[3]
      if(n===2&&!right)s.reserve=[1]
      if(n===8&&!right)s.reserve=[26]
      if(n===2&&right)s.occupant=-12
      if(n===4&&!right)s.occupant=-9
      if(n===5&&right)s.occupant=-3
      if(n===5&&!right)s.occupant=-4
      if(n===6&&right)s.occupant=-8
      if(n===9&&!right)s.occupant=-2
      if(n===9&&right)s.occupant=-1
      if(n===7&&!right)s.occupant=-5
      if(n===7&&right)s.occupant=-6
      if(reception){
        if(n===2&&right)s.occupant=-10
        if(n===5)s.occupant=right?-3:undefined
        if(n===7)s.occupant=right?-5:undefined
        if(n===12)s.reserve=right?[22]:[18]
        if(n===4&&right)s.reserve=[41,10]
      }
      seats.push(s)
      if(!green)setting(k,x,tableHigh,z,theta,r,!!s.occupant)
    }
    if(!green){
      if(n%2)pot(g,x-.022,tableHigh+.003,z-.331,spin)
      condiments(k,x+.027,tableHigh+.003,z+.331,-.068+spin)
      if(n===6||n===9||n===7||n===1)cookedDish(k,n===9?0:n===7?1:2,[x,tableHigh,z],n!==1)
    }
    littleCard(k,x-(green?.267:.179),tableHigh,z-(green?.355:.333),spin+.164,n)
    if(n%3!==0||n===6)ribbedLamp(k,x,2.304+.092*Math.sin(n),z,.207+(n%2)*.021,n%3===1||n===6)
  }
  return seats
}
