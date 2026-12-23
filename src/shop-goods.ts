import * as T from 'three'
import {RoomKit,pi} from './room-kit'
import {Form} from './workshop'
import {seeded} from './terrain'
import type {V} from './geometry'
import {packages} from './pantry'
import {preserves} from './goods'

const ink=0x23332e,wood=0x74482e,oak=0xb08051,rim=0x978461
type Random=ReturnType<typeof seeded>

export function bags(f:Form,x:number,y:number,z:number,r:Random,n=5){
  for(let i=0;i<n;i++){
    const col=i%2===1?0xd6b484:0xc69d68
    const py=y+i*.01,px=x+.0015*i,pz=z+.005*r()
    f.box([px,py+.005,pz],[.191,.01,.293],col)
    f.box([px,py+.011,pz+.098],[.186,.002,.082],0xab7949)
  }
}
export function paperBag(f:Form,x:number,y:number,z:number,w=.195,h=.324,d=.141,handles=true){
  const kraft=0xb78751,edge=0x966539
  for(const s of [-1,1]){
    f.box([x,y+h*.5,z+s*d*.5],[w,h,.006],kraft)
    f.box([x+s*w*.5,y+h*.5,z],[.006,h,d],0xa67343)
    f.box([x,y+h-.018,z+s*d*.5],[w,.031,.008],edge)
    if(!handles)continue
    f.line(14,t=>[x+w*.243*Math.cos(pi*t),y+h-.022+Math.pow(Math.sin(pi*t),.718)*.099,z+s*d*.539],.0037,edge)
  }
  f.box([x,y+.019,z],[w,.021,d],0x775027)
}

export function bottle(f:Form,x:number,y:number,z:number,r:Random,color:number,tag:number,height=1){
  const high=(.272+.029*r())*height,a=(n:number):V=>[x,y+n*high,z]
  f.rod(a(0),a(.64),.0433,color,10,.0437)
  f.rod(a(.637),a(.75),.0437,color,10,.018)
  f.rod(a(.749),a(.964),.018,color,9,.014)
  f.rod(a(.919),a(1),.019,0xb68642,9,.019)
  f.rod(a(.08),a(.53),.0442,tag,10)
  f.rod(a(.19),a(.262),.0449,color,10)
}
export function dryStore(k:RoomKit,x:number,z:number,width:number,yaw:number,seed=8){
  const unit=new T.Group()
  unit.position.set(x,0,z);unit.rotation.y=yaw
  k.static.add(unit)
  const f=new Form(),jars=new Form(),r=seeded(seed),labels=packages(k,unit)
  f.box([0,1.021,-.204],[width,2.046,.039],0x442f24)
  f.box([0,.11,.033],[width,.211,.441],wood)
  f.box([0,.181,.263],[width,.071,.026],oak)
  for(const side of [-1,1])f.box([side*width*.491,1.083,.03],[.041,2.124,.48],wood)
  for(let j=0;j<=5;j++){
    const y=.239+j*.368
    f.box([0,y,.038],[width,.045,.494],oak)
    f.box([0,y,.278],[width+.038,.053,.025],wood)
    if(j===5)break
    const c=[0xe3c065,0xb54e37,0x3e7773,0xe8d9b6,0xe6ad78,0x436244]
    let i=0
    for(let pos=-width*.5+.135;pos<width*.5-.071;){
      const u=(seed+j*2+Math.floor(i/4))%4,h=y+.024
      const a=pos,b=.19-r()*.046
      if(i%3===1){
        f.box([a,y,.294],[.11,.037,.008],0xecdaca)
        labels.wrap(12+((i+j)%4),a,y-.016,.299,.106,.033)
      }
      if(u===0){
        for(let layer=0;layer<2;layer++){
          preserves(jars,a,h+.13*layer,b,r,c[(j+i)%6])
          labels.wrap((j+Math.floor(i/3))%3,a,h+.13*layer+.021,b,.149,.075,.0507,Math.sin(31*i+layer)*.435)
        }
      }else if(u===1){
        const tone=j%2?0x424827:0x4e231f
        for(const z of [b,b-.112])bottle(jars,a,h,z,r,tone,c[j%6])
        labels.wrap(3+(j+Math.floor(i/4))%3,a,h+.038,b,.119,.097,.046,Math.sin(29*i)*.354)
      }else if(u===2){
        const tone=c[Math.floor(i/3+j)%6],height=.213+.081*r()
        f.box([a,h+.5*height,b-.052],[.124,height,.167],tone)
        labels.wrap(6+(j+Math.floor(i/4))%3,a,h+.006,b+.032,.12,height-.013)
      }else{
        for(let q=0;q<2;q++){
          const t=h+q*.149
          const can=c[(seed+i+j)%6]
          jars.rod([a,t,b],[a,t+.139,b],.055,can,11)
          jars.rod([a,t+.136,b],[a,t+.147,b],.056,rim,11)
          labels.wrap(9+(j+Math.floor(i/4))%3,a,t+.009,b,.167,.119,.0563,Math.sin(7*i+q)*.258)
          jars.oval([a,t+.146,b],[.054,.0018,.054],0xb5ad91,undefined,false)
        }
      }
      pos+=(u===2?.149:.114)+.012*r();i++
      if(r()>.95)pos+=.117
    }
  }
  labels.finish()
  k.mesh(f,k.bare,unit)
  k.mesh(jars,k.porcelainPaint,unit)
  k.shade([0,.003,0],width*1.373,1.451,.75,unit)
  k.block(x,z,width+.051,.588,yaw)
}

export function till(k:RoomKit,x:number,y:number,z:number,yaw=0){
  const root=new T.Group()
  root.position.set(x,y,z);root.rotation.y=yaw;k.static.add(root)
  const f=new Form(),m=new Form()
  f.box([0,.061,0],[.528,.122,.392],0x233036)
  f.box([0,.065,-.193],[.521,.072,.01],0x36454a)
  m.box([0,.07,-.209],[.207,.022,.023],0xa59b89)
  f.box([0,.137,.006],[.478,.043,.361],0xf3e4bf)
  for(let n=-6;n<7;n++)for(let j=0;j<5;j++){
    const h=.169-.009*j
    f.box([n*.031,h+.045,.017-j*.03],[.027,.018,.026],n<-3?0xc25e49:j%3===0?0x908267:0x373932)
  }
  f.box([0,.228,.103],[.451,.198,.108],0xdacca6,[-.331,0,0])
  f.box([0,.244,.036],[.397,.11,.033],ink,[-.331,0,0])
  f.box([0,.271,.151],[.292,.09,.056],ink,[-.331,0,0])
  k.decal([0,.274,.181],.263,.064,g=>{
    g.fillStyle='#182420';g.fillRect(0,0,516,128)
    g.font='bold 91px monospace';g.fillStyle='#b5e88c';g.textAlign='right';g.fillText('0.00',475,96)
  },[-.331,0,0],root,516,128,true)
  k.shade([0,.004,0],.881,.626,.79,root)
  k.mesh(f,k.bare,root);k.mesh(m,k.detail,root)
}
