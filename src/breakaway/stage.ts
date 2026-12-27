import {simready} from '../simready'
import { outputRatio } from '../upscale'
import * as T from 'three'
import {outdoors,facades} from '../outdoors'
import {marineSky,mineral} from '../light'
import {frontages} from '../geometry'
import {finishes} from '../workshop'
import {motorWorks,wheelPose} from '../vehicles'
import {photo} from '../pack'
import {loadMotorpool,roadMotion} from '../motorpool'
import {poseRoad} from '../traffic'
import {bodies,models,parkedModel,streetColor} from '../lineup'
import {prepareCast} from '../figures'
import {buildings} from '../buildings'
import {preparePaving} from '../paving'
import {prepareForest} from '../trees'
import {prepareGrass} from '../grass'
import {treeSurvey,distantForest} from '../plantings'
import {horizon,type Batches} from '../streetscape'
import {letteringMaterial} from '../yard-lettering'
import {distantCity} from '../skyline'
import {alcatraz} from '../island'
import {ocean} from '../ocean'
import {Lens} from '../lens'
import {contactShadows} from '../contact'
import {lighting,type Conditions} from '../weather'
import {loadAddresses} from '../directory'
import {ground,distance,type XY} from '../terrain'
import {underfoot,surfaceAt} from '../suspension'
import {type VehicleState} from '../driving'
import {type Target,clamp,heading,smooth} from './space'
import {type Pilot} from './pilot'
import {suit,rig} from './gear'
import {canopyOffset} from './aim'
import {membrane} from './tar'
import {fixtures} from './props'
import {Backlot} from './backlot'
import {highrise,inYard} from '../structures/yard'
import {isFixture} from '../structures/catalog'

export async function stage(canvas:HTMLCanvasElement,atYard=false){
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  if(!gl)throw Error('Breakaway needs WebGL 2. Turn on hardware acceleration to play.')
  const [air,initial]=await Promise.all([outdoors(),atYard?simready('yard'):undefined,buildings(),treeSurvey(),loadMotorpool(),prepareCast(rig),loadAddresses().catch(()=>{})])
  const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true})
  // A high drop can run for several seconds before any car enters view.
  // Send the shared vehicle atlas to the GPU before taking control.
  await photo('motorpool').then(map=>renderer.initTexture(map)).catch(()=>{})
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!ext&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const lens=new Lens(renderer,air,software,{street:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.064,12000)
  const aimView=camera.clone()
  aimView.visible=false
  const fog=new T.FogExp2(0xcadce6,.00052)
  scene.background=fog.color;scene.fog=fog
  const sky=marineSky(fog.color,air),sun=new T.DirectionalLight(),light=new T.HemisphereLight()
  scene.add(sky,sun,sun.target,light)
  const mat={
    paint:mineral(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),air),
    windows:facades(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:frontages()}),air,aimView),
    signs:letteringMaterial,roofs:membrane(air),
  }
  preparePaving(mat.paint,air);prepareForest(mat.paint,air);prepareGrass(mat.paint,air)
  const palette=finishes(air),motors=motorWorks(palette),props=fixtures(palette)
  const avatar=await suit(palette),shade=contactShadows(),feet=shade.add(scene,.96,.62)
  const panorama=distantCity(air)
  const forest=distantForest(air)
  const horizonGroup=new T.Group()
  horizonGroup.add(panorama,forest,horizon(mat.paint),alcatraz(mat.paint),ocean(air,fog))
  scene.add(horizonGroup,avatar.root)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.needsUpdate=true
  sun.castShadow=true;sun.shadow.mapSize.setScalar(software?1024:2048)
  sun.shadow.bias=-.000085;sun.shadow.normalBias=.042
  Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:1,far:260})
  sun.shadow.camera.updateProjectionMatrix()
  let cargo=initial,checked=atYard,loading=false,closed=false
  const district:Batches={...mat,yardKit:cargo}
  const lot=new Backlot(scene,district)
  async function equipYard(){
    loading=true
    const assets=await simready('yard')
    if(closed){assets?.dispose();return}
    cargo=assets
    district.yardKit=assets
    checked=true
  }
  lot.prime=function*(block){
    // Start shader compilation while the previous block is still on screen.
    // Buffer bounds are otherwise first computed together at shadow time.
    yield
    lens.prepare(block.area,scene,camera)
    yield
    for(const obj of block.area.children){
      if(obj instanceof T.InstancedMesh)obj.computeBoundingSphere()
      else if(obj instanceof T.Mesh&&!obj.geometry.boundingSphere)obj.geometry.computeBoundingSphere()
      yield
    }
  }
  const objects=new Map<object,T.Group>()
  const carIDs=new Set<object>()
  let ride:T.Group|undefined
  let quality=software?.79:Math.min(1.42,window.devicePixelRatio||1),frameSum=0,frames=0
  let width=0,height=0,lastShadow=-3,weather:Conditions=5
  let boom=3.42,lift=1.56,across=.73,rise=0
  const cameraGoal=new T.Vector3()
  let pavement:ReturnType<typeof underfoot>=[],lastRoad:XY=[Infinity,Infinity]
  lot.floor=(x,z)=>{
    if(Math.abs(x-lastRoad[0])+Math.abs(z-lastRoad[1])<7)return surfaceAt(x,z,pavement,.14).h+.006
    return ground(x,z)+.105
  }
  const lightScene=(mode:Conditions)=>{
    weather=mode
    lighting(875,mode,air,fog,sun,light,mode===5?.00051:.00039)
    renderer.shadowMap.needsUpdate=true
  }
  lightScene(weather)
  let presentation = lens.presentation
  function resize(){
    presentation = lens.presentation
    width=canvas.clientWidth||window.innerWidth;height=canvas.clientHeight||window.innerHeight
    camera.aspect=width/Math.max(height,1)
    camera.updateProjectionMatrix()
    renderer.setDrawingBufferSize(width,height,outputRatio(width,height,Math.min(quality,Math.sqrt(3.3e6/(width*height))),presentation))
  }
  resize()

  function discard(key:object){
    const obj=objects.get(key)
    if(!obj)return
    if(carIDs.delete(key))motors.release(obj)
    objects.delete(key)
    obj.removeFromParent()
  }
  function add(t:Target){
    if(lot.resolve(t)!==t||objects.has(t.key)||t.kind==='building'||t.kind==='fuel'||isFixture(t.key)||t.kind==='rubble')return
    const d=Math.hypot(t.x-lot.center[0],t.z-lot.center[1])
    let obj:T.Group
    if(t.car){
      const c=t.car,name=parkedModel(c),size=bodies[name]
      obj=motors.make(name,streetColor(name,c.seed),d<81,false,Math.floor(c.seed*3447)%8)
      shade.add(obj,size.width*1.81,size.length*1.5)
      poseRoad(obj,...c.p,c.angle)
      carIDs.add(t.key)
    }else if(t.cargo&&cargo){
      obj=new T.Group()
      obj.position.set(t.x,t.bottom,t.z)
      obj.rotation.y=t.yaw
      const side=(i:number,j:number)=>Math.hypot(t.points[i][0]-t.points[j][0],t.points[i][1]-t.points[j][1])
      const height=t.top-t.bottom,count=t.cargo==='case'?2:1
      cargo.place(obj,t.cargo,Array.from({length:count},(_,i)=>[[0,i*height/count,0],[side(0,1),height/count,side(1,2)]]))
    }else obj=props.build(t,d)
    objects.set(t.key,obj);scene.add(obj)
  }
  function stream(x:number,z:number,instant=false){
    if(!instant&&!checked&&inYard(x,z)){
      if(!loading)void equipYard()
      return false
    }
    const installed=lot.stream(x,z,instant)
    if(installed){
      for(const k of objects.keys())discard(k)
      for(const t of lot.targets.values())add(t)
      lot.didInstall?.()
      renderer.shadowMap.needsUpdate=true
      lastRoad=[Infinity,Infinity]
    }
    if(Math.abs(x-lastRoad[0])+Math.abs(z-lastRoad[1])>4.4){
      lastRoad=[x,z];pavement=underfoot(lot.block,lastRoad)
    }
    return installed
  }
  function vehicle(t?:Target){
    if(ride){motors.release(ride);ride.removeFromParent();ride=undefined}
    if(!t?.car)return
    discard(t.key)
    const c=t.car,name=parkedModel(c),size=bodies[name]
    ride=motors.make(name,streetColor(name,c.seed),true,true,Math.floor(c.seed*3447)%8)
    shade.add(ride,size.width*1.81,size.length*1.5)
    scene.add(ride)
  }
  function pose(p:Pilot,dt:number,time:number,kick:number,gun?:Target,car?:VehicleState,shake=0,zoom=false,wide=0){
    const {x,y,z}=p.p
    if(width!==canvas.clientWidth||height!==canvas.clientHeight)resize()
    if(ride&&car){
      const spring=car.gearbox?.spring
      if(spring){
        ride.position.set(x,spring.level+.007,z)
        ride.rotation.set(-Math.atan(spring.pitch),car.yaw,Math.atan(spring.roll),'YXZ')
      }else poseRoad(ride,x,z,car.yaw)
      wheelPose(ride,car.steer,car.spin,!!car.gearbox?.braking,car.speed<-.1,time)
      roadMotion(ride,car.gearbox)
      for(const slot of lot.block.parked){
        if(!slot.motion)continue
        const obj=objects.get(lot.carKey(slot)!)
        if(obj)poseRoad(obj,...slot.p,slot.angle)
      }
    }
    if(gun){
      const mount=objects.get(gun.key),barrel=mount?.getObjectByName('gun')
      if(barrel){
        barrel.rotation.set(-p.pitch-kick*.047,p.yaw-gun.yaw,0,'YXZ')
        barrel.position.z=-kick*.044
        if(kick>.01)barrel.children[0].rotation.z+=dt*31
      }
    }
    const narrow=camera.aspect<1,airborne=p.airborne&&!gun,chute=p.mode==='chute'
    const limit=reduce.matches
    const far=car?7.05:gun?3.86:chute?10.28:p.mode==='suit'?5.61:airborne?5.38:3.52
    const hands=avatar.handheld&&!gun&&!car&&!airborne&&!wide
    const close=hands&&zoom
    const reach=close?(narrow?1.65:1.29):far*(narrow?1.13:1)*(zoom?.731:1)+(limit?0:Math.min(.76,p.pace*.016))
    const aimHeight=car?1.94:chute?2.83:p.mode==='suit'?2.01:gun?1.76:close?1.751:hands?1.653:1.54
    const shoulder=car?0:chute?.62:gun?(narrow?.84:1.09):close?(narrow?.59:.788):(p.mode==='suit'?.45:hands?1.035:.811)*(narrow?.7:1)
    const mix=dt===0?1:dt
    boom=smooth(boom,reach,7.4,mix);lift=smooth(lift,aimHeight,9,mix);across=smooth(across,shoulder,10,mix)
    const direction=heading(p.yaw,p.pitch)
    cameraGoal.set(x-Math.cos(p.yaw)*across,y+lift,z+Math.sin(p.yaw)*across)
    if(chute)cameraGoal.addScaledVector(heading(p.yaw),-canopyOffset(p.pitch))
    if(gun)cameraGoal.set(gun.x-Math.cos(p.yaw)*across,gun.bottom+lift,gun.z+Math.sin(p.yaw)*across)
    const back=direction.clone().negate()
    if(car){
      back.y+=.087;back.normalize()
    }
    // As the roof drops, lift the sight line clear of Vale and the
    // lookout railing. Sweep the entire camera arm against the world.
    const level=wide&&!limit?clamp((.17-p.pitch)/.25,0,1):0
    rise=smooth(rise,level*level*(3-2*level)*42,wide?5.4:17,mix)
    let range=boom
    if(rise>.01){
      back.multiplyScalar(boom+rise*.49)
      back.y+=rise
      range=back.length();back.divideScalar(range)
    }
    const wall=lot.cast(cameraGoal,back,range,gun?.key)
    const clearance=.135
    const room=Math.max(.105,wall.distance-clearance)
    camera.position.copy(cameraGoal).addScaledVector(back,room)
    camera.position.y=Math.max(camera.position.y,lot.floor(camera.position.x,camera.position.z)+.2)
    let pitch=p.pitch
    if(rise>.01){
      const distance=Math.hypot(x-highrise[0],z-highrise[1])
      const target=cameraGoal.clone().addScaledVector(direction,distance)
      direction.subVectors(target,camera.position).normalize()
      pitch=Math.asin(direction.y)
    }
    const j=limit?0:shake+.18*kick
    const incline=pitch+(j*Math.sin(time*62.7)*.016)+Math.min(.035,j*.017)
    camera.lookAt(camera.position.clone().add(heading(p.yaw+j*.009*Math.sin(time*51),incline)))
    if(!limit)camera.rotateZ(p.bank*.14+j*.008*Math.sin(81*time))
    const fov=(narrow?68:58)+(limit?0:Math.min(12,p.pace*.27))-(zoom?15:0)
    camera.fov=smooth(camera.fov,wide?Math.max(fov,wide-rise*.24):fov,7.8,mix)
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    // Start streaming only the shop detail that will be visible when the
    // shoulder camera finishes moving. A narrow viewport can take half a
    // second to cross the pixel threshold if we wait for the actual lens.
    aimView.visible=close
    if(close){
      aimView.fov=fov
      aimView.aspect=camera.aspect
      aimView.position.set(x-Math.cos(p.yaw)*shoulder,y+aimHeight,z+Math.sin(p.yaw)*shoulder)
        .addScaledVector(back,Math.min(room,reach-clearance))
      aimView.quaternion.copy(camera.quaternion)
    }
    avatar.root.visible=!car&&room>.79
    if(!car)avatar.animate(p,time,dt,kick,gun?p.yaw:undefined)
    feet.visible=!car&&!airborne
    feet.position.set(x,y+.018,z);feet.rotation.y=p.facing
    sky.position.copy(camera.position)
    air.uniforms.oceanTime.value=time
    if(renderer.shadowMap.needsUpdate||time-lastShadow>(software?.22:.069)){
      const dir=air.uniforms.sunVector.value
      const range=inYard(x,z)?171:44
      const shadow=sun.shadow.camera
      if(shadow.right!==range){
        Object.assign(shadow,{left:-range,right:range,top:range,bottom:-range,far:range>50?612:260})
        shadow.updateProjectionMatrix()
      }
      sun.position.set(x+dir.x*108,y+Math.max(.18,dir.y)*108,z+dir.z*108)
      sun.target.position.set(x,y,z)
      if(range>50){sun.target.position.set(3805,24,2720);sun.position.copy(sun.target.position).addScaledVector(dir,300)}
      renderer.shadowMap.needsUpdate=true;lastShadow=time
    }
    return lot.cast(camera.position,direction,280,gun?.key)
  }
  // A quiet waterfront start has neither traffic nor rooftop props. Fold
  // their first-use costs into spare frames before the first trip downtown.
  function* warmStreet(){
    const sign=props.load('tank',false)
    lens.prepare(sign,scene,camera)
    yield
    for(const kind of ['turret','freight','generator','tank'] as const){
      props.load(kind)
      yield
    }
    for(const detail of [false,true])for(const name of models){
      const car=motors.make(name,streetColor(name,.41),detail)
      if(!detail&&name===models[0])lens.prepare(car,scene,camera)
      motors.release(car)
      yield
    }
  }
  const warm=warmStreet()
  let started=false,prepared=false
  function adapt(dt:number){
    if(dt<.001||dt>.15)return
    frameSum+=dt;frames++
    if(frameSum>2.2){
      const fps=frames/frameSum
      const q=clamp(quality*(fps<33?.88:fps>57?1.04:1),.74,software?.82:Math.min(1.42,devicePixelRatio))
      if(Math.abs(q-quality)>.018){quality=q;resize()}
      frameSum=frames=0
    }
  }
  function draw(dt:number,car?:VehicleState){
    // Resizing clears the canvas. The new buffer must receive this frame
    // before the browser composites the world underneath the HUD.
    // Populate the scene lights before the first shadow pass. Otherwise
    // the renderer builds a second depth program mid-collapse.
    if(!started){warm.next();started=true}
    if(presentation!==lens.presentation){resize();frameSum=frames=0}
    if(presentation==='auto')adapt(dt)
    if(ride&&car?.body&&!reduce.matches)lens.shutter.expose(camera,ride,car.body,dt,Math.abs(car.speed))
    else lens.shutter.reset()
    lens.draw(scene,camera,lot.block.lights,ride)
    if(!prepared&&dt<.029)prepared=!!warm.next().done
  }
  function dispose(){
    vehicle()
    for(const k of objects.keys())discard(k)
    closed=true
    cargo?.dispose()
    lot.dispose();shade.dispose();props.dispose();avatar.dispose();motors.destroy();palette.dispose()
    lens.destroy();sun.shadow.dispose()
    scene.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose()
        if(o.material instanceof T.Material)o.material.dispose()
      }
    })
    mat.roofs.map?.dispose();mat.roofs.dispose()
    mat.windows.map?.dispose();mat.paint.dispose();mat.windows.dispose();renderer.dispose()
  }
  return {lot,scene,camera,renderer,avatar,palette,air,reduce,objects,add,discard,vehicle,stream,pose,draw,lightScene,
    get shoulder(){return across},get elevation(){return lift},
    get weather(){return weather},dispose}
}
export type Stage=Awaited<ReturnType<typeof stage>>
