import * as T from 'three'
import {shopLettering} from './retail-lettering'
import {RoomKit,pi} from '../src/room-kit'
import {outdoors} from '../src/outdoors'
import {fresh} from '../src/world'

import {furnishShop,displayCount} from '../src/shop-rooms'
const solution=outdoors()
const canvas=document.createElement('canvas')
const renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(2048,1280,false)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.23
async function render(i:number){
  const air=await solution
  const w=fresh(11),k=new RoomKit(w,air,true)
  const {scene,sun,interior,window:key,fill}=k
  furnishShop(k,i)
  await k.complete()
  for(const fn of k.animation)fn(1,w)
  const camera=new T.PerspectiveCamera(2*Math.atan(1.475/1.891)*180/pi,1.6,.286,26)
  camera.position.set(0,1.475,1.891)
  sun.position.set(-3.768,5.664,7.851)
  sun.castShadow=true
  sun.intensity=3.8
  sun.color.setHex(0xffe6c1)
  sun.shadow.mapSize.setScalar(2048)
  sun.shadow.normalBias=.004
  sun.shadow.bias=-.000083
  sun.shadow.radius=3.45
  sun.shadow.camera.near=1;sun.shadow.camera.far=23
  sun.shadow.camera.updateProjectionMatrix()
  fill.color.setHex(0xfee4c8)
  fill.groundColor.setHex(0x897467)
  fill.intensity=.96
  key.position.set(0,2.114,.826)
  key.color.setHex(0xfee4c9);key.intensity=4.71
  const cold=i===2||i===8
  interior.position.set(-.493,2.487,-2.215)
  interior.color.setHex(cold?0xfff3e2:0xffc183)
  interior.intensity=13.98
  interior.castShadow=true
  interior.shadow.mapSize.setScalar(768)
  interior.shadow.normalBias=.004
  interior.shadow.bias=-.00014
  const fillLamp=new T.PointLight(cold?0xffe4c8:0xffdeb2,3.748,4.6)
  fillLamp.position.set(1.432,2.193,-1.952)
  scene.add(fillLamp)
  const env=k.own(air.reflection.clone())
  env.mapping=T.EquirectangularReflectionMapping;env.needsUpdate=true
  scene.environment=env;scene.environmentIntensity=.275
  renderer.render(scene,camera)
  const data=canvas.toDataURL().split(',')[1]
  k.destroy();fillLamp.dispose()
  return data
}
Object.assign(window,{shopLettering,displayCount,render})
