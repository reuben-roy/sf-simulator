import * as T from 'three'
import { RoomKit, type RoomView } from './room-kit'
import { shell, door, daylight } from './room-shell'
import {suite} from './suite'
import {grandNave,hallLight} from './nave'
import {retailLight} from './retail'
import {shopInterior,atShopLight} from './corner-shop'
import type {ShopDoor} from './pathways'
import {rehearsal} from './rehearsal'
import {studio} from './studio'
import {coffeehouse} from './coffeehouse'
import {bakery} from './bakery'
import {banquet} from './banquet'
import {parish} from './parish'
import {grocer} from './grocer'
import {minas} from './mina'
import {van} from './van'
import {sofa} from './sofa'
import {single} from './boarding'
import {paintbox} from './paintbox'
import {skillet} from './eggs'
import {installLiving} from './living'
import { installKitchen } from './kitchen'
import { outdoors } from './outdoors'
import { Lens } from './lens'
import type { World } from './world'
import type { Conditions } from './weather'

export type ThroughWindow=(k:RoomKit,camera:T.PerspectiveCamera,w:World,weather:Conditions,t:number)=>void
export async function buildRoom(canvas:HTMLCanvasElement,w:World,weather:Conditions,signal:AbortSignal,scale=1,venue=false,outside?:ThroughWindow,shop?:ShopDoor|null) {
  const air=await outdoors()
  if(signal.aborted)return
  const k=new RoomKit(w,air,venue)
  k.openView=!!outside
  const renderer=new T.WebGLRenderer({canvas,alpha:k.openView,premultipliedAlpha:false,antialias:false,powerPreference:'high-performance'})
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  const software=!!info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const small=canvas.clientWidth<720||software
  renderer.setPixelRatio(Math.min(scale,software?.75:1.7))
  renderer.setSize(Math.max(canvas.clientWidth,1),Math.max(canvas.clientHeight,1),false)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  const camera=new T.PerspectiveCamera(62,1,.031,159)
  const {scene,sun}=k
  const lens=new Lens(renderer,air,software,{windows:k.openView})
  const probe=new T.WebGLCubeRenderTarget(small?64:128,{
    generateMipmaps:true, minFilter:T.LinearMipmapLinearFilter,
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  })
  const environment=new T.CubeCamera(.08,82,probe)
  environment.position.set(.03,1.39,-.24)
  function dispose(){
    renderer.setRenderTarget(null)
    lens.destroy()
    probe.dispose()
    k.destroy()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  signal.addEventListener('abort',dispose,{once:true})
  try{
    sun.castShadow=true
    sun.shadow.mapSize.setScalar(small?1536:2048)
    sun.shadow.camera.near=4
    sun.shadow.camera.far=25
    sun.shadow.camera.left=sun.shadow.camera.bottom=-6.5
    sun.shadow.camera.right=sun.shadow.camera.top=6.5
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.000081
    sun.shadow.normalBias=.0072
    sun.shadow.radius=2.55
    let pan:ReturnType<typeof skillet>|undefined
    if(shop)shopInterior(k,shop)
    else if(k.kind==='ferry')grandNave(k)
    else if(k.kind==='market'){
      await grocer(k)
      if(signal.aborted)return
    }
    else if(k.kind==='rehearsal')rehearsal(k)
    else if(k.kind==='studio')studio(k)
    else if(k.kind==='cafe')coffeehouse(k)
    else if(k.kind==='bakery')bakery(k)
    else if(k.kind==='banquet')banquet(k)
    else if(k.kind==='parish')parish(k)
    else if(k.kind==='mina')minas(k)
    else if(k.kind==='camp')paintbox(k)
    else if(k.kind==='sofa')sofa(k)
    else if(k.kind==='single')pan=single(k)
    else if(k.kind==='van')van(k)
    else if(k.kind==='suite')pan=suite(k)
    else{
      shell(k,'floor',0xfff6db)
      door(k,-.566)
      pan=skillet(k,installKitchen(k))
      installLiving(k)
    }
    const radius=Math.max(k.halfWidth,k.length)*1.36
    if(radius>6.5){
      sun.shadow.camera.left=sun.shadow.camera.bottom=-radius
      sun.shadow.camera.right=sun.shadow.camera.top=radius
      sun.shadow.camera.updateProjectionMatrix()
    }
    const carried=k.carried??k.service?.carried
    if(carried){scene.add(camera);camera.add(carried)}
    await k.complete()
    if(signal.aborted)return
    let night=daylight(k,w,weather)
    if(k.kind==='ferry')hallLight(k,w,weather,night)
    if(k.front)retailLight(k,w,weather,night)
    if(k.shop)atShopLight(k,night)
    for (const move of k.animation)move(0,w)
    if(!small){
      environment.update(renderer,scene)
      scene.environment=probe.texture
      renderer.shadowMap.needsUpdate=true
    }else{
      const env=k.own(k.air.reflection.clone())
      env.mapping=T.EquirectangularReflectionMapping
      env.needsUpdate=true
      scene.environment=env
    }
    let resizeAt=0,stamp='',lastShadow=0
    function draw(t:number,pos:RoomView,w:World,weather:Conditions,zoom=1,focal=0) {
      const width=canvas.clientWidth,height=canvas.clientHeight
      if(k.task?.time!==undefined)w={...w,now:k.task.time}
      const spec=w.step+'-'+w.now+'-'+weather
      if(stamp!==spec){
        stamp=spec
        night=daylight(k,w,weather)
        if(k.kind==='ferry')hallLight(k,w,weather,night)
    if(k.front)retailLight(k,w,weather,night)
    if(k.shop)atShopLight(k,night)
        renderer.shadowMap.needsUpdate=true
      }
      if(resizeAt!==width+height*50000){
        renderer.setSize(width,height,false)
        resizeAt=width+height*50000
      }
      camera.aspect=width/Math.max(1,height)
      if(k.band)k.band.ratio=camera.aspect
      camera.fov=(camera.aspect<.87?79:61)*zoom
      camera.position.set(pos.x,pos.y,pos.z)
      k.viewpoint.copy(camera.position)
      camera.rotation.set(pos.tilt,pos.yaw,0,'YXZ')
      camera.updateProjectionMatrix()
      camera.updateMatrixWorld()
      lens.focus(focal)
      for(const move of k.animation)move(t,w)
      if(t-lastShadow>.29){renderer.shadowMap.needsUpdate=true;lastShadow=t}
      if(outside)outside(k,camera,w,weather,t)
      if(!software)k.renderDetail?.(renderer,camera,t)
      lens.draw(scene,camera)
    }
    return {k,pan,draw,camera,renderer,night:()=>night}
  }catch(e){
    if(!signal.aborted){signal.removeEventListener('abort',dispose);dispose()}
    throw e
  }
}
