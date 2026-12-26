import {roomCount} from './home-panes'

// The furnishing mesh and its distant projection share the same sash, linen,
// and reflected sky. The curtain sits a little way behind the glass.
export const homeGlass = `
float blindDrop(float slot,float column){
  return fract(.14+slot*.618+column*.367);
}
vec3 homeGlass(vec3 inside,vec3 city,float grazing,float edge,vec2 pos,float seed,bool bay){
  inside*=mix(vec3(.33,.317,.303),vec3(.907,.625,.407),darkness);
  inside*=.67+.33*smoothstep(0.,9.,edge);
  vec3 linen=mix(vec3(.118,.132,.117),vec3(.238,.194,.146),seed);
  linen*=mix(vec3(1.),vec3(2.61,1.83,1.42),darkness);
  float shade=.043+.51*seed*seed*seed;
  if(pos.y<shade){
    float fold=fract((shade-pos.y)*36.);
    float shadow=.43+.61*smoothstep(0.,.57,fold)-.27*smoothstep(.9,1.,fold);
    inside=linen*shadow;
    if(shade-pos.y<.01)inside=linen*1.23;
  }else if(seed>.18 && !bay){
    float tuck=.047+.038*seed+.296*pow(abs(pos.y-.61),2.);
    float opening=min(pos.x,1.-pos.x);
    float wave=opening/(tuck+.02)*20.;
    float light=.686+.222*sin(wave)+.115*sin(wave*1.97+2.);
    float hem=tuck+.0031*sin(pos.y*9.);
    inside=mix(linen*light,inside,smoothstep(hem-.002,hem+.002,opening));
  }
  float f=.147+.61*pow(grazing,3.);
  return inside*(1.-f)+city*f+vec3(.003,.005,.007);
}`

export const homeShader = homeGlass + `
uniform sampler2D homeDepth;
uniform float homesReady;
vec3 residentialWindow(vec3 wall,vec3 ray,vec3 normal,vec3 city,vec2 uv,vec2 aa,float distanceToGlass){
  vec2 tile=uv*8.;
  float row=floor(tile.y),col=mod(floor(tile.x),8.);
  bool bay=row==7.;
  bool divided=mod(col,3.)==0.;
  bool twin=row==1. && !divided;
  vec2 dims=vec2(bay?208.:twin?195.:145.,bay?177.:157.);
  vec2 q=fract(tile);
  vec2 p=vec2((q.x-.5)*256.,(1.-q.y)*256.-(bay?23.:34.));
  vec2 border=vec2(dims.x*.5-abs(p.x),min(p.y,dims.y-p.y));
  if(min(border.x,border.y)<=0.)return wall;
  vec2 blur=clamp(aa*2048.,.46,4.);
  float bars=max(lineAA(p.y-38.,3.,blur.y),lineAA(p.y-98.5,2.5,blur.y));
  bars=max(bars,lineAA(p.x-(twin?2.5:0.),twin?4.5:2.,blur.x));
  if(twin)bars=max(bars,lineAA(abs(p.x)-dims.x*.25,2.,blur.x));
  if((bay || divided) && p.y<35. && abs(p.x)<dims.x*.47){
    bars=max(bars,lineAA(mod(p.x-1.5+dims.x/12.,dims.x/6.)-dims.x/12.,1.5,blur.x));
  }
  if(bars>=1.)return wall;

  // Decode the horizontal turns written by homeOffset. A paired opening
  // uses one box, including pairs that wrap around the texture atlas.
  float code=ceil(-uv.x*.5)-1.;
  float layoutID=floor(code/${roomCount}.);
  float slot=code>=0.?mod(code,${roomCount}.):floor(bayHash(floor(tile)+vColor.rg*22.)*${roomCount}.);
  vec3 across=vec3(normal.z,0.,-normal.x);
  float facing=clamp(abs(dot(ray,normal)),.001,1.);
  vec2 direction=vec2(dot(ray,across),ray.y);
  vec2 linen=vec2(p.x/dims.x+.5,p.y/dims.y)+direction*vec2(.06,-.05)/max(.21,facing);
  float x=q.x;
  float inward=facing;
  if(layoutID==1. || layoutID==2.){
    x=(mod(col+layoutID-1.,2.)+x)*.5;
  }else if(layoutID==3. || layoutID==4.){
    x=.24+.26*(mod(col+layoutID-3.,2.)+x);
  }else if(layoutID>=5.){
    float side=mod(layoutID-5.,2.);
    x=.24*x+.76*side;
    float slope=floor((layoutID-5.)*.5)*(1.-2.*side)/16.;
    vec2 aligned=vec2(direction.x+slope*facing,facing-slope*direction.x)*inversesqrt(1.+slope*slope);
    direction.x=aligned.x;
    inward=max(.001,aligned.y);
  }
  vec2 entry=vec2(x,q.y);
  vec3 line=vec3(direction/vec2(5.,3.12),inward);
  vec2 sides=abs(step(vec2(0.),line.xy)-entry)/max(abs(line.xy),vec2(.0001));
  float t=min(min(sides.x,sides.y),4.6/line.z);
  vec2 hit=entry+line.xy*t;
  // Reproject the wall hit through the same opening as tools/homes/depth.mjs.
  vec2 project=.5+(hit-.5)/(1.+line.z*t/3.25);
  vec2 cell=vec2(mod(slot,2.),floor(slot*.5));
  vec2 at=(cell+clamp(vec2(project.x,1.-project.y),.016,.984))/vec2(2.,${Math.ceil(roomCount/2)}.);
  float lod=clamp(log2(max(.5,blur.x*1.2)),0.,4.);
  vec3 inside=textureLod(homeDepth,at,lod).rgb;
  float seed=blindDrop(slot,col);
  vec3 glass=homeGlass(inside,city,1.-facing,min(border.x,border.y),linen,seed,bay);
  float fade=1.-smoothstep(65.,104.,distanceToGlass);
  return mix(wall,glass,fade*(1.-bars));
}`
