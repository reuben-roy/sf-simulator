import * as T from 'three'
import type {RoomKit} from './room-kit'

// The polished patches keep a soft, moving reflection of the actual scene.
// Project through the last reflected eye, so even a skipped update stays
// attached to the floor as the player turns.
export function polishedStone(k:RoomKit,slab:T.Mesh,material:T.MeshStandardMaterial){
  const target=k.own(new T.WebGLRenderTarget(512,320,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}))
  const virtual=new T.PerspectiveCamera(),toward=new T.Vector3()
  const matrix=new T.Matrix4(),hasPicture={value:0}
  const before=material.onBeforeCompile
  material.customProgramCacheKey=()=> 'aisle-reflections'
  material.onBeforeCompile=function(shader,renderer){
    before.call(material,shader,renderer)
    Object.assign(shader.uniforms,{
      floorCamera:{value:matrix},floorFrame:{value:target.texture},shining:hasPicture
    })
    shader.vertexShader='varying vec3 aisle;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      aisle=(modelMatrix*vec4(transformed,1.)).xyz;
      #include <project_vertex>`)
    shader.fragmentShader='uniform mat4 floorCamera; uniform sampler2D floorFrame; uniform float shining; varying vec3 aisle;\n'+shader.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec4 pm=floorCamera*vec4(aisle,1.);
        vec2 st=.5+pm.xy*.5/max(.001,pm.w);
        float fading=smoothstep(.0,.09,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
        float grain=texture2D(roughnessMap,vRoughnessMapUv*.52).g;
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float gaze=abs(normalize(cameraPosition-aisle).y);
        float sheen=.29+.71*pow(1.-gaze,3.);
        vec2 warp=.078*N.xz+.011*(grain-.5);
        vec3 field=textureLod(floorFrame,clamp(st+warp,vec2(.001),vec2(.999)),1.25+1.71*grain).rgb;
        float edge=smoothstep(.0,.23,abs(fract(aisle.z*.281)-.5));
        float a=.28*shining*sheen*fading*(.78+.22*edge)*(.758+.423*grain);
        outgoingLight=mix(outgoingLight,field*1.39,a);
        #include <opaque_fragment>`)
  }
  const backing=k.scene.getObjectByName('floor base')??slab
  const up=new T.Vector3(),previous=new T.Vector3()
  let last=-1
  k.renderDetail=(renderer,eye,t)=>{
    if(eye.position.x>8.71||eye.position.x< -8.66){hasPicture.value=0;return}
    eye.getWorldDirection(toward)
    if(hasPicture.value&&t-last<.056&&toward.dot(previous)>.97)return
    last=t
    previous.copy(toward)
    virtual.position.copy(eye.position)
    virtual.position.y*=-1
    toward.y*=-1
    up.set(0,1,0).applyQuaternion(eye.quaternion)
    up.y*=-1
    virtual.up.copy(up)
    virtual.lookAt(toward.add(virtual.position))
    virtual.fov=eye.fov;virtual.aspect=eye.aspect
    virtual.near=.088;virtual.far=130
    virtual.updateProjectionMatrix()
    virtual.updateMatrixWorld()
    matrix.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse)
    const current=renderer.getRenderTarget(),shadow=renderer.shadowMap.needsUpdate
    try{
      slab.visible=false
      backing.visible=false
      renderer.shadowMap.needsUpdate=false
      renderer.setRenderTarget(target)
      renderer.render(k.scene,virtual)
      hasPicture.value=1
    }finally{
      backing.visible=true
      renderer.shadowMap.needsUpdate=shadow
      renderer.setRenderTarget(current)
      slab.visible=true
    }
  }
}

export function marketLights(k:RoomKit){
  const night={value:0}
  // The lamps are spaced with the structural bays. A single repeated field
  // replaces a point light and a shadow map for every pendant in the hall.
  for(const mat of [k.bare,k.detail,k.porcelainPaint]){
    const prior=mat.onBeforeCompile
    mat.customProgramCacheKey=()=> 'shop-light'
    mat.onBeforeCompile=function(s,r){
      prior.call(mat,s,r)
      s.uniforms.shopNight=night
      s.vertexShader='varying vec3 sale;\n'+s.vertexShader.replace('#include <project_vertex>',`
        sale=(modelMatrix*vec4(transformed,1.)).xyz;
        #include <project_vertex>`)
      s.fragmentShader='varying vec3 sale; uniform float shopNight;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 here=vec3(4.71*sign(sale.x),2.179,sale.z+mod(-sale.z+.592,1.184)-.592);
        vec3 dir=here-sale;
        float spread=max(.15,dot(n,normalize(dir)));
        float hue=smoothstep(2.,4.43,abs(sale.z))*(1.-smoothstep(2.1,2.5,sale.y));
        float d2=dot(dir,dir);
        float counter=hue*spread*4.3/(.64+d2);
        float row=pow(max(0.,1.-abs(abs(sale.x)-7.)*.44),2.);
        float glow=counter+hue*row*(.66+.564*cos(13.7*sale.y));
        outgoingLight+=vec3(1.,.623,.288)*diffuseColor.rgb*glow*(.828+.88*shopNight);
        #include <opaque_fragment>`)
    }
  }
  const ceiling=new T.Group()
  ceiling.name='shop-light'
  ceiling.userData.night=night
  k.scene.add(ceiling)
}
