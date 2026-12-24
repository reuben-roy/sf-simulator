import {shopStride} from './shop-panes'

// The ray through each pane intersects a shallow room. Project the hit
// into its own view of the model, so the side walls, floor and ceiling
// emerge as the player walks by. The joinery in front is real geometry.
export const retailShader=`
uniform sampler2D insideShops,paintedSigns;
uniform float readyShop;
vec3 windowDisplay(vec2 uv,vec3 info,vec2 aa,vec3 incoming,vec3 n,float distanceToWindow,float night,vec3 street) {
  vec2 loc=clamp((fract(uv)-.008)/.984,0.,1.);
  float tile=floor(info.b*48.);
  vec2 pane=floor(uv)+vec2(tile*${shopStride}.,0.);
  vec2 q=clamp(info.rg,0.,1.);
  float facing=max(.001,abs(dot(incoming,n)));
  vec3 across=vec3(n.z,0.,-n.x);
  vec3 line=vec3(dot(incoming,across)/4.72,incoming.y/2.95,facing/2.24);
  vec2 toSide=abs(step(vec2(0.),line.xy)-loc)/max(abs(line.xy),vec2(.0001));
  float t=min(min(toSide.x,toSide.y),1./line.z);
  vec2 hit=loc+t*line.xy;
  vec2 project=(hit-.5)/(1.+2.24*line.z*t/1.891)+.5;
  vec2 cell=vec2(mod(tile,3.),floor(mod(tile,12.)/3.));
  vec2 coord=(cell+clamp(vec2(project.x,1.-project.y),vec2(.007),vec2(.993)))/vec2(3.,4.);
  vec3 shop=texture2D(insideShops,coord).rgb;
  float edge=pow(1.-facing,2.);
  float open=step(.237,fract(tile*.738));
  float glassLevel=.201+.43*edge+.182*smoothstep(-.03,.42,incoming.y);
  float blendIn=readyShop*(1.-smoothstep(69.,122.,distanceToWindow));
  float shade=mix(.445,.957,smoothstep(.0,.296,toSide.x));
  float awning=1.-.43*smoothstep(.74,1.,loc.y);
  float exposure=mix(.566,mix(.132,.831,open),night);
  vec3 warm=mix(vec3(.964,.918,.855),vec3(1.19,.819,.604),night);
  vec3 glow=mix(vec3(.034,.048,.047),shop*warm*exposure*shade*awning,blendIn);
  // Keep one continuous room behind slightly different sheets of glass.
  vec2 rim=min(q,1.-q);
  float reveal=smoothstep(0.,.073,min(rim.x,rim.y));
  vec3 glass=mix(glow,street*vec3(.785,.917,.975),glassLevel)+vec3(.0065,.006,.004);
  glass*=.66+.34*reveal;
  if(distanceToWindow<122.)glass=paneImpact(glass,glow,pane,q,rim,aa);
  return glass;
}
vec3 shopSign(vec2 uv,float row,float tile) {
  vec2 cell=vec2(mod(tile,6.),floor(tile/6.));
  vec2 word=vec2(.004+.992*uv.x,1.-uv.y);
  if(row<3.5)word.y=(2.+99.*word.y)/218.;
  else if(row<4.5)word.y=(106.+72.*word.y)/218.;
  else word=vec2((row-5.+.238+.524*uv.x)/4.,(184.+33.*word.y)/218.);
  return texture2D(paintedSigns,(cell+word)/vec2(6.,8.)).rgb;
}
`
