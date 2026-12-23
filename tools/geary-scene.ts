import * as T from 'three'
import {buildings} from '../src/buildings'
import {treeSurvey} from '../src/plantings'
import {stoop} from './stoop'
import {roadster} from './geary-model'
import {marineSky,mineral} from '../src/light'
import {Lens} from '../src/lens'
import {facades,outdoors} from '../src/outdoors'
import {neighborhood,horizon} from '../src/streetscape'
import {ground,along,streets} from '../src/terrain'
import {preparePaving} from '../src/paving'
import {prepareGrass} from '../src/grass'
import {prepareForest} from '../src/trees'
import {finishes} from '../src/workshop'
import {frontages,texture} from '../src/geometry'
import {lighting} from '../src/weather'

export async function negative(canvas:HTMLCanvasElement,seed=310888025) {
  const [air]=await Promise.all([outdoors(),buildings(),treeSurvey()])
  const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  const film=new Lens(renderer,air,false)
  const palette=finishes(air)
  const scene=new T.Scene()
  const fog=new T.FogExp2(0xe2ddd4,.0097)
  scene.fog=fog
  scene.background=fog.color
  const sky=marineSky(fog.color,air)
  const mat={
    paint:mineral(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),air),
    windows:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:frontages()})
  }
  facades(mat.windows,air)
  preparePaving(mat.paint,air);prepareGrass(mat.paint,air);prepareForest(mat.paint,air)
  const sun=new T.DirectionalLight(0xffffff,3),bounce=new T.HemisphereLight()
  const extent=14
  Object.assign(sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent,near:1,far:200})
  sun.shadow.camera.updateProjectionMatrix()
  sun.castShadow=true
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.bias=-.000117
  sun.shadow.normalBias=.0072
  sun.shadow.radius=1.46
  const camera=new T.PerspectiveCamera(38,4/3,.042,8000)
  const bike=roadster(palette)
  const landing=stoop(palette)
  landing.position.set(0,510,0)
  scene.add(landing)
  const street=streets().find(r=>r.seed===seed)!
  const center=street.len*.544
  const district=neighborhood(...along(street,center),mat)
  scene.add(sky,sun,bounce,sun.target,district.area,bike.chassis,horizon(mat.paint))
  const shadow=new T.Mesh(new T.PlaneGeometry(.8,2.412),new T.MeshBasicMaterial({
    map:texture(c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      g.addColorStop(0,'rgba(13,12,10,.79)');g.addColorStop(.631,'rgba(23,16,12,.42)');g.addColorStop(1,'rgba(14,12,10,0)')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    },128,128),depthWrite:false,transparent:true
  }))
  shadow.rotation.x=-Math.PI/2
  shadow.position.y=.026
  bike.chassis.add(shadow)
  await bike.ready
  const pt=(d:number,s:number,y:number)=>{
    const [x,z]=along(street,d,s)
    return new T.Vector3(x,ground(x,z)+y,z)
  }
  const dir=Math.atan2(street.dx,street.dz)
  return (frame:number,opts:{weather?:0|1|3;time?:number;dist?:number;side?:number;fov?:number;high?:number;track?:number;turn?:number;aim?:number;near?:number}={})=>{
    const {time=505,weather=0,dist,side=7.623,fov,high=1.43,track=.11,turn,aim=.931,near=1.969}=opts
    const t=frame/18
    const at=dist??(frame-41)*.4176
    const shift=turn??Math.min(1,Math.max(0,1.69-Math.abs((frame-38)/9.4)))
    const heading=dir+.013*Math.cos(t*1.76)
    const d=center+at
    const s=near+.124*Math.sin(.173*at)
    const front=pt(d+.719,s,0),back=pt(d-.656,s,0)
    const pos=pt(d,s,.083)
    const eyes=pt(center+at*track,side,high+.024*Math.cos(11.2*t))
    const look=pt(d+.063+.136*Math.sin(t*2.07),s,aim+.031*Math.sin(11.6*t))
    camera.position.copy(eyes)
    camera.lookAt(look)
    camera.rotateZ(.016*Math.sin(t*2.6)+.005*Math.sin(19*t))
    camera.fov=fov??(21.78+.035*frame-.038*Math.max(0,15-Math.abs(at)))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    lighting(time,weather,air,fog,sun,bounce,.0178)
    fog.density=.0216
    if(frame<0){
      camera.position.set(-.628+.011*frame,511.14+.006*frame,4.424-.039*frame)
      camera.lookAt(.06+.02*frame,511.374+.024*frame,0)
      camera.rotateZ(-.036-.184*Math.sin(frame*.23))
      camera.fov=42;camera.updateProjectionMatrix();camera.updateMatrixWorld()
      sky.position.copy(camera.position)
      sun.target.position.copy(landing.position)
      sun.position.set(-32,553,28)
      film.draw(scene,camera,[]);return
    }
    sky.position.copy(camera.position)
    const l=air.uniforms.sunVector.value
    sun.target.position.copy(pos)
    sun.position.copy(l).multiplyScalar(76).add(pos)
    bike.chassis.position.copy(pos)
    bike.chassis.rotation.set(-Math.atan((front.y-back.y)/1.375),heading,.047*Math.sin(t*1.71),'YXZ')
    bike.pose(t,at,-shift*.957)
    film.draw(scene,camera,district.lights)
  }
}
