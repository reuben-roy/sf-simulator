import * as T from 'three'
import {marketBooths,streetSeats,missionCorner} from './plaza'
import {level,high} from './mission-floor'
import {Form,tau,steel,trim,type Finish,type Finishes} from './workshop'
import {seeded,type XY} from './terrain'
import {bucket} from './blooms'
import {makeFigure} from './figures'
import {onTheBeach} from './pastimes'
import {garland} from './flags'
import type {Print} from './mission-signs'
import type {V} from './geometry'

const poles:Finish=[0xb3b5b1,.668],cream:Finish=[0xede4c6,-.138],wood:Finish=[0xab7a49,-2]
const dirs=[-1,1]
const colors=[0x873734,0x2f5f4c,0xd5ac66]

function awning(f:Form,i:number){
  const tone:Finish=[colors[i],-.105]
  for(const a of dirs)for(const b of dirs){
    const x=1.393*a,z=1.203*b
    f.box([x,1.108,z],[.046,2.295,.043],poles)
    f.box([x,.721,z],[.059,.791,.055],poles)
    f.box([x,.036,z],[.251,.138,.262],0x413f39)
    f.box([x,1.977,z],[.07,.086,.067],trim)
    f.rod([x,2.19,z],[0,2.983,0],.022,poles,5)
    for(const y of [2.194,1.976]){
      f.rod([x,y,z],[0,4.17-y,z],.017,poles,5)
      f.rod([x,y,z],[x,4.17-y,0],.017,poles,5)
    }
  }
  for(let side=0;side<4;side++){
    const a=side*tau/4
    const wide=side%2===0
    const w=wide?3.195:2.848,d=wide?1.424:1.597
    const top=(t:number,v:number,down=0):V=>{
      const x=(t-.5)*w*v,z=d*v
      return [x*Math.cos(a)+z*Math.sin(a),3.217-.916*v-.117*Math.sin(v*Math.PI)*Math.sin(t*Math.PI)+.009*Math.sin(t*41+v*8)-down,z*Math.cos(a)-x*Math.sin(a)]
    }
    f.grid(20,6,(u,v)=>top(u,v),tone)
    for(let k=0;k<9;k++){
      f.grid(4,1,(u,v)=>top((k+u)/9,1,v*(.202+.052*Math.sin(u*Math.PI))),k%2===0?tone:cream)
    }
    f.line(24,t=>top(t,1),.014,cream,4)
  }
  f.box([0,.795,.814],[2.715,.057,.766],wood)
  for(const a of [-1.184,1.184])for(const b of [.517,1.12])f.box([a,.4,b],[.069,.824,.071],poles)
  f.grid(57,6,(u,v)=>[
    2.708*(u-.5),.832-(.714+.014*Math.cos(u*20))*v,
    1.207+(.034*Math.sin(18*Math.PI*u)+.023*Math.sin(91*u))*(.62+v*.38)
  ],[i===0?0x32524c:i===1?0xbd744b:0x30383c,-.117])
  for(const y of [.151,.197]){
    f.line(63,u=>[2.705*(u-.5),y+.014*Math.cos(u*20),1.213+.034*Math.sin(18*Math.PI*u)+.023*Math.sin(91*u)],.0054,0xe4c68b,4)
  }
  f.box([0,2.102,1.453],[1.672,.386,.035],wood)
  f.box([0,2.102,1.467],[1.654,.369,.022],0x3a3131)
  for(let j=0;j<4;j++){
    const y=.044+.076*j
    for(const d of dirs){
      f.box([1.026,y,-.712+d*.313],[.661,.054,.034],wood)
      f.box([1.026+d*.309,y,-.712],[.041,.054,.617],wood)
    }
  }
}

function produce(f:Form){
  const r=seeded(7522)
  for(let n=0;n<4;n++){
    const x=(n-1.5)*.646
    for(const s of dirs){
      f.box([x+s*.293,.917,.814],[.032,.173,.674],wood)
      f.box([x,.892,.814+.298*s],[.682,.121,.036],wood)
    }
    f.box([x,.874,.814],[.588,.05,.645],0x79452c)
    const palette=[[0xec8b29,0xffc950],[0xb42b23,0xdb3e29],[0x88a432,0xcad65a],[0xffc737,0xf8b825]][n]
    for(let tier=0;tier<3;tier++){
      const count=5-tier
      for(let k=0;k<count*count;k++){
        const a=x+(.5-count*.5+k%count)*.111+.01*r()
        const b=.816+(.5-count*.5+Math.floor(k/count))*.109
        const h=.941+tier*.089+r()*.021
        f.oval([a,h,b],[.057,n===3?.067:.056,.06],palette[k%2],[r(),r(),r()],false)
        if(tier===2&&k%2===0){
          f.rod([a,h+.043,b],[a+.008,h+.081,b],.004,0x513514,4)
          f.oval([a+.031,h+.071,b],[.039,.007,.016],0x436125,[.048,r(),.229],false)
        }
      }
    }
  }
}

function paperbacks(f:Form){
  const r=seeded(2391)
  const jackets=[0x962925,0xf4b643,0x324c6f,0xd86e38,0x55735c,0x342c2b,0xe1cc92]
  for(let j=0;j<2;j++){
    for(let n=0;n<4;n++){
      const x=(n-1.5)*.646,z=.619+j*.318
      for(const d of dirs){
        f.box([x+.307*d,.901,z],[.029,.181,.314],wood)
        f.box([x,.865,z+.156*d],[.633,.074,.014],wood)
      }
      let a=-.285
      while(a<.246){
        const w=.025+r()*.037,h=.14+r()*.211
        const c=jackets[Math.floor(r()*jackets.length)]
        f.box([x+a+w*.5,.842+h*.5,z],[w,h,.233],c)
        f.box([x+a+w*.5,.836+h,z],[w*.738,.007,.197],0xf1e8d1)
        f.box([x+a+w*.5,.842+h*.681,z+.118],[w*.465,.071,.002],0xf6d89f)
        f.box([x+a+w*.5,.842+h*.183,z+.118],[w*.644,.011,.003],0xd8af72)
        a+=w+.003
      }
    }
  }
}

function flowers(f:Form){
  const r=seeded(3268)
  const colors=[0xf7b626,0xde6f59,0xfdf6db,0xf29712,0xdb482c,0xd17492,0xffcd32]
  for(let n=0;n<6;n++){
    const x=(n-2.5)*.449
    bucket(f,r,[x,.828,.798+.046*Math.sin(n)],colors[n],n%2?steel:0x664635,.73+.236*r())
  }
  for(const d of dirs){
    bucket(f,r,[d*1.53,-.015,.684],0xf7b02d,0x725035,1.14)
    bucket(f,r,[d*1.524,-.015,1.168],d===1?0xe3dccc:0xcf452b,steel,1.05)
  }
}
function setup(root:T.Group,i:number,kit:Finishes,ink:Print){
  const [x,z,a]=marketBooths[i],y=level(x,z)
  const f=new Form()
  awning(f,i)
  if(i===0)flowers(f)
  if(i===1)produce(f)
  if(i===2)paperbacks(f)
  const seller=f.mesh(kit.paint,['Florista','Fruta','Libros'][i])
  seller.position.set(x,y,z)
  seller.rotation.y=a
  root.add(seller)
  ink.post((['FLORES','FRUTA FRESCA','LIBROS'] as const)[i],[x+1.484*Math.sin(a),y+2.101,z+1.484*Math.cos(a)],1.589,.324,a)
}

export function puestos(root:T.Group,kit:Finishes,ink:Print,shadow:(r:T.Object3D,w:number,h:number)=>T.Mesh,signal:AbortSignal){
  const flags=garland()
  flags.hang(high(12.17,-12.91,5.66),high(30.36,-18.646,5.884),.953,.626)
  flags.hang(high(11.011,-22.622,7.049),high(35.84,-29.174,5.339),.869,.826)
  flags.hang(high(-9.602,11.615,5.753),high(-31.016,14.183,6.233),.831,.799)
  const poles=new Form()
  for(const [x,z,h]of [[12.17,-12.91,5.66],[30.36,-18.646,5.884],[35.84,-29.174,5.339]]){
    poles.rod(high(x,z,-.038),high(x,z,h+.23),.05,0x574936,7,.031)
    poles.oval(high(x,z,h+.23),[.069,.083,.069],0xc88c36,undefined,false)
  }
  const fabric=flags.finish()
  root.add(fabric.group,poles.mesh(kit.paint,'Poles'))
  for(let i=0;i<marketBooths.length;i++)setup(root,i,kit,ink)
  const guests:(Readonly<[number,number,number,number,('sit'|'cup'|'photo')?]>)[]=[
    ...marketBooths.map(([a,b,yaw],i)=>[[-4,-9,-7][i],a,b,yaw] as const),
    [-3,15.311,-13.711,-2.28,'cup'],[-5,12.457,-21.331,1.271,'cup'],
    [-8,30.511,-35.454,2.42],[-2,18.844,-30.973,2.057,'photo'],
    [-11,-24.614,36.417,-2.852,'sit'],[-6,-30.371,9.847,2.712],
    [-1,18.791,streetSeats[0][1],.157,'sit'],[-10,19.628,streetSeats[0][1],-.307,'sit'],
  ]
  const company=guests.map(([id,a,b,angle,task])=>{
    const fig=makeFigure(id)
    fig.root.position.set(...high(a,b,.016))
    fig.root.rotation.y=angle
    const prop=task==='cup'||task==='photo'?onTheBeach(fig,id,angle,task):undefined
    root.add(fig.root);shadow(fig.root,.94,.793)
    const world=missionCorner.at(a,b)
    const dispose=()=>{prop?.dispose();fig.dispose()}
    const pose=(t:number,dt:number,p:XY,moving:boolean)=>{
      const d=Math.hypot(world[0]-p[0],world[1]-p[1])
      fig.root.visible=d<61
      if(!fig.root.visible||(!moving&&d>34))return
      const head=Math.atan2(p[0]-world[0],p[1]-world[1])-missionCorner.yaw
      if(prop)prop.update(t,dt,head,d)
      else if(task==='sit')fig.dine(t,Math.sin(t*1.58+id*4.113)>.51)
      else{
        const turn=head-angle
        const near=d<4.52?Math.max(-.417,Math.min(.417,Math.atan2(Math.sin(turn),Math.cos(turn)))):0
        const aim=angle+near+Math.sin(t*.74+id)*.138
        fig.root.rotation.y+=(aim-fig.root.rotation.y)*(1-Math.exp(-3.21*dt))
        fig.step(t,false)
      }
    }
    return {dispose,pose}
  })
  signal.addEventListener('abort',()=>{for(const member of company)member.dispose()},{once:true})
  let last=-1
  return (t:number,dt:number,p:XY)=>{
    fabric.wave(t)
    const all=t-last>.165
    if(all)last=t
    for(const person of company)person.pose(t,dt,p,all)
  }
}
