// Screenspace reflections sample the live road scene. The paving pass keeps
// the water film in alpha for this pass only. Opaque materials write one.
export const weatherPass = `
uniform mat4 projection;
uniform mat3 fromEye, toCab;
uniform vec3 lamps[12];
uniform vec3 lightOrigin,lightDirection;
uniform float headlamp;

vec2 screenAt(vec3 p){
  vec4 clip=projection*vec4(p,1.);
  return .5+.5*clip.xy/clip.w;
}
vec3 localLight(vec3 eye,vec3 n,vec3 color,float depth){
  vec3 amount=vec3(0.);
  vec3 ray=normalize(eye);
  vec3 transmitted=vec3(0.);
  for(int i=0;i<12;i++){
    vec3 lamp=lamps[i];
    if(lamp.z>200.)break;
    vec3 offset=lamp-eye;
    float d2=dot(offset,offset);
    vec3 warm=vec3(1.,.592,.247);
    if(d2<385.){
      float incidence=max(dot(n,normalize(offset)),.0);
      float range=1.-smoothstep(105.,385.,d2);
      float attenuation=range*(.14+.86*incidence)/(4.+d2);
      amount+=warm*attenuation*43.;
    }
    if(lamp.z<-.05&&depth+.7>-lamp.z){
      float lightRange=length(lamp);
      float distanceToBeam=length(cross(lamp,ray));
      if(distanceToBeam<5.){
        vec2 lampUV=screenAt(lamp);
        float visible=step(.0,min(min(lampUV.y,1.-lampUV.y),min(lampUV.x,1.-lampUV.x)));
        visible*=smoothstep(-1.,-.16,lamp.z-eyePosition(lampUV).z);
        float glow=2.7*exp(-distanceToBeam*8.)+.28*exp(-distanceToBeam*1.47)+.078*exp(-distanceToBeam*.75);
        transmitted+=warm*visible*glow*(1.-smoothstep(49.,112.,lightRange));
      }
    }
  }
  if(headlamp>1.2&&lightOrigin.z<-.18&&depth+.65>-lightOrigin.z){
    float d=length(cross(lightOrigin,ray));
    float forwardFacing=max(.0,dot(lightDirection,-ray));
    if(d<4.&&forwardFacing>.1){
      vec2 uv=screenAt(lightOrigin);
      float visible=smoothstep(-.34,-.09,lightOrigin.z-eyePosition(uv).z);
      float glow=2.23*exp(-d*8.)+.58*exp(-d*2.54)+.087*exp(-d*1.2);
      transmitted+=vec3(1.,.61,.18)*visible*glow*forwardFacing*.72;
    }
  }
  vec3 mount=eye-lightOrigin;
  float forward=dot(mount,lightDirection);
  if(forward>.18&&forward<49.&&headlamp>.0){
    float beam=length(mount-lightDirection*forward)/(.77+forward*.45);
    float road=(fromEye*mount).y;
    float high=1.-smoothstep(.02,.33+forward*.026,road);
    float core=(1.-smoothstep(.46,1.,beam))*high*(1.-smoothstep(21.,48.,forward));
    float lightFalloff=13.9/(forward*forward*.018+5.);
    amount+=vec3(.88,.935,1.)*core*lightFalloff*headlamp;
  }
  return color+(.026+min(color,vec3(.21))*1.39)*amount*(.82*darkness+.14*raining)+transmitted*darkness;
}
vec3 groundReflection(vec3 eye,vec3 n,float depth,float film,vec3 color){
  vec3 eyeRay=normalize(eye);
  float glancing=1.-max(0.,-dot(n,eyeRay));
  vec3 r=reflect(eyeRay,n);
  vec2 uv=vec2(0.);
  float hit=0.;
  float lastStep=.08;
  for(int i=0;i<16;i++){
    float stride=.19*exp2(float(i)*.578);
    vec3 probe=eye+r*stride;
    if(probe.z>-.09)break;
    uv=screenAt(probe);
    if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>1.)break;
    float z=eyePosition(uv).z-probe.z;
    if(z>.033&&z<min(24.,stride*.97)){
      for(int k=0;k<4;k++){
        float middle=(lastStep+stride)*.5;
        vec3 p=eye+r*middle;
        vec2 h=screenAt(p);
        if(eyePosition(h).z>p.z+.019){stride=middle;uv=h;}
        else lastStep=middle;
      }
      hit=1.;break;
    }
    lastStep=stride;
  }
  float edge=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
  float weight=film*hit*mix(.43,.86,glancing)*smoothstep(0.,.056,edge);
  float ripple=(1.-film)*.016+sin(oceanTime*4.1+dot(eye.xz,vec2(8.3,12.1)))*.00069;
  vec2 stroke=vec2(0.,ripple);
  vec3 ref=texture2D(sceneMap,uv).rgb*.56+(texture2D(sceneMap,uv+stroke).rgb+texture2D(sceneMap,uv-stroke).rgb)*.22;
  return mix(color,color*.21+ref,weight*(1.-smoothstep(44.,80.,depth)));
}
float falling(vec2 uv, float scale, float seed){
  float t=oceanTime*(1.21+seed*.51);
  vec2 coord=vec2(uv.x+uv.y*(.135+.035*sin(oceanTime*.67))+seed,uv.y+t)*vec2(89.,10.)*scale;
  vec2 cell=floor(coord);
  vec2 point=fract(coord)-.5;
  float h=noise(cell+seed);
  point.x-=(h-.5)*.61;
  float fall=smoothstep(.71,.98,h)*(1.-smoothstep(.0,.089*scale,abs(point.x)));
  return fall*(1.-smoothstep(.031,.46,abs(point.y)));
}
float swept(vec2 p,float pivot){
  vec2 d=p-vec2(pivot,.011);
  float r=length(d),angle=atan(d.y,d.x);
  if(r>.57||r<.025||angle<.022||angle>1.449)return 1.;
  float phase=acos(clamp(1.-(angle-.024)/.71,-1.,1.));
  float period=6.2831853;
  float delta=min(mod(oceanTime*4.89-phase,period),mod(oceanTime*4.89+phase,period));
  return .016+.98*smoothstep(.035,5.52,delta);
}
vec3 droplets(vec2 glass,float pressure,float scale,float seed,vec3 color){
  vec2 coord=glass*vec2(1.,.72)*scale+vec2(12.46,seed);
  vec2 id=floor(coord);
  float h=noise(id+seed);
  vec2 p=fract(coord)-.5;
  p-=(vec2(h,noise(id+vec2(seed,49.23)))-.5)*.49;
  float life=fract(oceanTime*(.064+.61*h)+h*4.13);
  p.y+=pow(life,8.)*.33;
  float size=pressure*(.037+.13*noise(id+33.12))*smoothstep(.0,.11,life)*(1.-smoothstep(.82,1.,life));
  float radius=length(p);
  if(radius>size||size<.017||h>.84)return color;
  vec2 bend=p/size;
  vec3 refracted=texture2D(sceneMap,at+bend*.019).rgb;
  float rim=smoothstep(.6,1.,radius/size);
  vec3 bead=mix(refracted,color,.36)-rim*.025;
  float catchlight=1.-smoothstep(.06,.4,distance(bend,vec2(-.31,.48)));
  return max(bead+vec3(.81,.91,1.)*(catchlight*.28+rim*.071*max(.0,-bend.y)),vec3(0.));
}
vec3 fallingRain(vec3 eye,vec3 color){
  vec2 plane=(at-.5)*vec2(resolution.x/resolution.y,1.);
  plane.x+=.008*sin(plane.y*3.+oceanTime*1.42);
  float streak=falling(plane,1.,.1)+.79*falling(plane,.57,.73)+.67*falling(plane,1.85,1.51);
  color+=vec3(.66,.75,.88)*streak*.176*(1.-darkness*.36)*smoothstep(1.,6.,-eye.z);
  if(inside>.5){
    // Intersect this eye ray with the actual wiper plane in car space.
    vec3 d=toCab*eye;
    vec3 seat=vec3(.379,1.23,-.246);
    float den=d.z+d.y*1.448;
    float hit=(1.137-seat.z-1.448*(seat.y-.94))/max(.001,den);
    vec3 q=seat+hit*d;
    vec2 screen=vec2(q.x,(q.y-.94)*1.76);
    if(hit>0.&&hit<1.&&screen.y>0.&&screen.y<.99&&abs(screen.x)<.827-.143*screen.y){
      float mask=min(swept(screen,.057),swept(screen,-.585));
      color=droplets(screen,mask,24.,1.89,color);
      color=droplets(screen,mask,57.,12.97,color);
      color+=(.005+mask*.009)*vec3(.67,.75,1.);
    }
  }
  return color;
}`
