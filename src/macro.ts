import * as T from 'three'

// A tabletop camera. A point at the focus distance stays sharp even with
// a moving background. Keep the foreground silhouette out of the blur taps.
export function closeLens(renderer:T.WebGLRenderer){
  const frame=new T.WebGLRenderTarget(1,1,{
    samples:Math.min(2,renderer.capabilities.maxSamples),
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType
  })
  const size=new T.Vector2(),projection=new T.Matrix4()
  const stage=new T.Scene()
  const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
  const lens=new T.ShaderMaterial({
    uniforms:{picture:{value:frame.texture},range:{value:frame.depthTexture},size:{value:size},
      unproject:{value:projection},focus:{value:.41},band:{value:.183},plane:{value:.65}},
    depthWrite:false,depthTest:false,
    vertexShader:`varying vec2 p;
      void main(){p=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
      varying vec2 p;
      uniform sampler2D picture,range;
      uniform vec2 size;
      uniform mat4 unproject;
      uniform float focus,band,plane;
      vec3 camera(vec2 uv){
        vec4 pt=unproject*vec4(uv*2.-1.,texture2D(range,uv).r*2.-1.,1.);
        return pt.xyz/pt.w;
      }
      void main(){
        vec3 at=camera(p);
        vec2 stepUV=1./size;
        vec3 normal=normalize(cross(dFdx(at),dFdy(at)));
        vec3 color=texture2D(picture,p).rgb;
        float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 d=vec2(cos(seed*6.283),sin(seed*6.283));
        float depth=-at.z;
        float nearBlur=smoothstep(band*.66,band*2.38,abs(depth-focus));
        float radius=min(15.,max(0.,abs(1.-focus/depth)-band*.47/focus)*34.)*size.y/1000.;
        float shade=0.,mass=1.;
        vec3 blur=color;
        float scale=clamp(.044*size.y*plane/max(.05,depth),8.,73.);
        for(int j=0;j<18;j++){
          float t=(float(j)+.7)/18.;
          vec3 delta=camera(p+d*stepUV*(1.35+t*t*scale))-at;
          float r2=dot(delta,delta);
          float cosine=max(0.,dot(normal,delta)*inversesqrt(max(.0000001,r2))-.146);
          shade+=cosine*max(0.,1.-r2*282.)/(1.+r2*381.);
          if(nearBlur>.001){
            vec2 uv=p+d*stepUV*sqrt(t)*radius;
            vec3 other=texture2D(picture,uv).rgb;
            float w=smoothstep(-.08,-.014,-camera(uv).z-depth)*(.73+min(dot(other,other),4.)*.58);
            blur+=other*w;mass+=w;
          }
          d=mat2(-.73737,-.67549,.67549,-.73737)*d;
        }
        color=mix(color,blur/mass,nearBlur);
        color*=max(.31,1.-shade*.241);
        vec2 off=(p-.5)*vec2(1.1,.92);
        color*=1.092-dot(off,off)*.647;
        color*=vec3(1.022,1.,.975);
        color+=vec3(.001,.0021,.0037);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(seed-.5)*.014;
      }`
  })
  const screen=new T.Mesh(new T.PlaneGeometry(2,2),lens)
  screen.frustumCulled=false
  stage.add(screen)
  function draw(scene:T.Scene,camera:T.PerspectiveCamera,focus:number,band=.17){
    renderer.getDrawingBufferSize(size)
    frame.setSize(size.x,size.y)
    lens.uniforms.focus.value=focus
    lens.uniforms.band.value=band
    lens.uniforms.plane.value=camera.projectionMatrix.elements[5]*.5
    projection.copy(camera.projectionMatrixInverse)
    renderer.setRenderTarget(frame)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(stage,ortho)
  }
  function dispose(){frame.dispose();screen.geometry.dispose();lens.dispose()}
  return {draw,dispose}
}
