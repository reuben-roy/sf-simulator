import * as T from 'three'
import {texture,type V} from './geometry'
import {seeded} from './terrain'
import {RoomKit,pi} from './room-kit'
import {crate,stock} from './goods'

type Fruit='peach'|'pear'|'orange'
export type Pick='peach'|'pear'|'orange'|'apple'|'lemon'|'avocado'
const tau=2*pi
const shades={
  peach:['#af3c26','#f6ae50','#ffc677','#ffcf89','#ee8346'],
  pear:['#bcc03d','#d6c754','#c3cc67','#c3bc52','#b29c43'],
  orange:['#b6520e','#ed8225','#ed8b1b','#ff990c','#f49a36']
}

function peel(kind:Fruit){
  const shade=shades[kind]
  return texture(c=>{
    const n=seeded(9348),w=c.canvas.width,h=c.canvas.height
    const a=c.createLinearGradient(0,0,w,0)
    for(const [j,col]of shade.entries())a.addColorStop(j*.20,col)
    a.addColorStop(1,shade[0])
    c.fillStyle=a;c.fillRect(0,0,w,h)
    if(kind==='peach'){
      for(let j=0;j<421;j++){
        const x=w*(n()-.5)*.7,y=(n()-.124)*h,r=12+62*n()
        for(const u of [x,x+w]){
          const g=c.createRadialGradient(u,y,0,u,y,r)
          g.addColorStop(0,'#a8120922');g.addColorStop(1,'#e0670c00')
          c.fillStyle=g;c.fillRect(u-r,y-r,r*2,r*2)
        }
      }
      c.fillStyle='#8e4e2c8a';c.fillRect(w*.5,0,4,h)
    }
    for(let j=0;j<16852;j++){
      const x=n()*w,y=n()*h
      c.fillStyle=n()<.46?'#ffefd52e':kind==='pear'?'#67462257':'#78381230'
      c.fillRect(x,y,1+n()**2*(kind==='peach'?1:2.37),1+n()*1.88)
    }
    const tones=c.createLinearGradient(0,0,0,h)
    tones.addColorStop(0,'#382811a3')
    tones.addColorStop(.05,'#34351334')
    tones.addColorStop(.21,'#ffdfb503')
    tones.addColorStop(.76,'#b78d470c')
    tones.addColorStop(1,'#3b22145b')
    c.fillStyle=tones;c.fillRect(0,0,w,h)
  },512,256)
}

export function fruit(k:RoomKit,kind:Fruit,sides=18,rows=12){
  const geo=k.own(new T.SphereGeometry(1,sides,rows))
  const p=geo.getAttribute('position'),uv=geo.getAttribute('uv')
  for(let i=0;i<p.count;i++){
    const phi=(uv.getX(i)-.5)*tau,r=p.getY(i)
    const x=p.getX(i),z=p.getZ(i)
    const seam=kind==='peach'?Math.pow(Math.max(0,Math.cos(phi)),101)*.062:0
    const indent=kind==='peach'?.238:kind==='orange'?.058:.039
    const edge=1+Math.sin(5*phi)*.021*(r*r)+.019*Math.cos(3*phi+r)
    const width=kind==='pear'?1-.347*r-Math.max(r,0)*.117:kind==='peach'?1+.097*r:1
    const size=.048*width*(edge-seam)
    const h=kind==='pear'?.060:kind==='orange'?.044:.05
    const y=h*(r-indent*Math.pow(Math.max(0,r),18)+.035*Math.pow(Math.max(0,-r),9))
    p.setXYZ(i,x*size+(kind==='pear'?.008*r*r:0),y,z*size*(kind==='peach'?.965:1))
  }
  p.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere()
  const map=k.own(peel(kind))
  const mat=k.own(new T.MeshStandardMaterial({map,roughness:kind==='peach'?.89:.561}))
  return {geo,mat}
}

export function orchard(k:RoomKit,plastic=false){
  const r=seeded(41931)
  const bins=new Map<Pick,Parameters<typeof stock>[1]>()
  const add=(x:number,y:number,z:number,kind:Pick)=>{
    const fruit:Parameters<typeof stock>[1]=bins.get(kind)??[]
    if(plastic)r() // Keep the same fruit arrangement as the wooden crates.
    else crate(k.carpentry,x,y,z,.633,.564,-1,r)
    const pitch=kind==='lemon'?.078:kind==='pear'?.1:kind==='avocado'?.104:.084
    for(let layer=0;layer<=1;layer++)for(let i=0;i<6-layer;i++)for(let j=0;j<5-layer;j++){
      if(layer&&r()<.22)continue
      const a=x+(i-2.5+layer*.5)*.101+(r()-.5)*.017
      const b=z+(j-2+layer*.5)*.106+(r()-.5)*.017
      const high=y+.129+layer*pitch+r()*.011
      const size=.935+r()*.135
      const scan=['apple','lemon','avocado'].includes(kind)
      const scale=size*(kind==='lemon'?1.333:kind==='pear'?.949:1)
      const lift=scan?0:kind==='pear'?.06:.049
      const where:V=[a,high+lift,b]
      const roll=(r()-.5)*(scan?.683:1.341)
      const yaw=r()*tau
      const tint=[0xfff8f3,0xffdabb,0xe6eec1,0xfff0d4,0xf7dfc1,0xf4f5ec][Math.floor(r()*6)]
      fruit.push({where,scale,yaw,roll,tint})
      if(kind==='pear'||kind==='peach'){
        const stem=(height:number):V=>{
          const t=height*Math.sin(-roll)+.006
          return [a+t*Math.cos(yaw),where[1]+height*Math.cos(roll),b-t*Math.sin(yaw)]
        }
        const tip=stem((kind==='pear'?.081:.052)*scale)
        k.carpentry.rod(stem(.032),tip,.00213,0x52280f,5,.0013)
        if(r()<.207)k.carpentry.oval([tip[0]-.013,tip[1],tip[2]],[.031,.0027,.011],0x506731,[.127,yaw,.13],false)
      }
    }
    bins.set(kind,fruit)
  }
  return {add,finish(){
    const dummy=new T.Object3D()
    for(const [name,items] of bins){
      if(name==='apple'||name==='lemon'||name==='avocado'){stock(k,items,name);continue}
      const {geo,mat}=fruit(k,name)
      const group=k.own(new T.InstancedMesh(geo,mat,items.length))
      for(const [i,{where,yaw,roll,scale,tint}]of items.entries()){
        dummy.position.set(...where)
        dummy.scale.setScalar(scale)
        dummy.rotation.set(.1*Math.sin(i),yaw,roll||0,'YXZ')
        dummy.updateMatrix()
        group.setMatrixAt(i,dummy.matrix)
        group.setColorAt(i,new T.Color(tint))
      }
      group.castShadow=group.receiveShadow=true
      k.static.add(group)
    }
  }}
}
