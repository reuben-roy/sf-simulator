import * as T from 'three'
import {RoomKit, pi, quarter, type RoomView} from './room-kit'
import {Form, type Finish} from './workshop'
import {day, here, tod, type World} from './world'
import {seeded} from './terrain'
import type {V} from './geometry'
import type {FinishMap} from './furniture'
import type {Conditions} from './weather'

export function daylight(k:RoomKit,w:World,weather:Conditions){
  const t=weather===3?1095:weather===4?1230:weather===5?508:tod(w.now)
  const night=t>1140||t<364
  const wet=weather===2||weather===4
  const cloud=wet||weather===1
  const late=t>940
  const home=k.home
  const suite=k.kind==='suite'||k.kind==='hotel'
  const {sun,fill,window,interior,air,scene}=k
  const bright=!cloud&&!night
  const hue=late?0xffc085:t<570?0xffe0a7:0xfff3d7
  const open=k.kind==='camp'
  const small=k.kind==='van'
  const daylight=Math.min(1,Math.max(.2,Math.sin((t-335)/880*Math.PI)))
  const elevation=late?.251:Math.max(.347,.54*daylight)
  const d=new T.Vector3(1,elevation,late?-.48:.655).normalize()
  sun.position.copy(d).multiplyScalar(14)
  sun.color.setHex(night?0xacc2ff:cloud?0xcde1ff:hue)
  sun.intensity=night?.24:cloud?1.1:5.05
  fill.color.setHex(night?0x566384:cloud?0xd6e5f2:0xebeef1)
  fill.groundColor.setHex(night?0x926f50:cloud?0xaca59f:0xc4a982)
  fill.intensity=night?.52:open?1.9:cloud?.98:1.39
  window.position.set(k.halfWidth+.53,2.28,-1.5)
  window.color.setHex(night?0x939dc9:cloud?0xc4e0ff:0xfff1d8)
  window.intensity=open?0:night?1.5:small?3.9:bright?15.5:12
  interior.color.setHex(0xffd298)
  interior.position.set(suite?-.4:.2,2.46,k.kind==='music'?-.1:1.07)
  interior.intensity=open?0:small?1.5:night?(home?16:24):cloud?8:home?3.72:6.1
  const glow=scene.getObjectByName('porch') as T.Mesh|undefined
  if(glow)(glow.material as T.MeshBasicMaterial).color.setScalar(night?.28:1)
  air.uniforms.sunVector.value.copy(d)
  air.uniforms.sunWarmth.value.setHex(night?0x020305:bright?hue:0x566b74)
  const backdrop=scene.getObjectByName('horizon') as T.Mesh|undefined
  if(backdrop){
    const m=backdrop.material as T.MeshBasicMaterial
    m.map=night?air.light:air.reflection
    m.color.setScalar(night?.75:wet?1.01:2.93)
  }
  if(k.kind==='music'||k.kind==='mina')interior.color.setHex(0xffb477)
  if(small){window.position.set(.67,1.39,-.51);window.intensity=night?.64:1.28;interior.position.set(-.2,1.564,.54)}
  scene.environmentIntensity=night?.16:home?.26:.33
  scene.fog=new T.FogExp2(night?0x25334a:cloud?0xacb9cd:late?0xe1c09a:0xfaf2e5,night?.012:cloud?.0204:.0097)
  const lamps=scene.getObjectByName('evening')
  if(lamps)lamps.visible=night
  sun.shadow.needsUpdate=true
  return night
}

export function skyline(k:RoomKit){
  if(k.openView)return
  const sky=k.own(new T.MeshBasicMaterial({side:T.BackSide,map:k.air.reflection,depthWrite:false,fog:false}))
  const view=new T.Mesh(k.own(new T.SphereGeometry(128,56,18)),sky)
  view.scale.x=-1
  view.rotation.y=k.world.lead*.87
  view.name='horizon'
  k.scene.add(view)
  const f=new Form(),halo=new Form()
  const random=seeded(k.world.lead*3597)
  const groundLevel=k.kind==='van'?-.54:k.kind==='suite'?-6:k.home?-3.9:-.1
  f.box([17,groundLevel-.22,0],[29,.38,84],0x686561)
  const oak=0x575956
  for(const z of [-8.1,9]){
    f.rod([6,groundLevel,z],[6,groundLevel+11,z],.122,oak,9,.079)
    f.box([6,groundLevel+10.61,z],[1.52,.11,.09],oak)
  }
  for(const x of [5.38,5.72,6.4,6.87])f.line(13,t=>[x,groundLevel+10.71-Math.sin(t*pi)*1.23,-8.1+17.1*t],.016,0x2c2a23)
  for(let i=-4;i<=4;i++){
    const layers=2+Math.floor(random()*(k.kind==='suite'?4:2))
    const tint=[0xbcc1b5,0xc4ad8f,0x957864,0x95a9aa,0xe1ceb5,0x98a590,0xdeb293][Math.floor(random()*7)]
    const x=17+random()*3,z=i*7.73,h=3.25*layers
    const trim=0xeadfcb
    f.box([x+4.2,groundLevel+h/2,z],[8.4,h,7.68],tint)
    f.box([x-.09,groundLevel+h,z],[.36,.27,7.7],trim)
    f.box([x+2,groundLevel+h+1,z+2],[1,2,.62],0x8b7868)
    for(let y=0;y<layers;y++){
      const base=groundLevel+y*3.25
      f.box([x-.5,base+1.62,z-1.35],[.97,3.24,3.74],tint)
      f.box([x-.52,base+.32,z-1.35],[1.18,.17,3.94],trim)
      f.box([x-.52,base+3.19,z-1.35],[1.23,.19,3.94],trim)
      for(let j=0;j<5;j++){
        const u=x-(j<=2?1:.03),a=z+.03+(j-2)*1.13
        f.box([u-.06,base+1.82,a],[.11,2.13,1.09],trim)
        f.box([u-.124,base+1.85,a],[.033,1.88,.913],random()<.42?0x49545b:0x788891)
        f.box([u-.157,base+1.95,a],[.044,.053,.922],trim)
        f.box([u-.13,base+.763,a],[.263,.105,1.11],trim)
        if(random()>.72)halo.box([u-.151,base+1.81,a],[.015,1.79,.854],0xfcd295)
      }
    }
  }
  k.mesh(f,k.bare,k.scene,false).receiveShadow=false
  k.mesh(halo,k.bright,k.scene,false).name='evening'
}

function folds(k:RoomKit,z:number,dir:number,bottom:number,top:number){
  const f=new Form(),x=k.halfWidth-.215
  f.grid(72,12,(u,v)=>{
    const width=.42+.16*(1-v)
    const wind=.009*Math.sin(v*6.2+u*pi*2)
    return [x+Math.sin(u*27+v*.31)*(.034+.012*(1-v))+wind,bottom+v*(top-bottom)+.016*Math.cos(28*u)*(1-v),z+dir*(width*u-.103)]
  },0xffffff,(u,v)=>[1.6*u,6*v])
  const linen=k.own(new T.MeshStandardMaterial({map:k.air.plaster,side:T.DoubleSide,roughness:.96,transparent:true,opacity:.865,color:0xe9e0cc}))
  const curtain=k.mesh(f,linen)
  curtain.receiveShadow=false
}

function pane(k:RoomKit,a:number,b:number,h:number,base:number,curtains:boolean,wood:number){
  const x=k.halfWidth,w=b-a,z=(a+b)*.5,t=h+base
  const f=k.carpentry
  const rim=0xf0eade
  const sections=Math.round(w/.98)
  const sill=[x-.083,base-.02,z] as V
  f.box(sill,[.4,.068,w+.25],rim)
  f.box([x-.023,base-.106,z],[.14,.115,w+.17],wood)
  f.box([x+.04,base/2-.04,z],[.106,base-.07,w+.02],wood)
  f.box([x+.06,(t+k.ceiling)/2,z],[.12,k.ceiling-t,w+.02],wood)
  for(let j=0;j<=sections;j++){
    const v=a+j*w/sections
    f.box([x-.024,base+h/2,v],[.144,h+.085,.075],rim)
    f.box([x-.096,base+h/2,v],[.039,h+.126,.058],rim)
    if(j<sections){
      f.box([x+.027,base+h/2,v+w/(sections*2)],[.038,h,.016],wood)
      f.box([x-.065,base+h*.516+.039,v+w/(sections*2)],[.046,.039,.11],0x857767)
    }
  }
  for(const y of [base+.028,base+h*.516,base+h*.766,t-.042,t+.032,t+.096]){
    f.box([x-.03,y,z],[.127,y===base+h*.766?.024:.072,w+.054],rim)
  }
  for(const edge of [a,b])f.box([x-.061,base+h/2,edge],[.162,h+.207,.147],rim)
  if(curtains){
    const top=t+.19
    k.hardware.rod([x-.212,top,a-.28],[x-.212,top,b+.28],.019,0xb89663,12)
    for(const [z0,d] of [[a,1],[b,-1]]){
      folds(k,z0,d,.17,top-.05)
      for(let j=0;j<9;j++){
        const y=z0+(j*.048-.075)*d
        k.hardware.line(12,u=>[x-.214+Math.sin(u*2*pi)*.038,top-.011+Math.cos(u*2*pi)*.038,y],.0038,0xe1bf88)
      }
    }
  }
}

export function shell(k:RoomKit,floor:FinishMap,wall:number,trim=0xe9e0d4,windowStyle=0){
  const {halfWidth:x,length:z,ceiling:h,carpentry:f}=k
  const sx=x*2,sz=z*2
  const plaster=k.own(new T.MeshStandardMaterial({color:wall,roughness:.96,map:k.own(k.air.plaster.clone())}))
  plaster.map!.repeat.set(2.18,1.13)
  plaster.map!.needsUpdate=true
  plaster.shadowSide=T.DoubleSide
  const base=k.finish(0xffffff,floor,[sx/2.5,sz/2.5],.84)
  const floorMesh=k.box([0,-.053,0],[sx+.24,.1,sz+.24],base,0)
  floorMesh.castShadow=false
  k.box([0,h+.057,0],[sx+.3,.115,sz+.25],0xfaf6e9,0)
  for(const d of [1,-1]){
    k.box([0,h/2,d*(z+.058)],[sx+.13,h,.116],plaster,0)
    f.box([0,.083,d*(z-.019)],[sx,.166,.042],trim)
    f.box([0,.178,d*(z-.022)],[sx,.022,.052],trim)
    for(const [delta,high,width] of [[.032,.19,.064],[.051,.086,.069],[.072,.048,.072]])f.box([0,h-delta,d*(z-width/2)],[sx,high,width],trim)
    f.box([d*(x-.02),.084,0],[.04,.168,sz],trim)
    f.box([d*(x-.023),.173,0],[.052,.017,sz],trim)
    f.box([d*(x-.042),h-.06,0],[.086,.126,sz],trim)
    f.box([d*(x-.077),h-.032,0],[.061,.073,sz],trim)
    k.shade([0,.001,d*z],sx*2,.42,.36)
    k.shade([x*d,.001,0],.42,sz*2,.36)
  }
  k.box([-x-.059,h/2,0],[.118,h,sz],plaster,0)
  const spans=windowStyle===3?[[-z+3.462,-.003],[.304,z-1.004]]:windowStyle===2?[[-z+.59,z-.91]]:windowStyle===1?[[-z+.58,z-1.76]]:[[-z+.72,-.24],[.51,z-.68]]
  const high=windowStyle===3?h-.38:windowStyle===2?h-.45:h-.388,low=windowStyle===3?.892:windowStyle===2?.218:windowStyle===1?.64:.794
  let first=-z
  for(const [a,b] of spans){
    if(a>first)k.box([x+.055,h/2,(a+first)*.5],[.11,h,a-first],plaster,0)
    pane(k,a,b,high-low,low,windowStyle===0,trim)
    first=b
  }
  k.box([x+.055,h/2,(z+first)*.5],[.11,h,z-first],plaster,0)
  skyline(k)
}

export function door(k:RoomKit,x:number,shade=0x64695e){
  const f=k.carpentry,z=k.length
  const trim=0xeee6d5
  f.box([x,1.09,z-.028],[1.013,2.18,.062],shade)
  f.box([x,2.246,z-.054],[1.236,.136,.109],trim)
  for(const d of [-1,1]){
    f.box([x+d*.563,1.09,z-.052],[.111,2.18,.105],trim)
    for(const [base,height] of [[.17,.68],[1.09,.943]]){
      f.box([x+.218*d,base+height/2,z-.064],[.378,height,.024],shade)
      for(const edge of [-1,1]){
        f.box([x+.218*d+.166*edge,base+height/2,z-.083],[.019,height-.046,.021],shade)
        f.box([x+.218*d,base+height/2+(height/2-.032)*edge,z-.083],[.334,.022,.022],shade)
      }
    }
  }
  k.hardware.box([x+.403,.981,z-.081],[.087,.207,.023],0xb59361)
  k.hardware.rod([x+.403,1,z-.096],[x+.403,1,z-.158],.019,0xd6b270,14)
  k.hardware.oval([x+.403,1,z-.163],[.032,.032,.027],0xd1b07a)
  k.mark('exit',[x,1.27,z-.154],'Front door',['@exit'])
}
