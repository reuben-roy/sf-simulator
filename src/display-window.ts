import * as T from 'three'
import {bytes,inflate,photo} from './pack'
import {relief} from './window-depth'
import type {Finishes} from './workshop'

// Move each sample along its own line of sight into the recess between the
// street wall and the glass. Occlusion, perspective and parallax are still
// those of the original room, without drawing it twice or cutting the block.
export function displayWindow(root:T.Group,id:string,front:Finishes,w:number,h:number,rack=false){
  const name='through-'+id
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{
      clearance:{value:rack?.33:1},
      atlas:{value:null as T.Texture|null},layers:{value:1},cameraD:{value:1},
      aperture:{value:new T.Vector2(w*.5,h)},dark:front.darkness
    },
    vertexShader:`varying vec3 vUV;
      varying vec3 pos;
      varying vec3 eye;
      varying float backing;
      uniform float layers,cameraD,clearance;
      void main(){
        float range=cameraD-position.z;
        vUV=vec3(uv*range,range);
        eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
        pos=position;
        backing=step(-.01,pos.z);
        float i=floor(uv.y*layers+.0001);
        float z=.083+.113/(1.-.276*pos.z)-ceil(i*.5)*.0016;
        z=mix(z,.042,backing)*clearance;
        float t=(z-eye.z)/min(-.001,pos.z-eye.z);
        vec3 projected=eye+(pos-eye)*t;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(projected,1.)/max(.0001,t);
      }`,
    fragmentShader:`uniform sampler2D atlas;
      uniform vec2 aperture;
      uniform float dark;
      varying vec3 vUV;
      varying vec3 pos;
      varying vec3 eye;
      varying float backing;
      void main(){
        vec3 ray=pos-eye;
        vec2 p=eye.xy+ray.xy*((.197-eye.z)/ray.z);
        if(eye.z<.218||abs(p.x)>aperture.x||p.y<.01||p.y>aperture.y)discard;
        vec3 color=texture2D(atlas,vUV.xy/vUV.z,backing*3.3).rgb;
        color*=mix(.721,.625,dark)*(1.-.5*backing);
        color*=mix(vec3(1.),vec3(1.19,.866,.641),dark);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const geo=new T.BufferGeometry()
  const inside=new T.Mesh(geo,mat)
  inside.name='Through '+id
  inside.visible=false
  inside.raycast=()=>{}
  root.add(inside)
  let disposed=false
  mat.addEventListener('dispose',()=>{disposed=true})
  Promise.all([bytes(name+'.bin').then(inflate),photo(name)]).then(([data,map])=>{
    if(disposed)return
    const {points,uv,faces,central,count,d}=relief(data)
    mat.uniforms.atlas.value=map
    mat.uniforms.layers.value=count
    mat.uniforms.cameraD.value=d
    geo.setAttribute('position',new T.BufferAttribute(points,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    geo.setIndex(new T.BufferAttribute(faces,1))
    geo.boundingSphere=new T.Sphere(new T.Vector3(0,h*.5,.13),Math.hypot(w,h)*.51)
    inside.onBeforeRender=(_r,_s,camera)=>{
      const d=root.position.distanceToSquared(camera.position)
      geo.setDrawRange(0,d>38*38?6:d>21*21?central:faces.length)
    }
    inside.visible=true
  }).catch(()=>{mat.dispose()})
}
