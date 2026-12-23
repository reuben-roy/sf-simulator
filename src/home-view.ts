import * as T from 'three'
import {type Outdoors,commonGLSL} from './outdoors'
import {bytes,inflate,textureFromBytes} from './pack'
import {roomMesh} from './home-mesh'
import type {HomePane} from './home-panes'

const near=10, far=16, limit=12

function glass(air:Outdoors){
  const {darkness,cityImage,raining}=air.uniforms
  return new T.ShaderMaterial({
    transparent:true,depthWrite:true,
    uniforms:{
      darkness,cityImage,raining,
      atlas:{value:null as T.Texture|null},
      size:{value:new T.Vector3()}, // total width, floor spacing, projection
      sill:{value:new T.Vector2()},
      glass:{value:new Float32Array(16)},
      fade:{value:0},
      dressing:{value:0},
    },
    vertexShader:`
      uniform vec3 size;
      varying vec3 room,eye;
      varying vec3 tangent;
      varying vec2 mapUV;
      void main(){
        mapUV=uv;
        eye=(cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix);
        tangent=modelMatrix[0].xyz;
        room=position*vec3(max(1.,(size.x+.18)*.2),size.y/3.12,1.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(room,1.);
      }`,
    fragmentShader:commonGLSL+`
      varying vec3 room,eye,tangent;
      uniform mat4 projectionMatrix;
      uniform sampler2D atlas;
      uniform vec3 size;
      uniform vec2 sill;
      uniform vec4 glass[4];
      uniform float fade,dressing;
      varying vec2 mapUV;

      // Find the entry point on the outside of the bay. Its three faces
      // form a convex opening. All three see the same furniture and floor.
      void main(){
        vec3 ray=room-eye;
        if(eye.z<=size.z+.065 || ray.z>=-.001)discard;
        float t=(size.z-eye.z)/ray.z;
        vec3 normal=vec3(0.,0.,1.);
        if(size.z>0.){
          float slope=size.z/(.24*size.x);
          for(int i=0;i<2;i++){
            vec3 n=vec3(i==0?slope:-slope,0.,1.);
            float side=.5*size.x*slope-dot(eye,n);
            if(side<0.){
              if(dot(ray,n)>=-.001)discard;
              float u=side/dot(ray,n);
              if(u>t){t=u;normal=normalize(n);}
            }
          }
        }
        if(t<=0.||t>=1.)discard;
        vec3 p=eye+ray*t;
        float height=size.z>0.?177.:157.;
        float y=(1.-(p.y-sill.x)/sill.y)*height;
        if(y<0.||y>height||(y>35.&&y<41.)||(y>96.&&y<101.))discard;
        bool openPane=false;
        float edge=100.;
        vec4 aperture=vec4(0.);
        for(int i=0;i<4;i++){
          vec4 a=glass[i];
          if(a.y==0.)break;
          float x=(p.x-a.x)*a.z/a.y;
          float halfW=a.z*.5;
          if(abs(x)>halfW)continue;
          if(x>=-2. && x<=(a.z==195.?7.:2.))discard;
          if(a.z==195. && abs(abs(x)-a.z*.25)<2.)discard;
          if(y<35. && a.w==1. && mod(x+halfW,a.z/6.)<3. && x+halfW>3.)discard;
          edge=min(halfW-abs(x),min(y,height-y));
          aperture=a;
          openPane=true;
          break;
        }
        if(!openPane)discard;

        // Preserve true perspective, but compress the depth of the furniture
        // into the few centimetres between masonry and glass. Pedestrians,
        // projecting trim and passing cars continue to occlude the interior.
        float distanceToGlass=t/gl_FragCoord.w;
        float recess=(1.-t)/gl_FragCoord.w;
        float depth=distanceToGlass-.065+.052*(1.-exp2(-recess*.43));
        gl_FragDepth=.5*(1.-projectionMatrix[2].z+projectionMatrix[3].z/max(.091,depth));
        vec3 dir=normalize(ray);
        float grazing=1.-abs(dot(dir,normal));
        vec3 back=reflect(dir,normal);
        vec3 reflected=tangent*back.x+vec3(0.,back.y,0.)+vec3(-tangent.z,0.,tangent.x)*back.z;
        vec3 city=cityReflection(reflected,1.33);
        vec3 inside=texture2D(atlas,mapUV,-.45).rgb;
        inside*=mix(vec3(.33,.317,.303),vec3(.907,.625,.407),darkness);
        inside*=.67+.33*smoothstep(0.,9.,edge);
        // Soft furnishings sit behind the glass. Offset them along the
        // sightline so an oblique view reveals the inside edge of the jamb.
        float seed=fract(dressing+aperture.x*.39);
        float incidence=max(.21,abs(dot(dir,normal)));
        vec3 inner=p+dir*(.095/incidence);
        float u=(inner.x-aperture.x)/aperture.y+.5;
        float v=1.-(inner.y-sill.x)/sill.y;
        vec3 linen=mix(vec3(.118,.132,.117),vec3(.238,.194,.146),seed);
        linen*=mix(vec3(1.),vec3(2.61,1.83,1.42),darkness);
        float shade=.047+.153*seed*seed;
        if(v<shade) {
          float fold=fract((shade-v)*sill.y*19.);
          float shadow=.43+.61*smoothstep(0.,.57,fold)-.27*smoothstep(.9,1.,fold);
          inside=linen*shadow;
          if((shade-v)*sill.y<.02)inside=linen*1.23;
        }else if(seed>.18 && size.z<.01){
          float tuck=.047+.038*seed+.296*pow(abs(v-.61),2.);
          float opening=min(u,1.-u);
          float wave=opening/(tuck+.02)*20.;
          float light=.686+.222*sin(wave)+.115*sin(wave*1.97+2.);
          float hem=tuck+.0031*sin(v*9.);
          inside=mix(linen*light,inside,smoothstep(hem-.002,hem+.002,opening));
        }
        float f=.147+.61*pow(grazing,3.);
        vec3 color=inside*(1.-f)+city*f+vec3(.003,.005,.007);
        gl_FragColor=vec4(color,fade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

export function homeViews(scene:T.Scene,air:Outdoors,slow:boolean){
  const pool: T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[]
  const assets=new Map<number,{geo:T.BufferGeometry,map:Awaited<ReturnType<typeof textureFromBytes>>}>()
  const pending=new Set<number>()
  const group=new T.Group()
  group.name='Furnished windows'
  scene.add(group)
  const bounds=new T.Sphere(),vp=new T.Matrix4(),frustum=new T.Frustum()
  let closed=false
  async function fetchRoom(slot:number){
    pending.add(slot)
    const name='inside-'+String(slot).padStart(2,'0')
    try{
      const [bin,img]=await Promise.all([bytes(name+'.bin').then(inflate),bytes(name+'.webp')])
      if(closed)return
      const geo=roomMesh(bin), map=await textureFromBytes(img)
      if(closed){geo.dispose();map.image.close();map.dispose();return}
      map.anisotropy=4
      assets.set(slot,{geo,map})
      pending.delete(slot)
    }catch{
      // A missing optional asset leaves the original windows in place.
      pending.delete(slot)
      failed.add(slot)
    }
  }
  const failed=new Set<number>()
  const candidates:{pane:HomePane,d:number}[]=[]
  function update(panes:HomePane[],camera:T.Camera,x:number,y:number,z:number){
    const eye=camera.position
    const cap=slow?5:limit
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    candidates.length=0
    for(const pane of panes){
      const [a,b,c]=pane.center,dy=b+pane.height*.5-y
      const d=(x-a)**2+(z-c)**2+dy*dy
      if(d>=far*far || (eye.z-c)*pane.rightX-(eye.x-a)*pane.rightZ<=pane.depth+.07)continue
      bounds.center.set(a,b+pane.bottom+pane.glassHeight*.5,c)
      bounds.radius=Math.hypot(pane.width*.5,pane.glassHeight*.5,pane.depth)
      if(frustum.intersectsSphere(bounds))candidates.push({pane,d})
    }
    candidates.sort((l,r)=>l.d-r.d)
    let count=0
    for(let i=0;i<Math.min(candidates.length,cap);i++){
      const {pane:r,d}=candidates[i]
      const asset=assets.get(r.slot)
      if(!asset){
        if(pending.size<2&&!pending.has(r.slot)&&!failed.has(r.slot))void fetchRoom(r.slot)
        continue
      }
      let mesh=pool[count++]
      if(!mesh){
        mesh=new T.Mesh(asset.geo,glass(air))
        mesh.raycast=()=>{}
        mesh.frustumCulled=false
        pool.push(mesh)
        group.add(mesh)
      }
      mesh.visible=true
      mesh.geometry=asset.geo
      mesh.position.set(...r.center)
      mesh.rotation.y=Math.atan2(-r.rightZ,r.rightX)
      const u=mesh.material.uniforms
      u.size.value.set(r.width,r.height,r.depth)
      u.sill.value.set(r.bottom,r.glassHeight)
      u.glass.value.fill(0)
      u.glass.value.set(r.openings)
      u.atlas.value=asset.map
      u.dressing.value=r.slot*.618+.173+Math.sin(r.center[0]*1.72+r.center[2])*.17
      u.fade.value=1-T.MathUtils.smoothstep(Math.sqrt(d),near,far)
    }
    for(let i=count;i<pool.length;i++)pool[i].visible=false
    return count
  }
  function dispose(){
    closed=true
    group.removeFromParent()
    for(const mesh of pool)mesh.material.dispose()
    for(const {geo,map} of assets.values()){
      geo.dispose()
      map.image.close()
      map.dispose()
    }
    assets.clear()
  }
  return {update,dispose}
}
