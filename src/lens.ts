import { Temporal } from './temporal'
import { FrameMeter, scales, upscale, type Upscale } from './upscale'
import * as T from 'three'
import {weatherPass} from './rain'
import {Shutter,shutterGLSL} from './drive-shutter'
import type {V} from './geometry'
import type { Outdoors } from './outdoors'

// Resolve the street and its depth together. The contact shadows and light
// scatter are evaluated before display conversion, including for the cockpit.
export class Lens {
  private meter = new FrameMeter()
  private temporal?: Temporal
  private mode?: Upscale
  private samples: number
  private readonly street: boolean
  private readonly canResolve: boolean

  get presentation(): Upscale {
    return this.canResolve || scales[upscale]===1 ? upscale : 'auto'
  }

  private surface:T.WebGLRenderTarget
  private shade=new T.WebGLRenderTarget(1,1,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:false})
  private occlude:T.ShaderMaterial
  private shadeSize=new T.Vector2()
  private factor:number
  readonly shutter=new Shutter()
  private stage=new T.Scene()
  private eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  private dimensions=new T.Vector2()
  private material:T.ShaderMaterial
  private screen:T.Mesh
  private sun=new T.Vector3()
  private direct=false
  private lamps=Array.from({length:12},()=>new T.Vector3())
  private direction=new T.Vector3()
  private origin=new T.Vector3()
  private rotation=new T.Matrix3()
  constructor(private renderer:T.WebGLRenderer,private air:Outdoors,lightweight:boolean,{windows=false,street=false,phone=false}={}) {
    this.street=street
    this.canResolve=renderer.extensions.has('EXT_color_buffer_float') && !lightweight
    const hdr=this.canResolve
    const lowCost=lightweight||phone
    this.surface=new T.WebGLRenderTarget(1,1,{
      depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
      samples:lowCost?0:Math.min(2,renderer.capabilities.maxSamples),
      type:hdr?T.HalfFloatType:T.UnsignedByteType,
    })
    this.samples=this.surface.samples
    if(street)renderer.domElement.dataset.temporal=this.canResolve?'available':'unavailable'
    this.factor=lowCost ? .44 : .64
    this.material=new T.ShaderMaterial({
      depthTest:false,depthWrite:false,
      uniforms:{
        ...air.uniforms,...this.shutter.uniforms,
        shadeMap:{value:this.shade.texture},shadeSize:{value:this.shadeSize},
        projection:{value:new T.Matrix4()},fromEye:{value:new T.Matrix3()},toCab:{value:new T.Matrix3()},
        lamps:{value:this.lamps},headlamp:{value:0},lightOrigin:{value:this.origin},lightDirection:{value:this.direction},
        sceneMap:{value:this.surface.texture},distanceMap:{value:this.surface.depthTexture},
        resolution:{value:this.dimensions},inverseProjection:{value:new T.Matrix4()},
        solar:{value:this.sun},focus:{value:0},hdr:{value:Number(hdr)},inside:{value:0},
      },
      defines:{SAMPLES:lowCost?6:12,...(windows?{WINDOWS:1}:{})},
      vertexShader:`
        varying vec2 at;
        void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}
      `,
      fragmentShader:`
        varying vec2 at;
        uniform sampler2D sceneMap,distanceMap,shadeMap;
        uniform vec2 shadeSize;
        uniform mat4 inverseProjection;
        uniform vec2 resolution;
        uniform vec3 solar,sunWarmth;
        uniform float focus,dampness,oceanTime,raining,darkness,hdr,inside;
        float noise(vec2 p){
          vec3 p3=fract(vec3(p.xyx)*.1031);
          p3+=dot(p3,p3.yzx+33.33);
          return fract((p3.x+p3.y)*p3.z);
        }
        vec3 eyePosition(vec2 uv){
          float d=texture2D(distanceMap,uv).r;
          vec4 q=inverseProjection*vec4(2.*uv-1.,2.*d-1.,1.);
          return q.xyz/q.w;
        }
        ${weatherPass}
        ${shutterGLSL}
        // Keep the soft contact shadow on its own depth plane. A weighted
        // gather removes high-frequency sample noise without outlining objects.
        float ambient(vec2 p, float z) {
          vec2 uv=p*shadeSize-.5;
          vec2 k=fract(uv);
          float total=.016, weight=.016;
          for(int j=-1;j<=2;j++)for(int i=-1;i<=2;i++){
            vec2 d=vec2(float(i),float(j))-k;
            vec3 v=texture2D(shadeMap,p+d/shadeSize).rgb;
            float depth=v.g+v.b/255.;
            float edge=1.-smoothstep(.0014,.012,abs(depth-sqrt(z/75.)));
            float w=max(0.,1.-dot(d,d)*.187)*edge;
            weight+=w; total+=v.r*w;
          }
          return total/weight;
        }
        vec3 shoulder(vec3 x){
          vec3 high=max(x-vec3(.61),vec3(0.));
          return min(x,vec3(.61))+.405*(1.-exp(-high*2.4));
        }
        void main(){
          vec3 eye=eyePosition(at);
          vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
          vec3 base=texture2D(sceneMap,at).rgb;
          float grain=noise(gl_FragCoord.xy);
          base=exposeStreet(base,eye,grain);
          float focusBias=max(0.,abs(1.-focus/max(.01,-eye.z))-.34);
          if(focus>0.&&focusBias>.01){
            float radius=min(9.,focusBias*5.4)*resolution.y/960.;
            vec3 acc=base;
            float w=1.;
            vec2 dir=vec2(cos(grain*6.283),sin(grain*6.283));
            for(int k=0;k<14;k++){
              vec2 uv=at+dir*radius*sqrt((float(k)+.51)/14.)/resolution;
              vec3 c=texture2D(sceneMap,uv).rgb;
              float edge=1.-smoothstep(.27,.69,abs(focus/eyePosition(uv).z-focus/eye.z));
              float scale=(.51+min(dot(c,c),2.))*edge;
              w+=scale;
              acc+=c*scale;
              dir=mat2(-.73737,-.67549,.67549,-.73737)*dir;
            }
            base=acc/w;
          }
          if(-eye.z<75.){
            float ao=ambient(at,-eye.z);
            base*=mix(ao,1.,.09*min(1.,dot(base,vec3(.333))));
          }
          if(dampness>.001&&-eye.z>1.25&&-eye.z<80.){
            float film=1.-texture2D(sceneMap,at).a;
            if(film>.04)base=groundReflection(eye,normal,-eye.z,film,base);
          }
          if((darkness>.01||raining>.01)&&-eye.z>1.1)base=localLight(eye,normal,base,-eye.z);
          if(raining>.05)base=fallingRain(eye,base);
          vec2 aspect=vec2(resolution.x/resolution.y,1.);
          vec2 off=at-solar.xy;
          float d=length(off*aspect);
          if(solar.z>.01 && d<1.4 && darkness<.97){
            float clear=0.;
            for(int i=0;i<9;i++){
              float fraction=(float(i)+grain)/9.;
              vec2 uv=at-off*fraction;
              clear+=smoothstep(.9994,.99989,texture2D(distanceMap,uv).r);
            }
            base+=sunWarmth*(clear/9.)*(.068*exp(-2.6*d)+.32*exp(-12.*d))*solar.z*(1.-.86*raining);
          }
          vec3 bloom=vec3(0.);
          for(int i=0;i<6;i++){
            float a=2.4*float(i);
            vec2 uv=at+vec2(cos(a),sin(a))*(3.+float(i)*1.5)/resolution;
            bloom+=max(vec3(0.),texture2D(sceneMap,uv).rgb-vec3(.79));
          }
          base+=bloom*.023;
          float l=dot(base,vec3(.23,.68,.09));
          vec3 film=mix(vec3(l),base,.95);
          film*=vec3(1.052,1.017,.993);
          film+=vec3(.0028,.0048,.0096)*(1.-smoothstep(0.,.26,l));
          film=pow(max(film,vec3(0.)),vec3(1.072))*1.10;
          film=mix(film,shoulder(film),hdr);
          vec2 v=(at-.5)*vec2(1.,.88);
          film*=1.-.29*dot(v,v);
          gl_FragColor=vec4(film,1.);
          #ifdef WINDOWS
            gl_FragColor.a=texture2D(sceneMap,at).a;
          #endif
          #ifdef TEMPORAL
            gl_FragColor=sRGBTransferOETF(gl_FragColor);
          #else
            #include <colorspace_fragment>
            gl_FragColor.rgb+=(grain-.5)*.013;
          #endif
        }
      `
    })
    this.occlude=new T.ShaderMaterial({
      uniforms:this.material.uniforms,depthWrite:false,depthTest:false,
      defines:{SAMPLES:lowCost?9:24},
      vertexShader:this.material.vertexShader,
      fragmentShader:`
        varying vec2 at;
        uniform sampler2D distanceMap;
        uniform mat4 inverseProjection;
        uniform vec2 resolution;
        vec3 sampleView(vec2 p) {
          vec4 h=inverseProjection*vec4(p*2.-1.,texture2D(distanceMap,p).r*2.-1.,1.);
          return h.xyz/h.w;
        }
        void main(){
          vec3 center=sampleView(at);
          float depth=-center.z;
          if(depth>75.){gl_FragColor=vec4(1.,1.,0.,1.);return;}
          vec2 px=1./resolution;
          vec3 x1=sampleView(at+vec2(px.x,0.))-center, x2=center-sampleView(at-vec2(px.x,0.));
          vec3 y1=sampleView(at+vec2(0.,px.y))-center, y2=center-sampleView(at-vec2(0.,px.y));
          vec3 normal=normalize(cross(abs(x1.z)<abs(x2.z)?x1:x2,abs(y1.z)<abs(y2.z)?y1:y2));
          float size=clamp(resolution.y*.37/depth,2.,80.);
          float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
          vec2 u=vec2(cos(seed*6.283),sin(seed*6.283));
          float amount=0.;
          for(int i=0;i<SAMPLES;i++){
            float t=(float(i)+.5)/float(SAMPLES);
            vec3 delta=sampleView(at+u*(1.6+t*t*size)*px)-center;
            float r2=max(1e-5,dot(delta,delta));
            float cosine=max(0.,dot(normal,delta)*inversesqrt(r2)-.115);
            amount+=cosine*max(0.,1.-r2*.85)/(1.+r2*2.8);
            u=mat2(-.73737,-.67549,.67549,-.73737)*u;
          }
          float occl=1.-min(.79,amount*(3.62/float(SAMPLES)))*(1.-smoothstep(19.,75.,depth));
          float d=sqrt(depth/75.)*255.;
          gl_FragColor=vec4(occl,floor(d)/255.,fract(d),1.);
        }
      `
    })
    this.screen=new T.Mesh(new T.PlaneGeometry(2,2),this.material)
    this.screen.frustumCulled=false
    this.stage.add(this.screen)
  }
  // Match the linear offscreen target used for gameplay. Compiling with
  // the default framebuffer would request a different set of shaders.
  prepare(object:T.Object3D,scene:T.Scene,camera:T.Camera){
    const r=this.renderer,previous=r.getRenderTarget()
    if(!this.direct)r.setRenderTarget(this.surface)
    try{r.compile(object,camera,scene)}
    finally{if(!this.direct)r.setRenderTarget(previous)}
  }
  draw(scene:T.Scene,camera:T.PerspectiveCamera,lights:V[]=[],vehicle?:T.Group,inside=false,bike=false,cable=false) {
    const r=this.renderer
    if(this.direct){r.render(scene,camera);return}
    r.getDrawingBufferSize(this.dimensions)
    const data=r.domElement.dataset
    if(this.street && this.mode!==this.presentation){
      this.mode=this.presentation
      const scale=scales[this.mode]
      this.temporal?.dispose()
      this.temporal=scale>1?new Temporal(scale):undefined
      if(this.temporal)this.material.defines.TEMPORAL=1
      else delete this.material.defines.TEMPORAL
      this.material.needsUpdate=true
      const samples=this.temporal?0:this.samples
      if(this.surface.samples!==samples){
        this.surface.dispose()
        this.surface.samples=samples
      }
      data.upscale=this.mode
    }
    const temporal=this.temporal
    temporal?.begin(camera,vehicle,this.dimensions,this.air.uniforms.raining.value*.45)
    const {x:w,y:h}=this.dimensions
    if(this.street && data.internal!==w+'×'+h)data.internal=w+'×'+h
    this.surface.setSize(w,h)
    const u=this.material.uniforms
    u.inverseProjection.value.copy(camera.projectionMatrixInverse)
    u.projection.value.copy(camera.projectionMatrix)
    u.fromEye.value.setFromMatrix4(camera.matrixWorld)
    u.inside.value=Number(inside)
    u.headlamp.value=vehicle?bike?.33:cable?1.36:1:0
    if(vehicle){
      u.toCab.value.setFromMatrix4(vehicle.matrixWorld).transpose().multiply(u.fromEye.value)
      this.rotation.setFromMatrix4(vehicle.matrixWorld)
      this.direction.set(0,-.061,1).normalize().applyMatrix3(this.rotation).transformDirection(camera.matrixWorldInverse)
      this.origin.set(0,bike?.94:cable?.921:.696,bike?.44:cable?4.698:2.27).applyMatrix4(vehicle.matrixWorld).applyMatrix4(camera.matrixWorldInverse)
    }
    if(this.air.uniforms.darkness.value>0||this.air.uniforms.raining.value>0){
      const {x,z}=camera.position
      let i=0
      const order=(a:V)=>(a[0]-x)**2+(a[2]-z)**2
      for(const l of lights.slice().sort((a,b)=>order(a)-order(b))){
        if(i>=this.lamps.length)break
        const v=this.lamps[i].set(...l).applyMatrix4(camera.matrixWorldInverse)
        if(v.z<0||v.lengthSq()<378)i++
      }
      if(i<this.lamps.length)this.lamps[i].z=999
    }
    const viewSun=this.sun.copy(this.air.uniforms.sunVector.value).transformDirection(camera.matrixWorldInverse)
    const amount=T.MathUtils.smoothstep(-viewSun.z,.08,.56)
    viewSun.applyMatrix4(camera.projectionMatrix)
    this.sun.set(.5+.5*viewSun.x,.5+.5*viewSun.y,amount)
    r.setRenderTarget(this.surface)
    try { r.render(scene,camera) }
    finally { temporal?.restore(camera) }
    this.shadeSize.set(Math.ceil(w*this.factor),Math.ceil(h*this.factor))
    this.shade.setSize(this.shadeSize.x,this.shadeSize.y)
    r.setRenderTarget(this.shade)
    this.screen.material=this.occlude
    r.render(this.stage,this.eye)
    this.screen.material=this.material
    r.setRenderTarget(temporal?.input??null)
    r.render(this.stage,this.eye)
    temporal?.finish(r,this.stage,this.eye,this.screen,this.surface.depthTexture!)
    if(this.street)this.meter.update(r.domElement)
  }
  focus(distance:number){this.material.uniforms.focus.value=distance}
  simplify(){
    this.direct=true
    this.surface.dispose()
  }
  destroy(){
    this.temporal?.dispose()
    this.material.dispose()
    this.shade.dispose()
    this.occlude.dispose()
    this.screen.geometry.dispose()
    this.surface.dispose()
  }
}
