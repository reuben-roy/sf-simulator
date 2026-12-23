import * as T from 'three'
import {terrace} from './cove'
import {Form} from './workshop'
import {ground,seeded} from './terrain'
import type {V} from './geometry'

const ivory=0xe8e5d8,pearl=0xb1b5af,grey=0x70787a,black=0x272933,gold=0xd59e39
const pi=Math.PI
function body(){
  const f=new Form()
  f.oval([0,0,.011],[.087,.091,.193],ivory,[.117,0,0])
  f.oval([0,.047,-.018],[.079,.054,.166],grey,[.094,0,0])
  f.oval([0,.047,.133],[.067,.078,.099],ivory,[-.38,0,0])
  f.oval([0,.094,.191],[.055,.057,.076],0xf7f5ec,[-.038,0,0])
  f.rod([0,.081,.224],[0,.077,.313],.022,gold,9,.009)
  f.rod([0,.078,.304],[0,.061,.314],.011,gold,8,.003)
  f.oval([0,.066,.291],[.0107,.007,.009],0xac2917,undefined,false)
  for(const s of [-1,1]){
    f.oval([.047*s,.104,.216],[.009,.012,.012],gold,undefined,false)
    f.oval([.05*s,.104,.216],[.007,.009,.009],0x101217,undefined,false)
    for(let i=0;i<5;i++){
      const x=i*.019*s
      f.face([x*.31,.023,-.136],[x,.033,-.326+i*.006],[x+.023*s,.036,-.319+i*.006],[x*.56,.003,-.117],i%2?ivory:0xcfcec4)
    }
  }
  return f
}
function wing(side:number,outer:boolean){
  const f=new Form()
  // A cambered leading edge and individual overlapping primary feathers.
  const airfoil=(u:number,v:number):V=>{
    const leading=outer?-.106*u-.104*u*u:.119*u
    const chord=outer?.228-.209*Math.pow(u,1.455):.267-.042*u
    return [side*u*(outer?.418:.371),.043*Math.sin(pi*v)*(outer?1-.8*u:1)-.03*v+.012*Math.sin(u*pi),leading-chord*v]
  }
  f.grid(8,5,(u,v)=>airfoil(u,v*.744),outer?0x969b9b:grey)
  f.grid(8,2,(u,v)=>airfoil(u,v*.733+.012),0xd3d2c9)
  for(let i=0;i<10;i++){
    const row=(u:number,t:number):V=>{
      const p=airfoil((i+u)/10,.48+.52*t)
      p[1]-=.003*Math.sin(u*pi)
      p[2]-=(.019+Math.sin(Math.PI*u)*.021+Math.cos(i*1.13)*.009)*t
      p[0]+=t*side*(outer?.035:.012)
      return p
    }
    const c=outer&&i>3?black:i%3?pearl:0x9da6a6
    f.grid(2,2,row,c)
    f.grid(2,1,(u,t)=>row(u,.89+.11*t),outer&&i>6?ivory:outer&&i>3?black:ivory)
  }
  return f
}
function roost(){
  const f=new Form()
  for(const s of [-1,1]){
    f.oval([.069*s,.026,-.063],[.031,.061,.172],grey,[.132,s*.21,.1],false)
    f.oval([.05*s,.046,-.202],[.029,.029,.139],black,[.119,s*.21,.114],false)
    f.rod([.046*s,-.034,0],[.043*s,-.128,-.021],.014,0xcb957c,5,.009)
    f.rod([.043*s,-.128,-.021],[.042*s,-.224,.008],.01,0xd6947a,6,.007)
    f.face([s*.042,-.221,.008],[s*.014,-.223,.067],[s*.072,-.224,.062],[s*.059,-.222,.012],0xca8470)
  }
  return f
}

type Coast={x:number;z:number;az:number;rest:number[][]}
const places:Coast[]=[
  {x:-7981,z:1021,az:-1.69,rest:[[-7986.42,1019.25,-.336],[-7988.07,1018.87,-.797],[-7992.47,1014.26,2.319],[-8017.28,1029.86,-.367],[-8058.67,1004.82,-.514]]},
  {x:-3212,z:-3930,az:-2.255,rest:[[-3218.47,-3939.61,-.782],[-3223.96,-3930.33,1.183],[-3242,-3937.09,1.494]]},
  {x:-179,z:-4110,az:-2.89,rest:[[-181.55,-4115.12,.843],[-178.77,-4114.35,-1.064],[-207.26,-4138.18,1.367]]},
  {x:2246,z:-2759,az:2.25,rest:[ [2252,-2761.5,1.34],[2252.386,-2761.019,-2.556] ]},
]

export function gulls(){
  const root=new T.Group()
  root.name='Gulls'
  const n=19
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const instances:T.InstancedMesh[]=[]
  function make(f:Form){
    const mesh=new T.InstancedMesh(f.mesh(mat).geometry,mat,n)
    mesh.frustumCulled=false
    mesh.castShadow=true
    mesh.receiveShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    instances.push(mesh)
    root.add(mesh)
    return mesh
  }
  const bird=make(body()),fold=make(roost())
  const wings=[-1,1].map(s=>({side:s,elbow:make(wing(s,false)),tip:make(wing(s,true))}))
  const trunk=new T.Object3D(),base=new T.Matrix4(),bend=new T.Matrix4(),temp=new T.Matrix4()
  const r=seeded(6719)
  const flock=Array.from({length:n},(_,i)=>({
    h:i<9?4+r()*5:10+r()*14,off:i<9?14+r()*41:55+r()*58,
    ratio:.34+.29*r(),rx:10+51*r(),s:i%2?-1:1,f:4.7+r()*3.1,phase:r()*2*pi,
    scale:r()*.274+.85,escape:-1000,turn:0,
  }))
  let active:Coast|undefined
  function tick(time:number,x:number,z:number){
    const place=places.find(p=>Math.abs(p.x-x)<258&&Math.abs(p.z-z)<239)
    root.visible=!!place
    if(!place)return
    if(active!==place)for(const b of flock)b.escape=-1000
    active=place
    for(const mesh of instances)mesh.count=0
    const ax=Math.sin(place.az),az=Math.cos(place.az)
    for(let i=0;i<n;i++){
      const b=flock[i],t=time+b.phase
      let standing=false
      let flap=(.04+.871*T.MathUtils.smoothstep(Math.cos(t*1.039+i),.144,.891))
      const wave=(13.4+.157*b.f)*t+i*.541
      const perch=place.rest[i]
      if(perch){
        const [u,v,angle]=perch
        const range=Math.hypot(x-u,z-v)
        if(range<3.16&&time-b.escape>14){
          b.escape=time;b.turn=Math.atan2(u-x,v-z)+.33*b.s
        }
        const dt=time-b.escape,theta=b.turn
        const aloft=dt<12.2
        const airborne=aloft?Math.min(1,dt*.71,(12.2-dt)*.639):0
        const s=aloft?dt*2*pi/12.2:0
        const forward=13*Math.sin(s),side=b.s*9.4*(1-Math.cos(s))
        const px=u+Math.sin(theta)*forward-Math.cos(theta)*side,pz=v+Math.cos(theta)*forward+Math.sin(theta)*side
        const height=ground(px,pz)+(terrace(px,pz)??-.08)+.224*b.scale
        standing=!aloft
        trunk.position.set(px,height+airborne*(3.61+.736*Math.sin(t*2.24)),pz)
        const bank=aloft?-.365*b.s:0
        trunk.rotation.set(aloft?-.308*(1-airborne)*Math.cos(s*.5):.031*Math.sin(t*2.427)+.318*Math.pow(Math.max(0,Math.cos(t*2.515)),7),
          aloft?theta-Math.atan2(9.4*b.s*Math.sin(s),13*Math.cos(s)):angle+.23*Math.sin(t*1.046),bank,'YXZ')
        flap=(1-airborne)+flap*airborne
      }else{
        // A curved path round the beach. Velocity determines yaw and bank.
        const turn=b.phase+b.s*b.f*time/b.rx
        const forward=b.off+b.ratio*b.rx*Math.sin(turn),lateral=b.rx*Math.cos(turn)
        const vx=ax*b.ratio*Math.cos(turn)+az*Math.sin(turn),vz=az*b.ratio*Math.cos(turn)-ax*Math.sin(turn)
        const bank=-b.s*(.145+.383*Math.abs(Math.cos(turn))**3)
        const px=place.x+ax*forward-az*lateral,pz=place.z+az*forward+ax*lateral
        const y=Math.max(.39,ground(px,pz),ground(place.x,place.z)-5.13)
        trunk.position.set(px,y+b.h+1.396*Math.sin(t*.764+.26*i)+.073*flap*Math.sin(wave-1.4),pz)
        trunk.rotation.set(-.104*Math.cos(t*.764+.26*i),Math.atan2(b.s*vx,b.s*vz),bank,'YXZ')
      }
      trunk.scale.setScalar(b.scale)
      trunk.updateMatrix()
      bird.setMatrixAt(bird.count++,trunk.matrix)
      if(standing)fold.setMatrixAt(fold.count++,trunk.matrix)
      else for(const {side,elbow,tip} of wings){
        const up=.204+flap*.79*Math.sin(wave)+.031*Math.cos(t*3.24)
        const outer=-.396+flap*.43*Math.sin(wave-1.42)
        base.makeRotationZ(side*up).setPosition(.034*side,.031,.074).premultiply(trunk.matrix)
        bend.makeRotationZ(side*outer).setPosition(.371*side,0,.119)
        elbow.setMatrixAt(elbow.count++,base)
        tip.setMatrixAt(tip.count++,temp.multiplyMatrices(base,bend))
      }
    }
    for(const mesh of instances)mesh.instanceMatrix.needsUpdate=true
  }
  return {root,tick}
}

export function nearWater(x:number,z:number){
  return places.some(p=>Math.abs(p.x-x)<256&&Math.abs(p.z-z)<236)
}
