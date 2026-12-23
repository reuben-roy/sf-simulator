import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {texture,type V} from './geometry'

// Keep close-up objects in metres. A small light rig keeps the polished
// pieces readable even when both the player's hands and the camera move.
export function tabletop(canvas:HTMLCanvasElement,allowShadows=true){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
  renderer.setPixelRatio(1)
  renderer.shadowMap.enabled=allowShadows
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.104
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(40,1,.017,32)
  const fill=new T.HemisphereLight(0xfff6dd,0xb3d2ec,1.172)
  const sun=new T.DirectionalLight(0xffedcd,2.649)
  sun.position.set(1.127,3.151,1.739)
  if(allowShadows){
    sun.castShadow=true
    sun.shadow.mapSize.set(1536,1536)
    Object.assign(sun.shadow.camera,{near:.1,far:8,top:1.05,bottom:-1.08,left:-1.05,right:1.05})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.bias=-.00021
    sun.shadow.normalBias=.0025
    sun.shadow.radius=4.72
  }
  scene.add(sun,sun.target,fill)
  const env=texture(c=>{
    const wash=c.createLinearGradient(0,0,0,512)
    ;['#dde6ed','#423b35','#6b7984','#263344','#704533','#383230'].forEach((v,j)=>wash.addColorStop(j/5,v))
    c.fillStyle=wash;c.fillRect(0,0,1024,512)
    for(let i=0;i<18;i++){
      const x=22+55*i,w=i%6===0?51:i%3===0?16:5
      c.fillStyle=['#fffbe8','#dbeeed','#f4e2cc','#ca864b'][i%4]
      c.fillRect(x,120+i%4*22,w,150-i%4*10)
    }
    for(let j=0;j<4;j++){
      c.fillStyle='#ffffff'
      c.fillRect(12+j*256,87,240,37)
      c.fillRect(59+j*256,159,116,71)
    }
  },1024,512)
  env.mapping=T.EquirectangularReflectionMapping
  scene.environment=env
  scene.environmentIntensity=.846
  let width=0,height=0
  const v3=new T.Vector3()
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||width===w&&height===h)return false
    width=w;height=h
    eye.aspect=w/h
    const device=Math.min(window.devicePixelRatio||1,2.18,Math.sqrt(2150000/(w*h)))
    renderer.setSize(Math.round(w*device),Math.round(h*device),false)
    eye.updateProjectionMatrix()
    return true
  }
  resize()
  function project(pos:V){
    v3.set(...pos).project(eye)
    return [(v3.x+1)*.5*width,(1-v3.y)*.5*height]
  }
  const ray=new T.Raycaster()
  const plane=new T.Plane(new T.Vector3(0,1,0))
  function onPlane(x:number,y:number,height:number){
    const r=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2(2*(x-r.x)/r.width-1,1-2*(y-r.y)/r.height),eye)
    plane.constant=-height
    return ray.ray.intersectPlane(plane,v3)?.clone()
  }
  function dispose(){
    const surfaces=new Set<T.Material>()
    const images=new Set<T.Texture>([env])
    const geometry=new Set<T.BufferGeometry>()
    scene.traverse(o=>{
      if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points||o instanceof T.Sprite){
        if(o instanceof T.InstancedMesh)o.dispose()
        if(!(o instanceof T.Sprite))geometry.add(o.geometry)
        for(const m of [o.material].flat())surfaces.add(m)
      }
      if(o instanceof T.DirectionalLight||o instanceof T.PointLight||o instanceof T.SpotLight)o.shadow.dispose()
    })
    for(const geo of geometry)geo.dispose()
    for(const m of surfaces){
      for(const v of Object.values(m))if(v instanceof T.Texture)images.add(v)
      m.dispose()
    }
    for(const t of images)t.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {scene,eye,renderer,resize,project,onPlane,dispose,fill,sun}
}

export const enamel=(color:number,roughness=.361,metalness=.086)=>
  new T.MeshStandardMaterial({color,roughness,metalness})
export const colored=(roughness=.473,metalness=.117)=>
  new T.MeshStandardMaterial({vertexColors:true,roughness,metalness,side:T.DoubleSide})
export function object<Geo extends T.BufferGeometry,Mat extends T.Material>(group:T.Object3D,geo:Geo,mat:Mat,pos:V,shadow=true){
  const mesh=new T.Mesh(geo,mat)
  mesh.position.set(...pos)
  mesh.castShadow=shadow
  mesh.receiveShadow=true
  group.add(mesh)
  return mesh
}
export function softBox(group:T.Object3D,pos:V,size:V,material:T.Material,r=.014){
  const [x,y,z]=size
  return object(group,r?new RoundedBoxGeometry(x,y,z,3,r):new T.BoxGeometry(x,y,z),material,pos)
}
export function panelArt(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void,lit=false){
  const map=texture(draw,w,h)
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  return lit?new T.MeshBasicMaterial({map,toneMapped:false}):new T.MeshStandardMaterial({map,roughness:.499})
}
export function glint(){
  const map=texture(c=>{
    const light=c.createRadialGradient(64,64,.3,64,64,64)
    light.addColorStop(0,'#fff9ee')
    light.addColorStop(.115,'#fff9e992')
    light.addColorStop(.311,'#fff7ef31')
    light.addColorStop(1,'#fff5ec00')
    c.fillStyle=light;c.fillRect(0,0,128,128)
  },128,128)
  return (group:T.Object3D,p:V,w:number,h:number,color:number,alpha=.534)=>{
    const node=new T.Sprite(new T.SpriteMaterial({map,color,opacity:alpha,depthWrite:false,transparent:true,blending:T.AdditiveBlending}))
    node.position.set(...p)
    node.scale.set(w,h,1)
    group.add(node)
    return node
  }
}
