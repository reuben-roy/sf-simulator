import * as T from 'three'
import {coveLife} from './swimmers'
import {aim,type Scope} from './optics'
import {sailing} from './sailing'

export function harbor(scene:T.Scene,fog:T.FogExp2,sea:T.ShaderMaterial,sun:T.DirectionalLight,ambient:T.HemisphereLight,signal:AbortSignal,resize:()=>void){
  let fleet:ReturnType<typeof sailing>|undefined
  const craft=new T.Group()
  let cove:ReturnType<typeof coveLife>|undefined
  const aimShip=new T.Vector3(-139,15.17,-4288)
  const lighthouse=new T.Vector3(-259,35,-6220)
  const aimBoat=new T.Vector3()
  const aimSeal=new T.Vector3()
  let active=false
  const mirror=new T.PerspectiveCamera()
  const reverse=new T.Scene()
  const fill=new T.HemisphereLight(),direct=new T.DirectionalLight()
  const texture=new T.WebGLRenderTarget(568,352)
  reverse.fog=fog
  reverse.add(fill,direct)
  scene.add(craft)
  const u=sea.uniforms
  const background=new T.Color()
  const direction=new T.Vector3()
  const waterline=[new T.Plane(new T.Vector3(0,1,0),-.075)]
  signal.addEventListener('abort',()=>texture.dispose(),{once:true})
  function tick(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,t:number,reflect:boolean,dt:number,s?:Scope|null){
    if(active&&!s){
      camera.near=.09
      resize()
      active=false
    }
    const {x,z}=camera.position
    const park=Math.abs(x+224)<532&&Math.abs(z+4209)<392
    const headlands=x< -1710&&x> -5421&&z< -3400
    const wharf=x>1200&&z< -1700
    craft.visible=park||headlands||wharf
    u.harbor.value=0
    u.laps.value=0
    if(!craft.visible&&!s)return
    if(s)craft.visible=true
    if(!fleet){fleet=sailing();craft.add(fleet.root)}
    const hero=fleet.tick(t,x,z)
    if((park||s)&&!cove){cove=coveLife(signal);craft.add(cove.root)}
    if(cove){
      cove.root.visible=park||!!s
      if(cove.root.visible){
        const {swimmer,seal}=cove.tick(t,camera.position,!!s&&(s.greeting>0||s.welcome>0),u.current.value)
        u.laps.value=1
        if(s){
          active=true
          aimBoat.copy(hero.position)
          aimBoat.y+=8.3
          aimSeal.copy(seal)
          aimSeal.y+=.824
          const marks=[swimmer,aimSeal,aimShip,lighthouse,aimBoat]
          camera.fov=aim(s,camera.position,marks,camera.aspect,dt)
          camera.rotation.set(s.pitch,Math.PI+s.yaw,0,'YXZ')
          camera.near=23
          camera.updateProjectionMatrix()
          camera.updateMatrixWorld()
        }
      }
    }
    if(!reflect)return
    // Only the waterborne objects need to be reflected. Use the reflected
    // view of this eye, preserving the exact field of view when magnified.
    mirror.copy(camera,false)
    mirror.position.y=.15-camera.position.y
    camera.getWorldDirection(direction)
    direction.y=-direction.y
    mirror.lookAt(direction.add(mirror.position))
    mirror.updateMatrixWorld()
    direct.position.copy(sun.position).sub(sun.target.position)
    direct.color.copy(sun.color)
    direct.intensity=sun.intensity
    fill.color.copy(ambient.color)
    fill.groundColor.copy(ambient.groundColor)
    fill.intensity=ambient.intensity
    const savedTarget=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
    const alpha=renderer.getClearAlpha(),clip=renderer.clippingPlanes
    renderer.getClearColor(background)
    try{
      renderer.setRenderTarget(texture)
      renderer.setClearColor(0,0)
      renderer.shadowMap.needsUpdate=false
      renderer.clippingPlanes=waterline
      reverse.add(craft)
      renderer.render(reverse,mirror)
    }finally{
      scene.add(craft)
      renderer.clippingPlanes=clip
      renderer.setRenderTarget(savedTarget)
      renderer.setClearColor(background,alpha)
      renderer.shadowMap.needsUpdate=shadow
    }
    u.harborImage.value=texture.texture
    u.harborMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse)
    u.harbor.value=1
  }
  return {tick}
}
