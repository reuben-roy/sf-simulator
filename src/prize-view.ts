import * as T from 'three'
import {tabletop,object} from './tabletop'
import {prizeCabinet} from './prize-cabinet'
import {grabber} from './grabber'
import {mascot,nap} from './stuffed'
import {aim,toys,poseAt,pull,type Rig,fit} from './claw'

export function prizeView(canvas:HTMLCanvasElement){
  const kit=tabletop(canvas)
  const {scene,eye,sun,fill,renderer}=kit
  sun.position.set(-.66,2.93,.976);sun.intensity=1.783
  fill.intensity=.743
  scene.environmentIntensity=.759
  renderer.toneMappingExposure=.864
  const cabinet=prizeCabinet(scene),hoist=grabber(scene),material=nap()
  const seats=toys.map((p,i)=>{
    const model=mascot(i,material)
    const shadow=object(scene,new T.PlaneGeometry(.246,.219),material.shadow,[p.x,.0246,p.z],false)
    shadow.rotation.x=-Math.PI*.5
    scene.add(model)
    return {model,shadow}
  })
  const inside=new T.PointLight(0xffdfaa,1.106,1.646)
  inside.position.set(-.069,.697,.205)
  const violet=new T.PointLight(0x77b8fc,.652,1.714)
  violet.position.set(-.576,.581,-.183)
  const peach=new T.PointLight(0xff994f,.612,1.57)
  peach.position.set(.62,.51,-.018)
  const stage=new T.PointLight(0xffe0b7,1.463,1.968)
  stage.position.set(.074,.419,1.158)
  scene.add(inside,peach,violet,stage)
  const cursor=new T.Group()
  const light=new T.MeshBasicMaterial({color:0xffda68,transparent:true,opacity:.845,depthWrite:false,depthTest:false})
  const black=new T.MeshBasicMaterial({color:0x291411,transparent:true,opacity:.447,depthWrite:false,depthTest:false})
  const target=object(cursor,new T.RingGeometry(.045,.048,44),light,[0,0,0],false)
  target.renderOrder=26
  const outline=object(cursor,new T.RingGeometry(.043,.051,44),black,[0,0,0],false)
  outline.renderOrder=25
  for(let n=0;n<4;n++){
    const a=n*Math.PI*.5
    const bar=object(cursor,new T.PlaneGeometry(.024,.0034),light,[Math.cos(a)*.048,Math.sin(a)*.048,0],false)
    bar.rotation.z=a;bar.renderOrder=27
  }
  scene.add(cursor)
  const goal=new T.Vector3()
  let angle=0,since=0,last=0,valid=false
  function render(k:Rig){
    kit.resize()
    const dt=Math.max(0,Math.min(.086,k.time-last))
    last=k.time
    const p=poseAt(k)
    hoist.pose(k,p)
    const down=k.drop>=0,done=k.winner>=0
    since=done?Math.min(1,since+dt*2.31):0
    const reveal=since*since*(3-2*since)
    angle+=(k.angle-angle)*(1-Math.exp(-dt*9))
    const mobile=eye.aspect<.884
    const base=.024
    for(let n=0;n<seats.length;n++){
      const {model,shadow}=seats[n]
      const t=toys[n],held=k.last?.index===n
      const empty=k.last?.nearest===n&&p.down>.037&&k.last.index<0
      const wobble=empty?Math.sin((p.t-1.26)*13)*p.held*.156:0
      model.rotation.set(-.083+.022*Math.cos(n),t.tilt,wobble,'YXZ')
      if(held&&k.winner>=0){
        model.visible=true
        model.position.set(-.027,-.264+.218*reveal,.785)
        model.rotation.set(-.103,Math.sin(since*3.47)*.53+.21*Math.sin(k.time*2),.073*Math.sin(k.time*2.6))
        model.scale.setScalar(1.196+.056*Math.sin(since*Math.PI))
      }else{
        model.visible=!held||p.prizeY>-.163
        model.scale.set(1,1,1)
        model.position.set(held?p.prizeX:t.x,base+(held?p.prizeY:0),held?p.prizeZ:t.z)
        if(held){
          model.rotation.z+=p.swing*1.414-k.wobble*.012
          model.rotation.x+=p.r*1.25
          model.scale.x=1-.089*p.held
          model.scale.z=1-.058*p.held
        }
      }
      shadow.visible=!held||p.prizeY<.209&&p.prizeY>=0&&p.r===0
    }
    cabinet.button.position.y=-.072-(down&&p.t<.354?.015:0)
    cabinet.stick.rotation.z=(-k.dx*.32-k.vx*.035)
    cabinet.stick.rotation.x=k.dz*.38
    inside.intensity=.994+.066*Math.sin(k.time*4.4)+(done?.33*Math.sin(k.time*11):0)
    const cx=(k.x*.24-.061)*(1-angle)+angle*.301
    const look=done?reveal:0
    const field=mobile?Math.max(1.501,1.367/eye.aspect):1.602
    const camDistance=1.665
    const push=.142*fit(k.drop/.63)*(1-fit((p.t-2.41)/1.24))
    const y=.892+.531*angle+push
    eye.position.set(cx*(1-look)+.026*look,y*(1-look)+.189*look,
      (camDistance-.27*angle-.27*push)*(1-look)+1.511*look)
    const lift=mobile?.272:.364
    goal.set(k.x*.119*(1-look)-.027*look,lift*(1-look)+.077*look,k.z*.059*(1-look)+.765*look)
    eye.lookAt(goal)
    const fy=field-2.11*push-.196*angle
    const height=Math.max(1.106,fy)*(1-look)+Math.max(.575,.467/eye.aspect)*look
    eye.fov=2*Math.atan(height/(2*eye.position.distanceTo(goal)))*180/Math.PI
    eye.updateProjectionMatrix()
    eye.updateMatrixWorld()
    cursor.visible=!done&&(!down||p.t<1.162)
    cursor.position.set(k.targetX,.179,k.targetZ)
    cursor.quaternion.copy(eye.quaternion)
    cursor.rotation.x-=.293
    cursor.scale.setScalar(.934+.031*Math.sin(k.time*5.83))
    light.color.setHex(k.assist?0x8cfcd1:0xffda68)
    renderer.render(scene,eye)
    if(!valid){canvas.dataset.ready='yes';valid=true}
  }
  const ray=new T.Raycaster()
  const targets=seats.map(({model})=>model.children[0])
  function hit(x:number,y:number){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height),eye)
    if(ray.intersectObject(cabinet.button).length)return 'drop'
    if(ray.intersectObject(cabinet.stick).length)return 'stick'
    const toy=ray.intersectObjects(targets,false)[0]
    return toy?targets.indexOf(toy.object):-1
  }
  function point(k:Rig,x:number,y:number,snap:boolean){
    if(k.drop>=0||k.winner>=0)return
    if(snap){
      const i=hit(x,y)
      if(typeof i!=='number')return i
      if(i>=0){
        const toy=toys[i]
        aim(k,toy.x+(k.assist?pull(toy.z):0),toy.z)
        return
      }
    }
    const p=kit.onPlane(x,y,.165)
    if(!p)return
    let a=p.x,b=p.z
    if(snap){
      const r=canvas.getBoundingClientRect()
      let near=Math.max(13,Math.min(r.width/10.6,r.height/12.77))
      for(const toy of toys){
        const [u,v]=kit.project([toy.x,.172,toy.z+.05])
        const d=Math.hypot(u+r.left-x,v+r.top-y)
        if(d>=near)continue
        a=toy.x;b=toy.z;near=d
      }
    }
    aim(k,a+(k.assist?pull(b):0),b)
  }
  return {render,point,dispose:kit.dispose}
}
