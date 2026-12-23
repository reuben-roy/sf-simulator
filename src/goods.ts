import * as T from 'three'
import {Form,tau} from './workshop'
import {model,type Item} from './furniture'
import {RoomKit,pi,quarter} from './room-kit'
import {type V} from './geometry'
import {seeded} from './terrain'

type Random=()=>number
const ink=0x30271f,oak=0xb18353,green=0x4b632d,stem=0x43301c
const sample=(r:Random,tones:number[])=>tones[Math.floor(tones.length*r())]

export function flowers(f:Form,x:number,y:number,z:number,r:Random,scale=1,count=19,bucket=true){
  const p=(a:number,b:number,c:number):V=>[x+a*scale,y+b*scale,z+c*scale]
  if(bucket){
    f.rod(p(0,.008,0),p(0,.311,0),.098*scale,0x566765,15,.144*scale)
    f.rod(p(0,.294,0),p(0,.319,0),.153*scale,0x85908a,16)
    f.oval(p(0,.302,0),[.14*scale,.01*scale,.14*scale],0x212d1a,undefined,false)
  }
  const colors=[[0xebaf35,0xf7dc4b,0xffc237],[0xd15c4a,0xff6f68,0xa63335],[0xe5d2bc,0xfff3ee,0xffe0b7],[0xf8959c,0xe2acc6,0xc35279]]
  const palette=colors[Math.floor(r()*colors.length)]
  for(let i=0;i<count;i++){
    const a=i*2.3999+r()*.113,d=.24*Math.sqrt(i/count),dx=Math.cos(a)*d,dz=Math.sin(a)*d
    const h=.847-.97*d+r()*.121
    const end=p(dx,h,dz)
    f.rod(p(dx*.41,bucket?.236:0,dz*.41),end,.0043*scale,0x55692a,4,.0028*scale)
    for(let j=0;j<3;j++){
      const rot=a+pi*.5+j*2.11,l=.44+.081*j
      f.oval(p(dx*l+.049*Math.sin(rot),h*l+.144,dz*l+.049*Math.cos(rot)),[.019*scale,.088*scale,.006*scale],j%2?green:0x758034,[.681,rot,-.15],false)
    }
    if(r()<.105)continue
    const color=sample(r,palette),radius=.018+r()*.012
    for(let j=0;j<8;j++){
      const v=j*pi*.25
      const D=.031
      const op=.968*d*2.81
      const down=op*(Math.cos(v-a)+.11)
      f.oval(p(dx+D*Math.cos(v),h-D*down,dz+D*Math.sin(v)),[radius*.848*scale,.012*scale,.045*scale],
        j%2?color:sample(r,palette),[.033+down,pi*.5-v,.317],false)
    }
    f.oval(end,[.025*scale,.023*scale,.025*scale],0x85431b,undefined,false)
  }
}

const colors=[
  [0xc33822,0xab2918,0xe45928,0xbc3726],
  [0xf8c440,0xe99d17,0xffd84d,0xfed346],
  [0x72913a,0xb7c273,0x8f9f3b,0x93a336],
  [0xed7d10,0xfd881c,0xe57318,0xfea030],
  [0x40342e,0x363d1e,0x494624,0x484a23],
  [0x70442e,0x8b573e,0xaf6c3e,0x9a6137],
]
function produce(f:Form,x:number,y:number,z:number,t:number,r:Random){
  const c=sample(r,colors[t])
  const scale=.86+.25*r(),h=.047*scale
  const phi=r()*tau
  const skin=t===1||t===4
  if(t===5){
    f.oval([x,y+h*.42,z],[h*.959,h*.475,h],0xdbcba5,[.074,phi,.1],false)
    f.oval([x,y+h,z],[h*1.14,h*.678,h*1.219],c,[.164,phi,.1],false)
    return
  }
  f.oval([x,y+h,z],[.046*scale,h,.049*scale],c,[.107,phi,.061],false)
  if(skin){
    const tip:V=[x+.041*Math.cos(phi),y+.063*scale,z-.041*Math.sin(phi)]
    f.oval(tip,[.039,.034,.034],c,[0,phi,.17],false)
  }else{
    const a:V=[x+.012,y+h*2.233,z+.012]
    f.rod([x,y+h*1.747,z],a,.0026,stem,4)
    if(r()>.46)f.oval(a,[.033,.004,.012],r()>.4?green:0x697a2d,[0,phi,.34],false)
  }
}

export function crate(f:Form,x:number,y:number,z:number,w:number,d:number,fill:number,r:Random){
  const wood=sample(r,[0x9d623d,0xbe8657,0xcc9d67,0xa97846])
  const base=fill===-2?.096:.149
  f.box([x,y+.013,z],[w,.026,d],oak)
  f.box([x,y+base*.462,z],[w-.035,base*.881,d-.036],fill<0?wood:ink)
  for(const s of [-1,1]){
    for(const j of [1,3]){
      const h=y+.258*j*base
      f.box([x,h,z+d*s*.5],[w,.43*base,.02],wood)
      f.box([x+w*s*.5,h,z],[.02,.43*base,d],wood)
    }
    for(const t of [-1,1])f.box([x+(w/2-.023)*s,y+base*.541,z+(d/2-.021)*t],[.043,base*1.078,.042],0xc19966)
  }
  if(fill<0)return
  const nx=Math.floor(w/.108),nz=Math.floor(d/.113)
  for(const layer of [0,1]){
    for(let i=0;i<nx-layer;i++)for(let j=0;j<nz-layer;j++){
      if(layer&&r()<.43)continue
      produce(f,x+((i+.5+layer*.5)/nx-.5)*w+(r()-.5)*.018,
        y+.121+layer*.062+r()*.011,z+((j+.5+layer*.5)/nz-.5)*d+(r()-.5)*.017,fill,r)
    }
  }
}
export function loaves(f:Form,x:number,y:number,z:number,r:Random,n=5){
  const side=r()>.5?1:-1
  for(let i=0;i<n;i++){
    const a=x+.105*(i-(n-1)*.5)
    const b=z+.017*r(),angle=(r()-.5)*.123
    const color=sample(r,[0xb87a34,0xbe7128,0xce7824,0xde9341])
    f.oval([a,y+.041,b],[.049,.046,.296],color,[0,angle,0])
    for(let j=-2;j<=2;j++){
      const d=j*.094
      f.oval([a+angle*d,y+.044+.043*Math.sqrt(1-d*d/.089),b+d],[.028,.0036,.012],0xe8b66e,[0,-side*.544,.127],false)
    }
  }
}

export function preserves(f:Form,x:number,y:number,z:number,r:Random,label=0xe3d7c0){
  const pulp=sample(r,[0x672923,0xa24612,0x613c0d,0xc96c19])
  f.rod([x,y,z],[x,y+.119,z],.048,pulp,12)
  f.rod([x,y+.021,z],[x,y+.096,z],.049,label,12)
  f.rod([x,y+.113,z],[x,y+.128,z],.05,0xc59c51,12)
  f.oval([x,y+.128,z],[.049,.002,.049],0xd7b16e,undefined,false)
  for(let j=0;j<3;j++)f.rod([x,y+.051+j*.008,z],[x,y+.054+j*.008,z],.04976,j?0x856947:0x964532,10)
}

export function bookstall(f:Form,x:number,y:number,z:number,r:Random,width:number){
  const colors=[0xb04c32,0xd2c6a6,0xb67339,0xbda476,0x486b5f,0x372a22,0x25333d,0x436181,0x978976]
  for(let a=z-width/2+.03;a<z+width/2-.025;){
    const h=.187+r()*.124,d=.019+r()*.039
    f.box([x,y+h/2,a],[.187,h,d],sample(r,colors))
    for(const v of [.13,.867,.819])f.box([x,y+h*v,a],[.189,.005,d*.93],0xb49c68)
    a+=d+.003
  }
}

export function priceTag(k:RoomKit,x:number,y:number,z:number,name:string,value:string,yaw=0){
  const angle:V=[-.171,yaw,0]
  k.carpentry.box([x,y,z],[.276,.174,.017],0x544032,angle)
  k.decal([x+Math.sin(yaw)*.012,y+.0015,z+.012*Math.cos(yaw)],.256,.157,g=>{
    g.fillStyle='#24332e';g.fillRect(0,0,384,240)
    g.fillStyle='#f4ecd1';g.textAlign='center'
    g.font='italic 58px Georgia';g.fillText(name,192,84,342)
    g.fillStyle='#f5d796';g.font='bold 72px Georgia';g.fillText(value,192,182,358)
    g.strokeStyle='#bfb792';g.strokeRect(9,9,366,222)
  },angle,k.static,384,240)
}

// Identical scans share their buffers. Combine repeated copies into one
// draw per material to keep the market affordable at street density.
export function stock(k:RoomKit,items:{where:V;scale:number;yaw:number;roll?:number;tint?:number}[],kind:Item,parent:T.Group=k.static){
  if(!items.length)return
  const full=new T.Matrix4(),dummy=new T.Object3D()
  const setup=model(kind).then(({root:holder})=>{
    if(k.aborted)return
    holder.updateMatrixWorld(true)
    const all:T.Mesh[]=[]
    holder.traverse(o=>{if(o instanceof T.Mesh)all.push(o)})
    for(const mesh of all){
      const group=new T.InstancedMesh(mesh.geometry,mesh.material,items.length)
      const local=full.copy(holder.matrixWorld).invert().multiply(mesh.matrixWorld)
      for(const [i,{where,scale,yaw,roll,tint}]of items.entries()){
        dummy.position.set(...where);dummy.rotation.set(0,yaw,roll||0,'YXZ');dummy.scale.setScalar(scale)
        if(tint!==undefined)group.setColorAt(i,new T.Color(tint))
        dummy.updateMatrix()
        group.setMatrixAt(i,dummy.matrix.multiply(local))
      }
      group.castShadow=group.receiveShadow=true
      parent.add(group);k.own(group)
    }
  })
  k.setups.push(setup)
}

export function produceStand(k:RoomKit,x:number,z:number,h:number,side:number,stocking:number){
  const f=k.carpentry,rand=seeded(4147+stocking*78+Math.floor(x*21+z*997))
  const labels=['Tomatoes','Meyers','Pears','Satsumas','Hass','Shiitakes']
  for(let i=0;i<3;i++){
    const c=(i+stocking)%6
    const a=z+(.644*(i-1))
    crate(f,x,h,a,.728,.608,c,rand)
    priceTag(k,x-.362*side,h+.131,a,labels[c],['$3 / lb','$1','$2.75','$4 / lb','$2 ea.','$6'][c],-quarter*side)
  }
}
