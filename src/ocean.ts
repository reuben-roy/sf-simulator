import {coveShader} from './shoregrade'
import * as T from 'three'
import heights from './terrain.json'
import type {Outdoors} from './outdoors'

// The ring grid follows the camera. It spends most of its vertices on the
// first hundred metres. Swells stay in world space when the camera moves.
export function ocean(air:Outdoors,fog:T.FogExp2){
  const encoded=Uint8Array.from(heights,v=>Math.min(255,Math.max(0,(v+8)*8)))
  const coast=new T.DataTexture(encoded,601,601,T.RedFormat)
  coast.magFilter=coast.minFilter=T.LinearFilter
  coast.needsUpdate=true
  const mesh=new T.PlaneGeometry(2,2,218,218).rotateX(-Math.PI/2)
  const m=new T.ShaderMaterial({
    uniforms:{...air.uniforms,laps:{value:0},current:{value:Array.from({length:5},()=>new T.Vector2())},harbor:{value:0},harborMatrix:{value:new T.Matrix4()},harborImage:{value:null},coast:{value:coast},wavelet:{value:air.ripples},mist:{value:fog.color},density:{value:fog.density}},
    vertexShader:`
      uniform float oceanTime,raining;
      uniform sampler2D coast;
      varying vec3 worldP;
      varying vec4 wave;
      varying vec2 depth;
      void main(){
        float radius=max(abs(position.x),abs(position.z));
        float r=radius*radius;
        float size=106.*r+166.*r*r+15800.*pow(radius,23.);
        vec2 p=cameraPosition.xz + position.xz*(size/max(radius,.0001));
        vec2 uv=(p/32.+300.5)/601.;
        float sand=texture2D(coast,uv).r*(255./16.)-4.-.08;
        ${coveShader}
        float openSea=(1.-smoothstep(-8140.,-7610.,p.x))*smoothstep(-2540.,-1030.,p.y);
        float storm=1.+raining*.49;
        float fade=1.-smoothstep(100.,470.,size);
        float t=oceanTime;
        float a=p.x*.236-p.y*.022+.77*sin(p.y*.053+t*.16)+.42*sin(p.y*.145-t*.114)-t*.91;
        float b=p.x*.114+p.y*.048-t*.744+.53*sin(p.y*.015);
        float c=p.x*.459-p.y*.303+t*1.42;
        float d=p.x*.349+p.y*.537-t*1.63;
        float front=.5+.5*sin(a);
        float strength=openSea*fade*storm*(.86+.14*sin(p.y*.19+t*.43));
        float swell=(.27*sin(a)+.34*pow(front,6.)+.23*sin(b))*strength;
        float chop=(.034*sin(d)+.054*sin(c))*storm*fade;
        float water=.075+swell+chop;
        vec2 slope=vec2(.0637*cos(a)+.24*pow(front,5.)*cos(a)+.026*cos(b),
          (-.022+.04*cos(p.y*.053+t*.16)+.06*cos(p.y*.145-t*.114))*(.27+1.02*pow(front,5.))*cos(a)+.011*cos(b))*strength;
        slope+=vec2(.0248*cos(c)+.0118*cos(d),-.0163*cos(c)+.0183*cos(d))*storm*fade;
        // Flood the shelf behind a breaker. Wave height falls with depth
        // and the thin sheet washes up and back along the beach as one.
        float tide=smoothstep(-.88,.98,sand)*openSea;
        float runup=1.154+.175*sin(t*.73-p.y*.029)+.087*cos(t*.518+p.y*.17);
        water+=openSea*.697+tide*(.241+.153*sin(t*.739-p.y*.038));
        float margin=runup-sand;
        float wash=smoothstep(.41,1.09,sand)*openSea;
        float film=clamp(margin*.34+.011,.031,.246);
        water=mix(water,max(sand+film,water),smoothstep(-.76,-.16,margin)*tide);
        // Keep the mesh just clear of the sloping beach while the edge
        // is in frame. The moving contact line is resolved per fragment.
        float overlap=1.-smoothstep(1.59,1.74,sand);
        water=mix(water,min(sand+film,1.71),wash*overlap);
        slope*=1.-.8*wash;
        worldP=vec3(p.x,water,p.y);
        wave=vec4(slope,front,openSea);
        depth=vec2(water-sand,sand);
        gl_Position=projectionMatrix*viewMatrix*vec4(worldP,1.);
      }`,
    fragmentShader:`
      uniform float harbor,laps;
      uniform vec2 current[5];
      uniform sampler2D harborImage;
      uniform mat4 harborMatrix,projectionMatrix;
      uniform float oceanTime,cloudCover,darkness,raining,density;
      uniform sampler2D wavelet,skyImage,hazeImage,coast;
      uniform vec3 sunVector,sunWarmth,mist;
      varying vec3 worldP;
      varying vec4 wave;
      varying vec2 depth;
      const mat2 tilt=mat2(.755,.656,-.656,.755);
      void main(){
        vec3 v=cameraPosition-worldP;
        float dist=length(v);
        v/=max(dist,.01);
        float t=oceanTime;
        vec2 p=worldP.xz;
        vec3 a=texture2D(wavelet,p*.033+vec2(-.039,.013)*t).rgb-.5;
        vec3 b=texture2D(wavelet,(p*tilt)*.083+vec2(-.072,-.029)*t+a.rb*.046).rgb-.5;
        vec3 c=texture2D(wavelet,(tilt*p)*.264+vec2(.116,.071)*t+b.bg*.019).rgb-.5;
        vec3 d=texture2D(wavelet,p*.007-vec2(.006,.003)*t).rgb-.5;
        float rippleBand=smoothstep(-.17,.23,d.b+d.g*.41);
        vec2 s=(a.rg*.43+tilt*b.rg*.38+c.rg*tilt*.24+d.rg*.173)*(.64+.45*rippleBand+raining*.36);
        vec3 n=normalize(vec3(-s.x-wave.x,1.,-s.y-wave.y));
        vec3 ray=reflect(-v,n);
        float h=clamp(abs(ray.y),.001,.995);
        vec2 uv=vec2((atan(ray.z,ray.x)-atan(sunVector.z,sunVector.x))*.159154943+.599,.5-asin(h)*.318309886);
        vec3 sky=mix(textureLod(skyImage,uv,3.32).rgb,textureLod(hazeImage,uv,3.).rgb*.51,cloudCover);
        sky*=mix(vec3(1.),vec3(.021,.048,.112),darkness);
        sky=mix(mist*.69,sky,smoothstep(.0,.26,h));
        float sun=max(dot(ray,sunVector),0.);
        float shine=pow(sun,1670.)*8.+pow(sun,141.)*.46+pow(sun,12.)*.085;
        float fresnel=.032+.82*pow(1.-clamp(dot(v,n),.0,1.),4.);
        float shelf=1.-smoothstep(-1.78,.4,depth.y);
        vec3 deep=vec3(.007,.069,.134);
        vec3 bay=mix(vec3(.046,.283,.259),deep,shelf);
        vec3 water=mix(bay,vec3(.005,.114,.161),wave.w*.52);
        water*=.7+.38*smoothstep(.0,.9,sunVector.y);
        water*=1.-darkness*.94;
        water*=1.+a.b*.12+rippleBand*.18;
        vec3 col=mix(water,sky*vec3(.52,.75,.88),fresnel*(.67-.19*rippleBand));
        col+=sunWarmth*shine*(1.-cloudCover)*(.483+fresnel*.72);
        if(harbor>.0){
          vec4 q=harborMatrix*vec4(p.x,.075,p.y,1.);
          float lens=min(5.4,max(1.,projectionMatrix[1][1]*.32));
          vec2 j=q.xy/q.w*.5+.5+vec2(s.x*.044,s.y*.062)*lens;
          if(all(greaterThan(j,vec2(.002)))&&all(lessThan(j,vec2(.998)))){
            vec4 boats=texture2D(harborImage,j);
            float w=boats.a*min(.88,.19+.72*fresnel);
            col=mix(col,boats.rgb*vec3(.62,.76,.83),w);
          }
        }
        float close=1.-smoothstep(134.,407.,dist);
        float salt=a.b+.54*b.b+c.g*.41+d.r*.48;
        float wet=depth.x;
        if(wave.w>.8&&depth.y>.66){
          float sand=texture2D(coast,(p/32.+300.5)/601.).r*(255./16.)-4.-.08;
          float edge=1.154+.175*sin(t*.73-p.y*.029)+.087*cos(t*.518+p.y*.17);
          float margin=edge-sand+.037*salt+.028*sin(p.y*1.169+.351*t)+.043*d.b;
          if(margin<.0)discard;
          wet=mix(wet,.34*margin,smoothstep(.68,1.008,depth.y));
        }
        float thin=1.-smoothstep(.008,.146,wet);
        float wash=1.-smoothstep(.019,.039+.064*wave.w,wet+salt*.049);
        float white=wash*mix(.49,.51+.69*b.b+.47*d.b,wave.w);
        if(wave.w>.01 && close>.0){
          // Breakers form in patches at the lee of a crest. Evaluate the
          // short waves per pixel to keep whitecaps off the grid diagonals.
          float phase=p.x*.236-p.y*.022+.77*sin(p.y*.053+t*.16)+.42*sin(p.y*.145-t*.114)-t*.91;
          float sea=.5+.5*sin(phase+.32*salt+.4);
          float pulses=.64+.18*sin(.183*p.y+.36*t)+.095*cos(.31*p.x-.37*p.y)+.58*d.b;
          float crest=smoothstep(.76,.996,sea+salt*.24+.23*d.g);
          float spray=smoothstep(.17,.89,crest*pulses+.142*b.r+.37*c.r);
          float swash=smoothstep(.083,.72,(.263+.81*sea)*(.39+.26*a.r+1.62*b.b+.76*c.b+.37*d.r));
          float shallows=1.-smoothstep(.41,1.67,depth.x);
          white=max(white,clamp(spray*.78+swash*(.18+.31*shallows),0.,1.)*wave.w);
          vec3 wetSand=mix(vec3(.16,.117,.075),sky*vec3(.642,.692,.732),.18+.64*fresnel);
          col=mix(col,wetSand,thin*.949*wave.w*(1.-darkness));
          col+=vec3(.007,.069,.055)*sea*wave.w*(1.-darkness);
        }
        if(laps>.0&&dist<230.){
          float energy=0.;
          for(int i=0;i<5;i++){
            vec2 off=p-current[i];
            float radius=length(off);
            float ridge=.5+.5*cos(radius*37.-t*7.1+salt*4.);
            float trace=1.-smoothstep(.24,1.259,radius+.26*salt);
            energy+=trace*(.216+.396*ridge+.535*salt);
          }
          col*=1.-.38*clamp(energy,.0,1.);
          white=max(white,smoothstep(.17,.966,energy));
        }
        vec3 foam=(vec3(.63,.722,.696)+sunWarmth*.158)*(1.-darkness*.94)*(1.-cloudCover*.47);
        col=mix(col,foam,white*close*(.88+.12*clamp(salt*4.,-1.,1.)));
        float fog=max(.000327,density)*dist;
        col=mix(col,mist,1.-exp(-fog*fog));
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  })
  const sea=new T.Mesh(mesh,m)
  sea.name='Pacific Ocean and San Francisco Bay'
  sea.frustumCulled=false
  sea.renderOrder=29
  sea.onBeforeRender=()=>{m.uniforms.density.value=fog.density}
  m.addEventListener('dispose',()=>coast.dispose())
  return sea
}
