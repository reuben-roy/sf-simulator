import {impactShader} from './glazing-damage'
import {streetShader} from './street-reflections'
import {curtainBase,curtainStride} from './curtain-wall'

// All lighting calculations here use linear colour, before tone mapping.
// Grid dimensions are in window bays horizontally and storeys vertically.
export const officeGlass=`
uniform sampler2D skyImage,hazeImage;
uniform float cloudCover;

float bayHash(vec2 p) {
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
${streetShader}
float lineAA(float p,float halfSize,float blur){
  return 1.-smoothstep(halfSize-blur,halfSize+blur,abs(p));
}
${impactShader}
float bevelBox(vec2 p,vec2 halfSize,vec2 aa){
  return lineAA(p.x,halfSize.x,aa.x)*lineAA(p.y,halfSize.y,aa.y);
}

vec3 skylineLight(vec3 r,float lod) {
  float y=clamp(r.y,0.,.9999);
  float u=(atan(r.z,r.x)-atan(sunVector.z,sunVector.x))*.159154943+.599;
  vec2 p=vec2(u+oceanTime*.000055,.5-asin(y)*.318309886);
  vec3 col=textureLod(skyImage,p,lod).rgb;
  if(cloudCover>.001)col=mix(col,textureLod(hazeImage,p,lod).rgb*.58,cloudCover);
  col*=mix(vec3(1.),vec3(.021,.048,.112),darkness);
  float spot=clamp(dot(r,sunVector),0.,1.);
  col+=sunWarmth*(.26*pow(spot,19.)+.54*pow(spot,166.)+7.*pow(spot,4100.))*(1.-.94*cloudCover);
  if(r.y<.21)col=mix(cityReflection(r,lod+1.),col,smoothstep(-.065,.21,r.y));
  return mix(col,vec3(.096,.105,.104)*(1.-darkness*.92),smoothstep(.18,.66,-r.y));
}

// Trace through the glass to the first interior plane. Rooms span several
// adjacent panes, with lights and blinds belonging to the room, not the eye.
vec3 officeRoom(vec3 ray,vec2 room,vec2 id,vec2 aa,float width,float pick,bool metal){
  vec3 v=ray/vec3(width,2.83,5.33);
  vec2 time=abs(step(vec2(0.),v.xy)-room)/max(abs(v.xy),vec2(.0001));
  float back=1./max(.001,v.z);
  float reach=min(min(time.x,time.y),back);
  vec3 hit=vec3(room,0.)+v*reach;
  float random=bayHash(id+10.3);
  float activeLight=step(mix(.85,.48,darkness),pick);
  vec3 light=mix(vec3(1.03,.66,.367),vec3(.78,.876,.993),smoothstep(.46,.62,random));
  vec3 inside=mix(vec3(.033,.038,.045),vec3(.124,.119,.106),random)*mix(1.,.144,darkness);
  inside+=light*activeLight*(.091+.114*darkness);
  inside*=.88-.59*hit.z;
  if(reach==time.y){
    if(ray.y>0.){
      vec2 grid=hit.xz*vec2(metal?4.:3.,6.);
      vec2 tile=fract(grid)-.5;
      inside*=.78+bevelBox(tile,vec2(.477),aa*4.)*.17;
      float fixture=bevelBox(tile,vec2(.412,.222),aa*3.);
      float on=step(.45,bayHash(floor(grid)+id));
      inside+=light*fixture*on*(.045+activeLight*(.84+darkness*.48));
    }else inside*=.354;
  }else{
    vec2 wall=vec2(reach==back?hit.x:hit.z,hit.y);
    inside*=.8+.2*lineAA(fract(wall.x*4.)-.5,.475,aa.x*3.);
    inside*=1.-.68*bevelBox(wall-vec2(random*.55+.21,.395),vec2(.088,.394),aa);
    inside+=light*activeLight*.17*lineAA(wall.y-.94,.041,aa.y);
  }
  // Desks, monitor silhouettes and window shades inhabit separate planes.
  vec2 desk=room+v.xy*min(reach,.29*back);
  if(reach>.29*back){
    float monitor=bevelBox(desk-vec2(.26+.39*random,.371),vec2(.078,.062),aa);
    float worktop=bevelBox(desk-vec2(.47,.278),vec2(.333,.019),aa);
    inside=mix(inside,vec3(.012,.015,.018),max(monitor,worktop));
  }
  float shadeSeed=bayHash(id+vec2(22.,9.));
  float drop=shadeSeed>.58?(.13+.81*random*random):.036;
  vec2 blind=room+v.xy*.027*back;
  float lowered=smoothstep(1.-drop-aa.y,1.-drop+aa.y,blind.y);
  float slat=.94+.06*sin(blind.y*237.)*(1.-smoothstep(.004,.022,aa.y));
  vec3 screen=mix(vec3(.147,.134,.106),vec3(.107,.135,.135),shadeSeed)*mix(1.,.091,darkness);
  screen+=light*activeLight*(.053+.176*darkness);
  return mix(inside,screen*slat,lowered*step(.027*back,reach));
}

// One trace for both displays and upper floors. Inlining the street walk in
// both shading branches makes the combined material much slower on Metal.
vec3 reflectedBlock(vec3 incoming,vec3 n,vec2 cell,vec2 q,vec2 aa,float distanceToWall) {
  float fade=1.-smoothstep(.09,.49,max(aa.x,aa.y));
  vec3 across=normalize(vec3(n.z,.00001,-n.x));
  vec3 vertical=cross(n,across);
  float variation=bayHash(cell);
  vec2 wave=(q-.5)*(.0015+.006*variation)+vec2(variation-.5,bayHash(cell.yx)-.5)*.005;
  vec3 normalGlass=normalize(n+(wave.x*across+wave.y*vertical)*fade);
  vec3 r=reflect(incoming,normalGlass);
  float lod=clamp(.73+distanceToWall*.018,.9,4.8);
  return acrossStreet(skylineLight(r,lod),districtPosition,r,smoothstep(78.,152.,distanceToWall));
}

vec3 officeFinish(vec3 irradiated,vec3 incoming,vec3 n,vec2 uv,float distWall,vec2 aa,float wear,vec3 brick,vec3 sky) {
  float design=floor(mod(uv.y-(${curtainBase.toFixed(1)}),1024.)/${curtainStride.toFixed(1)});
  bool metal=design<2.5;
  bool loft=design==4.||design==5.;
  vec2 cell=floor(uv);
  vec2 q=fract(uv);
  vec2 halfWindow=metal?vec2(.481,design==1.?.355:.411):
                     loft?vec2(.419,.383):vec2(.359,.37);
  vec2 c=q-vec2(.5,metal?.536:.52);
  float panel=bevelBox(c,halfWindow,aa);
  vec2 opening=.5+.5*c/halfWindow;
  float span=metal?3.:1.;
  vec2 id=floor(vec2(uv.x/span,uv.y));
  float pick=bayHash(id);
  float variation=bayHash(cell);
  float face=abs(dot(incoming,n));
  vec3 across=normalize(vec3(n.z,.00001,-n.x));
  vec3 vertical=cross(n,across);
  vec3 ray=vec3(dot(incoming,across),dot(incoming,vertical),max(face,.012));
  vec2 room=vec2((mod(cell.x,span)+opening.x)/span,opening.y);
  // Once a room is only a few pixels across, carry its average light
  // and blind colour. Fade out interior ray tests before the distant mesh.
  float farWall=smoothstep(105.,184.,distWall);
  vec3 interior=vec3(0.);
  if(farWall<1.)interior=officeRoom(ray,room,id,aa,metal?4.64:loft?3.4:2.54,pick,metal);
  if(farWall>0.){
    float light=step(mix(.85,.48,darkness),pick);
    float roomTone=bayHash(id+10.3);
    vec3 lamp=mix(vec3(1.03,.66,.367),vec3(.78,.876,.993),smoothstep(.46,.62,roomTone));
    vec3 ambient=mix(vec3(.026,.033,.042),vec3(.096,.09,.079),roomTone)*(1.-.93*darkness);
    interior=mix(interior,ambient+lamp*light*(.065+darkness*.277),farWall);
  }
  float fade=1.-smoothstep(.09,.49,max(aa.x,aa.y));
  float fresnel=pow(clamp(1.-face,0.,1.),3.7);
  float reflectivity=mix(metal?.56:.25,.99,fresnel);
  vec3 coating=design==2.?vec3(.91,.789,.697):design==0.?vec3(.665,.872,.98):vec3(.804,.931,.94);
  float variationScale=.91+variation*.127;
  vec3 glass=sky*coating*reflectivity*variationScale+interior*(1.-reflectivity*.87);
  glass*=.967+.158*wear;
  float reveal=smoothstep(0.,metal?.044:.108,min(min(opening.x,1.-opening.x),1.-opening.y));
  glass*=.47+.53*reveal;
  if(farWall<1.&&panel>.01)glass=paneImpact(glass,interior,cell,q,halfWindow-abs(c),aa);
  // Fine subdivisions are coverage-filtered. Larger profiles project forward
  // in real geometry and cast shadows across this plane.
  vec3 trim=irradiated;
  if(design==5.)trim*=brick*vec3(4.8,6.2,8.2);
  if(metal){
    if(design!=1.)trim=sky*coating*.283+irradiated*.115;
    float cap=lineAA(c.y+.397,.012,aa.y);
    trim=mix(trim,irradiated*.48,cap);
  }else{
    float revealEdge=bevelBox(c,halfWindow+vec2(.024,.028),aa);
    float moulding=bevelBox(c,halfWindow+vec2(.045,.053),aa);
    trim*=1.-.33*moulding-.43*revealEdge;
    float sill=lineAA(c.y+.414,.014,aa.y)*lineAA(c.x,halfWindow.x+.048,aa.x);
    trim+=irradiated*sill*.82;
    float bars=loft?3.:2.;
    float sash=lineAA(abs(fract(opening.x*bars)-.5)-.5,.017,aa.x*bars);
    float transom=lineAA(opening.y-.745,.011,aa.y);
    if(loft)transom=max(transom,lineAA(opening.y-.285,.007,aa.y));
    float frame=max(sash,transom)*fade;
    glass=mix(glass,irradiated*(design==4.?.36:.169),frame);
  }
  float gasket=bevelBox(c,halfWindow+vec2(.009,.009),aa)-panel;
  trim*=1.-.76*gasket;
  vec3 facade=mix(trim,glass,panel);
  // A dark reveal below the slab and narrow vertical seams survive the
  // distance at which the physical fins drop out of the geometry batch.
  if(farWall>0.){
    float shadow=(1.-smoothstep(.0,.117,1.-q.y))*.42;
    float pier=lineAA(abs(c.x)-.5,metal?.031:.065,aa.x)*.48;
    facade*=1.-max(shadow,pier)*farWall*fade;
  }
  return facade;
}
`
