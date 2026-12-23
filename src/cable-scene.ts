import {ocean} from './ocean'
import {treeSurvey} from './plantings'
import * as T from 'three'
import {holdRail} from './grip'
import { buildings } from './buildings'
import { cableCar } from './cable'
import { type Box } from './clearance'
import { contactShadows } from './contact'
import { frontages } from './geometry'
import { prepareGrass } from './grass'
import {historicDistrict} from './heritage'
import { Lens } from './lens'
import { marineSky, mineral } from './light'
import { neighborhoodLife } from './neighbors'
import { facades, outdoors } from './outdoors'
import { preparePaving } from './paving'
import { cablePosition, trackPoint,hasTracks } from './rail'
import { growDistrict, horizon, neighborhood } from './streetscape'
import { distance,ground, type XY } from './terrain'
import { poseRoad,traffic } from './traffic'
import { prepareForest } from './trees'
import { motorWorks } from './vehicles'
import {loadMotorpool} from './motorpool'
import {parkedModel,streetColor,bodies} from './lineup'
import { lighting,type Conditions } from './weather'
import { finishes } from './workshop'

type District=ReturnType<typeof neighborhood>
export type CameraView='street'|'running board'|'salon'|'roof'
export interface RailCamera {
  view:CameraView
  pan:number
  tilt:number
  zoom:number
  eye?:number
  look?:number
  side?:number
  height?:number
}

function dispose(group:T.Object3D,everything=false){
  group.traverse(obj=>{
    if(obj instanceof T.Mesh){
      obj.geometry.dispose()
      if(everything)for(const m of [obj.material].flat()){
        m.map?.dispose()
        m.dispose()
      }
    }
  })
  group.removeFromParent()
}

export async function railway(canvas:HTMLCanvasElement,from:number,direction:number,signal:AbortSignal,quality=1.36,id=2,painted?:string){
  const [air]=await Promise.all([outdoors(),buildings(),treeSurvey(),loadMotorpool()])
  if(signal.aborted)return
  const r=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'})
  r.shadowMap.enabled=true
  r.shadowMap.type=T.PCFShadowMap
  r.shadowMap.autoUpdate=false
  r.shadowMap.needsUpdate=true
  const lens=new Lens(r,air,false)
  const camera=new T.PerspectiveCamera(51,1,.065,12000)
  const scene=new T.Scene()
  const fog=new T.FogExp2(0xe1e7e9,.00056)
  scene.fog=fog
  scene.background=fog.color
  const sky=marineSky(fog.color,air)
  const sun=new T.DirectionalLight(0xffedd0,2.15)
  const ambient=new T.HemisphereLight(0xecf3ff,0xc9c1bc,1.85)
  Object.assign(sun.shadow.camera,{left:-38,right:38,top:38,bottom:-38,near:1,far:225})
  sun.shadow.camera.updateProjectionMatrix()
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.000085
  sun.shadow.normalBias=.012
  sun.shadow.radius=1.48
  const paint=mineral(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),air)
  const windows=facades(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:frontages()}),air)
  const mat={paint,windows}
  preparePaving(paint,air)
  prepareForest(paint,air)
  prepareGrass(paint,air)
  const bay=ocean(air,fog)
  const palette=finishes(air,()=>painted)
  const trolley=cableCar(palette)
  const contacts=contactShadows()
  contacts.add(trolley.root,4.03,13.5)
  const engines=motorWorks(palette)
  const crowd=neighborhoodLife(9,contacts.add)
  const autos=traffic(engines,52,contacts.add)
  const parked=new T.Group()
  const heritage=historicDistrict(scene,paint,air)
  scene.add(sun,sun.target,ambient,sky,horizon(paint),bay,trolley.root,crowd.root,autos.root,parked)
  let tile:District,center:XY
  let pending: {at:XY;tiles:ReturnType<typeof growDistrict>}|undefined
  let service:District['roads']=[]
  function install(at:XY,next:District){
    if(tile)dispose(tile.area)
    parked.clear()
    center=at
    tile=next
    scene.add(tile.area)
    service=tile.roads.filter(road=>!hasTracks(road))
    for(const car of tile.parked){
      if(distance(center,car.p)>121)continue
      const series=parkedModel(car),size=bodies[series]
      const model=engines.make(series,streetColor(series,car.seed),distance(car.p,center)<56,false,Math.floor(car.seed*3447)%8)
      contacts.add(model,size.width*1.81,size.length*1.5)
      poseRoad(model,...car.p,car.angle)
      parked.add(model)
    }
    r.shadowMap.needsUpdate=true
  }
  const p=trackPoint(from,0)
  install(p,neighborhood(...p,mat))
  const look=new T.Vector3(),offset=new T.Object3D()
  const hand=holdRail(palette,id)
  trolley.root.add(offset,hand)
  let w=0,h=0,lastShadow=-10,lastTime=0,lastWeather=-1,lastHour=-1,night=false
  function draw(x:number,time:number,settings:RailCamera,weather:Conditions,clock:number){
    const {p,y,yaw,grade}=cablePosition(x,direction)
    const dt=Math.max(0,Math.min(.09,time-lastTime))
    lastTime=time
    if(weather!==lastWeather||clock!==lastHour){
      night=lighting(clock,weather,air,fog,sun,ambient,.00078)
      lastWeather=weather;lastHour=clock
      r.shadowMap.needsUpdate=true
    }
    if(distance(center,p)>95){
      pending=undefined
      install(p,neighborhood(...p,mat))
      crowd.reset();autos.reset()
    }else if(distance(center,p)>40&&!pending)pending={at:p,tiles:growDistrict(...p,mat)}
    if(pending){
      const stop=performance.now()+2.4
      do{
        const result=pending.tiles.next()
        if(result.done){
          install(pending.at,result.value)
          pending=undefined
          break
        }
      }while(performance.now()<stop)
    }
    trolley.pose(x,direction,time)
    const car:Box={p,angle:yaw,width:1.25,length:4.8,reason:'Cable car'}
    crowd.tick(dt,time,p,tile,[car,...autos.list],night)
    const reserved=[3,6,9,12,15,18,21].map(step=>({...car,p:cablePosition(x+step*direction,direction).p}))
    autos.tick(dt,time,p,service,tile.parked,[car,...crowd.people],reserved)
    const width=canvas.clientWidth,height=canvas.clientHeight
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      r.setPixelRatio(Math.min(quality,window.devicePixelRatio||1))
      r.setSize(w,h,false)
    }
    camera.aspect=w/h
    camera.fov=settings.zoom
    camera.updateProjectionMatrix()
    hand.visible=settings.view==='running board'
    if(settings.view==='street'){
      const station=settings.eye??x-15
      const eye=trackPoint(station,settings.side??4.45)
      camera.position.set(eye[0],ground(...eye)+(settings.height??1.69),eye[1])
      const ahead=trackPoint(station+(settings.look??35),0)
      look.set(ahead[0],camera.position.y-1.7,ahead[1])
      camera.lookAt(look)
      camera.rotateY(settings.pan)
      camera.rotateX(settings.tilt)
    }else{
      const seat=settings.view==='salon'
      const roof=settings.view==='roof'
      offset.position.set(roof?-2.16:seat?-.593:camera.aspect<1?-1.168:-1.293,roof?4.07:seat?1.92:2.176,roof?-10.88:seat?-.86:3.856)
      offset.rotation.set((roof?-.198:seat?-.046:-.029)+settings.tilt,Math.PI+settings.pan+(roof?.164:seat?.52:camera.aspect<1?.164:-.034),0,'YXZ')
      offset.getWorldPosition(camera.position)
      offset.getWorldQuaternion(camera.quaternion)
    }
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    if(time-lastShadow>.088||r.shadowMap.needsUpdate){
      lastShadow=time
      const d=air.uniforms.sunVector.value
      sun.position.set(p[0]+d.x*95,y+d.y*95,p[1]+d.z*95)
      sun.target.position.set(p[0],y,p[1])
      r.shadowMap.needsUpdate=true
    }
    air.uniforms.oceanTime.value=time
    lens.focus(settings.view==='street'?Math.max(2,Math.abs(x-(settings.eye??x-15))-1.71):0)
    heritage(camera.position,clock)
    lens.draw(scene,camera,tile.lights,trolley.root,false,false,true)
  }
  function destroy(){
    crowd.reset()
    autos.reset()
    trolley.destroy()
    engines.destroy()
    contacts.dispose()
    palette.dispose()
    sun.shadow.dispose()
    dispose(scene,true)
    lens.destroy()
    r.dispose()
  }
  signal.addEventListener('abort',destroy,{once:true})
  await trolley.ready
  if(!signal.aborted)return {draw}
}
