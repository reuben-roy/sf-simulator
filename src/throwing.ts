import * as T from 'three'
import {closeLens} from './macro'
import {tabletop,object,colored} from './tabletop'
import {Form,tau} from './workshop'
import {widthAt,limit,type Vessel} from './pottery'
import {grit,turnMaterial,throwMesh} from './stoneware'
import {wheelTable} from './wheel-table'
import {loadHands} from './hands'
import {sleeve} from './wardrobe'
import {seeded} from './terrain'

function fingers(scene:T.Scene,lead:number,finished:()=>boolean){
  const dirt=new T.Color(0xb48360),r=seeded(40536)
  const skin=colored(.576,.01),cloth=colored(.856,.025)
  const {cloth:cotton,tone}=sleeve(lead)
  const hands=new T.Group()
  const painted=new Form()
  const nail=new T.Color(tone).lerp(new T.Color(0xffdbc9),.23).lerp(dirt,.417).getHex()
  painted.oval([.0329,.0451,.0233],[.008,.0039,.0067],nail,[.376,-.43,.338])
  painted.oval([.0134,.0088,.0041],[.0051,.0025,.0066],nail,[.19,.303,.131])
  painted.rod([.116,.041,.119],[.298,.129,.348],.041,cotton,23,.086)
  for(let j=0;j<4;j++){
    const u=j*.006
    const hue=j===2?0xceb598:cotton
    painted.rod([.115+u,.043+u*.45,.117+u],[.12+u,.046+u*.45,.122+u],.043+u*.311,hue,28)
  }
  hands.add(painted.mesh(cloth))
  const second=new T.Group()
  second.scale.x=-1
  second.add(hands.children[0].clone())
  scene.add(hands,second)
  loadHands(lead,'wheel-hand.bin',[hands],skin,finished).then(()=>{
    if(finished())return
    const mesh=hands.children.at(-1) as T.Mesh
    const coord=mesh.geometry.getAttribute('position')
    const rgb=mesh.geometry.getAttribute('color')
    const hue=new T.Color()
    for(let j=0;j<coord.count;j++){
      const x=coord.getX(j),z=coord.getZ(j)
      const weight=limit(.9-x*16+.16*Math.sin(z*133)+r()*.135,0,.97)
      hue.fromBufferAttribute(rgb,j).lerp(dirt,weight)
      rgb.setXYZ(j,hue.r,hue.g,hue.b)
    }
    second.add(mesh.clone())
  })
  return (p:Vessel,level:number,wheelAngle:number,contact:number,glaze:boolean)=>{
    const retreat=1-contact
    for(const s of [1,-1]){
      const arm=s>0?hands:second
      arm.visible=!glaze&&contact>.003
      if(!arm.visible)continue
      const t=limit(level/8+(s<0?-.127:0),0,1)
      const reach=widthAt(p,t)*.001-.0021
      const deviation=.001*p.dip*Math.cos(wheelAngle)*s*t*t*t
      const height=.006+(p.height-9)*t*.001+deviation
      const beta=s>0?.373:.531
      arm.position.set(s*(reach*Math.cos(beta)+.245*retreat),Math.max(.009,height)+.052*retreat,reach*Math.sin(beta)+.088*retreat)
      arm.rotation.set(.18*t,s*(-beta+.236+.196*retreat),s*(.119*(1-t)-.53*t),'YXZ')
    }
  }
}
export type WheelState={vessel:Vessel;glaze:boolean;level:number;spin:boolean;touching:boolean;high:boolean;focus:number;angle:number;touchUntil:number}
export function throwing(canvas:HTMLCanvasElement,lead:number){
  const kit=tabletop(canvas)
  const {eye,renderer,sun,scene,fill}=kit
  const lens=closeLens(renderer)
  const near=0x52382b
  scene.fog=new T.FogExp2(near,.443)
  scene.background=new T.Color(0x372f28)
  sun.position.set(-1.8,1.573,-.641);sun.intensity=3.61
  sun.shadow.normalBias=.00051
  Object.assign(sun.shadow.camera,{top:.439,bottom:-.466,left:-.577,right:.574})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.radius=2.54
  fill.intensity=.782
  scene.environmentIntensity=.71
  renderer.toneMappingExposure=.987
  let ended=false
  const table=new T.Group()
  scene.add(table)
  const head=wheelTable(table,()=>ended)
  const pose=fingers(scene,lead,()=>ended)
  const mat=turnMaterial(grit(),false)
  const pot=object(head,new T.BufferGeometry(),mat,[0,0,0])
  const halo=new T.MeshBasicMaterial({color:0xffe0a1,transparent:true,opacity:.8,depthWrite:false})
  const level=object(head,new T.TorusGeometry(1,.0085,5,130),halo,[0,0,0],false)
  const torus=level.geometry.getAttribute('position')
  level.frustumCulled=false
  let last:Vessel|undefined,preview=false,at=-1,angle=.365,contact=0,mark=8,speed=0
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  function render(k:WheelState,dt:number){
    kit.resize()
    const v=k.vessel
    const different=last!==v||preview!==k.glaze
    const view=k.high?.937:k.glaze?.276:.421
    angle+=(view-angle)*(reduced?1:1-Math.exp(-dt*8.32))
    speed+=((k.spin?(k.glaze?.498:2.93):0)-speed)*(1-Math.exp(-dt*6))
    k.angle=(k.angle+speed*dt)%tau
    const targetTime=performance.now()<k.touchUntil
    contact+=((!k.glaze&&(k.touching||targetTime)?1:0)-contact)*(reduced?1:1-Math.exp(-dt*(k.touching?17:9)))
    mark+=(k.level-mark)*(reduced?1:1-Math.exp(-dt*16.7))
    head.rotation.y=k.angle
    pose(v,mark,k.angle,contact,k.glaze)
    const ratio=eye.aspect
    const tiny=canvas.clientHeight<492
    const aperture=Math.max(.382/ratio,tiny?.409:.324)
    const distance=Math.max(.483,aperture*.794)
    const center=v.height*.0005-(ratio<.89?Math.max(0,.059*aperture):0)
    eye.fov=2*Math.atan(aperture*.5/distance)*180/Math.PI
    eye.position.set(0,center+Math.sin(angle)*distance,Math.cos(angle)*distance)
    eye.lookAt(0,center,0)
    eye.updateProjectionMatrix()
    if(different){
      mat.roughness=k.glaze?.287:.468
      mat.bumpScale=k.glaze?.000092:.000384
      mat.clearcoat=k.glaze?.886:.402
      mat.clearcoatRoughness=k.glaze?.168:.332
      throwMesh(pot.geometry,v,k.glaze)
      last=v
      preview=k.glaze
    }
    level.visible=performance.now()<k.focus
    const row=k.glaze?.117+k.level/12.9:k.level/8
    if(different||row!==at){
      const radius=widthAt(v,row)*.001+.00134,height=.006+(v.height-9)*row*.001
      const d=v.dip*.001*row**3
      for(let j=0;j<=5;j++)for(let i=0;i<=130;i++){
        const u=tau*i/130,t=tau*j/5
        const wobble=row*(.00051*Math.sin(3*u+.42*row)+.00023*Math.cos(2*u+row*3.54))
        const r=radius+.0007*Math.cos(t)+wobble+d*(.077*Math.cos(3*u)+.169*Math.cos(u))
        torus.setXYZ(j*131+i,r*Math.cos(u),height+d*(.825*Math.cos(u)+.219*Math.cos(2*u+.324))+.0007*Math.sin(t),-r*Math.sin(u))
      }
      torus.needsUpdate=true
      at=row
    }
    halo.opacity=limit((k.focus-performance.now())*.0027,0,.842)
    lens.draw(scene,eye,distance-.05,.128)
    canvas.dataset.ready='true'
    return speed
  }
  const ray=new T.Raycaster()
  function hit(x:number,y:number){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),eye)
    const point=ray.intersectObject(pot,false)[0]
    const bottom=kit.project([0,.006,0]),top=kit.project([0,(last!.height-3)*.001,0])
    const amount=point?(point.point.y-.006)/((last!.height-9)*.001):(bottom[1]-(y-r.y))/(bottom[1]-top[1])
    const px=kit.project([.1,0,0])[0]-kit.project([0,0,0])[0]
    return {row:limit(amount,0,1),side:x>r.x+r.width*.5?1:-1,scale:100/px}
  }
  return {hit,render,dispose(){ended=true;lens.dispose();kit.dispose()}}
}
