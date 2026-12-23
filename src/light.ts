import {districtShader,type Outdoors} from './outdoors'
import * as T from 'three'

export function mineral(m:T.MeshLambertMaterial, air:Outdoors) {
  m.onBeforeCompile=s=>{
    districtShader(s,air)
    s.uniforms.grain={value:air.plaster}
    s.uniforms.silt={value:air.earth}
    s.fragmentShader='uniform sampler2D grain,silt;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 nWorld=inverseTransformDirection(normal,viewMatrix);
      vec2 p=districtPosition.xz;
      if(abs(nWorld.y)<.56) p=vec2(dot(districtPosition.xz,vec2(nWorld.z,-nWorld.x)),-districtPosition.y);
      vec3 earth=texture2D(silt,p*.53).rgb;
      float variation=texture2D(grain,p*.47).r;
      float mud=smoothstep(.42,.9,nWorld.y)*smoothstep(.08,.24,diffuseColor.r-diffuseColor.b);
      outgoingLight*=mix(.73+variation*.89,.41+earth.g*2.55,mud);
      #include <opaque_fragment>`)
  }
  return m
}

export function marineSky(color:T.Color, air:Outdoors) {
  const sky=new T.Mesh(new T.SphereGeometry(9400,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{ ...air.uniforms,horizon:{value:color} },
    vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
      varying vec3 ray;
      uniform vec3 horizon,sunVector,sunWarmth;
      uniform sampler2D skyImage,hazeImage;
      uniform float darkness,raining,oceanTime,cloudCover;
      void main(){
        vec3 d=normalize(ray);
        float h=clamp(d.y,0.,1.);
        float a=max(dot(d,sunVector),0.);
        float u=(atan(d.z,d.x)-atan(sunVector.z,sunVector.x))*.159154943+.599;
        float v=.5-asin(h)*.318309886;
        vec2 p=vec2(u+oceanTime*.000055,v);
        // Longitude wraps at the western horizon. The texture repeats there,
        // but its unwrapped derivative would choose the coarsest mip level.
        vec2 dx=dFdx(p),dy=dFdy(p);
        dx.x-=round(dx.x);
        dy.x-=round(dy.x);
        vec3 daylight=textureGrad(skyImage,p,dx,dy).rgb;
        vec3 rain=textureGrad(hazeImage,p,dx,dy).rgb*.58;
        vec3 col=mix(daylight,rain,cloudCover);
        col*=mix(vec3(1.),vec3(.021,.048,.112),darkness);
        col=mix(horizon,col,smoothstep(.0,.22,h));
        col+=sunWarmth*(pow(a,19.)*.23+pow(a,166.)*.48+pow(a,5200.)*4.)*(1.-cloudCover*.94);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }))
  sky.renderOrder=48
  return sky
}
