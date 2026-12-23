import * as T from 'three'
import {Masonry,Wall,gilt,bronze,granite,iron,tau} from './masonry'
import {mineral} from './light'
import type {Outdoors} from './outdoors'
import {standards} from './civic'
import {cityCenter} from './zebra'
import {ground} from './terrain'
import type {V} from './geometry'

const graniteGray=0xb0aca5,bright=0xdedbd1,dark=0x716e66,cap=0xcfcbbf
const slate=0x505663,lead=0x676b72,shadow=0x726e6b,lightGold=0xffce65
const ends=[-1,1]

// Uplights around the drum and the porticoes only wash the faces aimed
// toward them. The seams of the metal shell catch a much sharper sun.
function floodlight(air:Outdoors){
  const mat=mineral(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),air)
  const previous=mat.onBeforeCompile
  mat.onBeforeCompile=function(s,r){
    previous.call(mat,s,r)
    s.vertexShader='varying vec3 stone;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nstone=position;')
    s.fragmentShader='varying vec3 stone;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float h=stone.y;
      float tip=atan(stone.z,stone.x);
      float dome=smoothstep(32.,38.,h);
      vec3 worldN=normalize(inverseTransformDirection(normal,viewMatrix));
      vec3 eye=normalize(cameraPosition-districtPosition);
      float metal=max(smoothstep(.12,.34,diffuseColor.r-diffuseColor.b),step(54.,h)*smoothstep(.012,.038,diffuseColor.b-diffuseColor.r));
      vec3 reflected=reflect(-eye,worldN);
      float solar=pow(max(.0,dot(reflected,sunVector)),27.)*.28+pow(max(.0,dot(reflected,sunVector)),140.)*2.45;
      outgoingLight*=mix(.874,.769,dome);
      outgoingLight+=metal*mix(vec3(1.),vec3(1.92,1.18,.39),step(.19,diffuseColor.r-diffuseColor.b))*
       (cityReflection(reflected,2.5)*.18+sunWarmth*solar*(1.-raining)*(1.-darkness));
      float slit=mix(.22+.4*pow(abs(cos(stone.x*.697)),4.),.28+.43*pow(abs(cos(tip*8.)),6.),dome);
      float up=mix(.44+.69*smoothstep(0.,8.,h),.9+.53*sin(h*.4),dome);
      float shading=.39+.61*max(0.,dot(worldN,normalize(vec3(1.,-.64,-.2))));
      outgoingLight+=vec3(1.32,.868,.538)*diffuseColor.rgb*slit*up*shading*darkness;
      #include <opaque_fragment>`)
  }
  return mat
}

function shaft(w:Wall,u:number,h:number,d:number,H:number,r:number,flutes=false){
  const p=(y:number)=>w.p(u,h+y,d)
  const post=(y:number,t:number,b:number,a:number,c:number,n=12)=>w.m.ashlar.rod(p(y),p(t),b*r,c,n,a*r)
  w.box(u,h,d,2.83*r,r*.59,2.83*r,graniteGray)
  post(.56*r,.79*r,1.42,1.34,bright)
  post(.79*r,1.12*r,1.26,1.08,cap)
  post(1.1*r,1.27*r,1.16,1.14,bright)
  post(1.27*r,H-1.97*r,1,.84,cap,flutes?24:12)
  if(flutes)for(let j=-5;j<=5;j++){
    const a=j*Math.PI/11,x=Math.sin(a)*r,z=Math.cos(a)*r
    w.line([u+x,h+1.38*r,d+z],[u+.843*x,h+H-1.99*r,d+.843*z],.042,graniteGray,4)
  }
  post(H-1.99*r,H-1.76*r,.942,.968,bright)
  post(H-1.76*r,H-.61*r,.871,1.24,graniteGray)
  for(let j=-3;j<=3;j++){
    const a=j*.51,x=Math.sin(a)*r,z=Math.cos(a)*r
    w.line([u+x*.87,h+H-1.642*r,d+z*.87],[u+x*1.28,h+H-.62*r,d+z*1.28],r*.294,cap,5,r*.118)
  }
  for(const s of ends)
    w.line([u+s*1.14*r,h+H-.799*r,d+r*.627],[u+s*1.14*r,h+H-.799*r,d+1.24*r],r*.305,bright,8,r*.371)
  w.box(u,h+H-.54*r,d,2.64*r,r*.34,2.64*r,cap)
  w.box(u,h+H-.25*r,d,2.93*r,r*.27,2.93*r,bright)
}

function frieze(w:Wall,u:number,y:number,d:number,l:number,scale=1){
  for(const [h,t,b,col]of [[0,.26,.76,bright],[.24,.33,.46,graniteGray],[.57,.086,.61,cap],[.65,1.34,.49,graniteGray],[1.99,.31,.85,cap],[2.32,.51,.65,shadow],[2.83,.39,1.21,bright],[3.21,.337,1.37,cap],[3.54,.12,1.38,dark]]){
    w.box(u,y+h*scale,d,l+b*scale,t*scale,b*2*scale,col)
  }
  const n=Math.ceil(l/(.86*scale))
  for(let i=0;i<n;i++){
    const a=u+(i+.5-n*.5)*l/n
    w.box(a,y+2.31*scale,d+.95*scale,.346*scale,.57*scale,.6*scale,w.m.stone())
    if(i%2===0)w.box(a,y+.74*scale,d+.53*scale,.793*scale,1.23*scale,.29*scale,cap)
  }
}

function bay(w:Wall,u:number,d:number,pediment=false){
  w.panel(u,2,d,4.16,23.52,0x87837c)
  if(pediment)w.arch(u,2.77,d+.058,3.34,4.71,.377,4,bronze)
  else w.panes(u,3.549,d+.056,2.68,2.343,3,2)
  const tint=0x504640
  for(const y of [8.37,15.05,20.1]){
    const h=y<10?4.524:3.126
    w.box(u,y-.34,d+.152,3.56,h+.732,.228,0xa5a399)
    w.panes(u,y,d+.336,2.722,h,3,3,tint)
    for(const sign of ends)
      w.box(u+1.477*sign,y,d+.32,.2,h,.292,cap)
    w.box(u,y-.213,d+.349,3.418,.21,.644,bright)
    w.box(u,y+h,d+.349,3.216,.212,.526,cap)
    for(let j=0;j<2;j++)w.box(u,y+h+.14+j*.19,d+.426,3.361+j*.249,.167,.59,graniteGray)
    if(y<10){
      for(let k=-5;k<=5;k++)w.bar(u+k*.287,y,d+.859,.051,1.237)
      w.bar(u,y+1.201,d+.887,3.068,.071,gilt)
    }
  }
}

function portico(w:Wall,front:boolean){
  const M=w.m
  w.box(0,-2,38.7,29,31.1,1.27,graniteGray)
  w.box(0,-3,40.28,31.259,10.699,4.347,graniteGray)
  for(const sign of ends){
    const u=sign*13.234
    w.box(u,1,40.24,2.92,28.03,5.331,cap)
    for(let i=0;i<9;i++)
      w.box(u,1.4+i*.7,42.908,3.16,.642,.412,M.stone(granite))
    for(const j of [7.36,25.26,29.01])w.box(u,j,40.499,3.49,.328,5.758,bright)
    if(front){
      w.line([u,28.88,41.8],[u,41.41,41.8],.094,bright,7,.05)
      M.ashlar.bush(...w.p(u,41.44,41.8),.135,.17,.135,gilt)
      M.flag(u,40.61,41.8,4.43,2.57,sign===1?'#ad3331':'#315252',sign===1,true)
    }
  }
  for(const h of [1.76,2.43,3.11,3.82,4.53,5.24,5.95,6.66,7.34])
    w.bar(0,h,42.495,24.64,.045,0x7b766d)
  for(let k=-1;k<=1;k++) {
    const a=k*6.226
    w.arch(a,2.614,42.57,3.557,4.47,.581,4,0x282825)
    for(const sign of ends){
      const x=a+sign*.127
      w.line([x,3.54,42.861],[x,4.16,42.861],.037,gilt,6)
      w.box(a+sign*1.986,2.36,42.89,.57,.691,.62,cap)
    }
    bay(w,a,39.512,true)
    w.panel(a,19.381,40.282,4.76,5.24,shadow)
    const crest=(a0:number,r:number,z:number)=>w.p(a+Math.cos(a0)*r*.78,22.04+Math.sin(a0)*r,z)
    w.band(crest,0,1.676,40.364,graniteGray,tau,21)
    w.band(crest,1.639,1.948,40.439,bright,tau,24)
    for(let j=0;j<=15;j++){
      const p=crest(j*tau/16,2.07,40.48)
      M.ashlar.bush(...p,.24,.21,.27,cap)
    }
  }
  for(const x of [-10.59,-9.071,-3.113,3.113,9.071,10.59])
    shaft(w,x,7.696,41.7,17.559,.765,true)
  for(let k=0;k<4;k++)
    w.box(0,1.017+k*.408,42.694-k*.072,21.921-1.053*k,.416,.5,M.stone())
  w.box(0,6.879,42.879,22.757,.664,.52,iron)
  w.box(0,6.749,42.879,23.312,.158,.73,bright)
  w.box(0,7.53,42.879,23.733,.167,.72,gilt)
  for(let i=-20;i<=20;i++){
    const p=(y:number)=>w.p(i*.547,y,43.197)
    w.bar(i*.547,6.92,43.217,.04,.632,gilt)
    if(i%2===0)M.ironwork.bush(...p(7.26),.183,.205,.115,i%4?bronze:gilt)
  }
  if(front){
    w.panel(0,7.016,43.332,5.792,.468,0x453626)
    w.lettering('CITY HALL',0,7.25,43.406,5.178,.637,'#ffcf69')
  }
  frieze(w,0,25.231,42.034,30.971,1.02)
  const y=28.876
  M.ashlar.tri(w.p(-15.727,y,42.989),w.p(15.727,y,42.989),w.p(0,y+5.518,42.989),0x757066)
  for(const s of ends){
    M.ashlar.tri(w.p(s*15.727,y,42.989),w.p(0,y+5.518,42.989),w.p(0,y,36.11),graniteGray)
    for(const [a,b,l,c]of [[0,.34,43.117,cap],[.34,.149,43.211,bright],[.571,.224,43.131,graniteGray]])
      w.line([s*16.049,y+a,l],[0,y+5.617+a,l],b,c,6)
    for(let j=0;j<22;j++)
      w.box((j+.47)*.672*s,y+4.92-j*.235,43.203,.299,.386,.408,M.stone())
    // Paired figures in shallow relief, running into the bottom corners.
    for(let i=0;i<4;i++){
      const u=s*(2.733+2.438*i),r=1-.184*i
      const q=(x:number,h:number):V=>w.p(u+x*r*s,y+h*r,43.131)
      M.ashlar.bush(...q(0,3.151),.437*r,.59*r,.37*r,bright)
      M.ashlar.rod(q(.179,.638),q(-.023,2.558),.88*r,graniteGray,7,.774*r)
      M.ashlar.rod(q(.19,2.334),q(1.53,1.364),.289*r,cap,6,.161*r)
      M.ashlar.rod(q(.442,.97),q(1.986,.277),.68*r,cap,6,.29*r)
      M.ashlar.rod(q(-.084,2.383),q(-1.112,1.261),.21*r,bright,6,.153*r)
      M.ashlar.bush(...q(-.579,.367),1.072*r,.418*r,.346*r,cap)
    }
  }
  const oval=(a:number,r:number,d:number)=>w.p(r*Math.cos(a)*.792,y+2.381+r*Math.sin(a),d)
  w.band(oval,0,1.642,43.257,graniteGray,tau,16)
  w.band(oval,1.348,1.604,43.289,bright,tau,16)
  M.ashlar.bush(...w.p(0,y+4.249,43.291),.63,.367,.32,cap)
}

function wings(w:Wall){
  w.box(0,-2,-.37,125.661,28.79,.674,graniteGray)
  for(const s of ends){
    const center=50.744*s
    w.box(center,1,.491,22.933,24.3,1.678,cap)
    for(let k=0;k<10;k++){
      const a=s*(17.422+k*4.625),d=k<5?.014:1.381
      bay(w,a,d)
      if(k<5) {
        w.box(a-s*2.317,7.133,d+.377,.961,18.063,.757,w.m.stone())
        w.box(a-s*2.317,24.393,d+.498,1.226,.83,1.481,bright)
        w.box(a-s*2.317,7.553,d+.421,1.461,.725,1.232,bright)
      }else shaft(w,a-s*2.31,7.217,2.389,18.028,.632)
    }
    shaft(w,s*61.383,7.229,2.388,18.016,.622)
    for(let k=0;k<6;k++)w.box(s*38.574,3.066+.636*k,1.79,47.631,.592,.421,w.m.stone(granite))
    for(const y of [2.89,6.994,7.234])w.box(s*38.58,y,1.697,47.839,.229,1.976,cap)
    for(let k=0;k<5;k++)
      w.arch((17.422+k*4.625)*s,3.568,2.098,2.715,2.921,.284,3)
    for(let k=-2;k<=2;k++)
      w.arch(center+k*4.393,3.568,2.098,2.715,2.921,.284,3)
    frieze(w,27.024*s,25.13,.58,25.032,.75)
    frieze(w,center,25.13,2.052,24.995,.874)
    w.panel(38.3*s,27.108,.124,47.288,1.468,0x726f67)
    for(let j=0;j<34;j++){
      const u=s*(15.491+j*1.381)
      w.panel(u,27.374,.17,1.137,1.13,w.m.stone())
      w.panel(u,27.687,.189,.589,.57,shadow)
    }
    w.box(38.726*s,28.53,0,48.823,.36,1.56,bright)
    w.box(38.726*s,28.9,0,48.471,.14,1.45,slate)
    w.line([center,28.3,.78],[center,30.37,-4.55],.11,cap)
  }
}

const ring=(r:number,y:number,a:number):V=>[Math.sin(a)*r,y,Math.cos(a)*r]
function cupola(m:Masonry){
  for(const [y,t,r,b,c] of [
    [27.2,33.17,21.7,21.7,graniteGray],[29.71,30.063,22.2,22.2,cap],
    [32.5,33.57,22.873,22.941,cap],[33.57,34.322,22.692,22.186,bright],
    [34.32,35.641,21.489,21.414,graniteGray],[35.61,35.892,21.944,21.944,cap],
    [35.889,48.669,18.937,18.98,dark],[48.63,49.75,21.612,21.688,cap],
    [49.65,50.531,21.31,20.68,graniteGray],[50.49,50.848,21.69,21.71,bright],
    [50.845,56.968,19.754,19.751,graniteGray],[56.8,57.37,20.107,20.121,cap],
    [57.37,57.592,20.47,20.47,bronze],[57.59,57.788,20.51,20.51,gilt]
  ])m.drum(y,t,r,b,c,64)
  for(let j=0;j<16;j++){
    const a=tau*j/16,b=a+tau/32
    const w=m.wall(0,0,-a)
    w.box(0,35.819,19.19,7.81,12.978,1.074,w.m.stone())
    w.panes(0,37.437,19.839,3.687,7.657,4,6,0x332e2b)
    for(const s of ends){
      w.box(s*2.291,37.081,19.97,.662,8.344,1.169,cap)
      w.box(s*2.136,45.255,20.329,1.03,.817,1.272,bright)
      w.line([3.056*s,46.039,20.667],[0,47.757,20.667],.307,cap)
      w.line([3.097*s,46.357,20.726],[0,48.162,20.726],.17,bright)
    }
    w.box(0,36.706,20.268,5.75,.781,1.624,cap)
    w.box(0,45.808,20.183,5.98,.326,1.641,cap)
    w.box(0,51.88,19.576,5.816,3.982,.721,shadow)
    w.box(0,52.051,19.686,5.47,3.63,.72,graniteGray)
    const plaque=(t:number,r:number,z:number)=>w.p(r*Math.sin(t)*1.67,53.748+r*Math.cos(t),z)
    w.band(plaque,1.131,1.423,20.098,cap,tau,14)
    for(const s of ends)for(let k=0;k<4;k++)
      m.ashlar.bush(...w.p(s*(.67+k*.578),53.815+Math.cos(k*1.97)*.668,20.17),.382,.457,.436,w.m.stone())
    const rib=m.wall(0,0,-b)
    shaft(rib,0,35.872,20.971,12.854,.937)
    rib.box(0,48.91,20.596,2.655,1.904,2.664,cap)
    rib.box(0,50.773,19.669,1.19,6.084,1.283,bright)
    rib.box(0,51.03,21.134,1.761,.775,1.729,cap)
    if(j%2===0){
      const foot=(h:number)=>rib.p(0,h,21.169)
      m.ashlar.rod(foot(51.78),foot(54.657),.75,graniteGray,7,.368)
      m.ashlar.bush(...foot(55.082),.336,.514,.312,cap)
      rib.line([-.22,54.096,21.17],[-.628,53.05,21.4],.204,cap)
    }
  }
  // Ellipsoidal metal roof panels and gold bosses, spaced halfway between ribs.
  const r=(n:number)=>20.017*Math.cos(n*Math.PI*.5)
  const h=(n:number)=>57.645+19.993*Math.sin(n*Math.PI*.5)
  const P=(n:number,a:number,lift=0)=>ring(r(n)+lift,h(n)+lift,a)
  for(let i=0;i<16;i++){
    const az=i*tau/16
    for(let j=0;j<12;j++){
      const n=j*.0682,nn=(j+1)*.0682
      for(let k=-4;k<4;k++){
        const a=az+k*tau/128,b=az+(k+1)*tau/128
        m.ashlar.quad(P(n,a),P(n,b),P(nn,b),P(nn,a),k%2?slate:0x555b68)
        m.ironwork.rod(P(n,a,.014),P(nn,a,.014),.029,lead,4)
      }
      const a=az-tau/32
      m.ashlar.rod(P(n,a,.023),P(nn,a,.023),.219,dark,6)
      m.ironwork.rod(P(n,a,.19),P(nn,a,.19),.106,lightGold,6)
    }
    const rosette=(a:number,l:number,k:number)=>P(.343+l*.0355*Math.sin(a),az+l*.057*Math.cos(a),k)
    const w=m.wall()
    w.band(rosette,0,.69,.154,gilt,tau,14,m.ironwork)
    w.band(rosette,.743,.881,.14,lightGold,tau,14,m.ironwork)
    for(let j=0;j<8;j++)m.ironwork.rod(rosette(j*tau/8,.28,.23),rosette(j*tau/8,1.32,.26),.19,gilt,4,.053)
    m.ironwork.bush(...rosette(0,0,.478),.411,.488,.413,lightGold)
  }
  for(const [y,t,r,b,c] of [
    [76.683,77.461,6.2,5.831,slate],[77.43,77.817,6.215,6.19,gilt],
    [77.786,79.919,5.62,4.53,slate],[79.883,80.236,4.978,4.979,lead],
    [80.201,85.312,3.461,3.51,iron],[85.267,85.918,4.438,4.404,lead],
    [85.828,86.242,4.493,4.461,gilt],[86.187,88,3.879,2.064,slate],
    [87.949,88.639,2.417,2.128,bronze],[88.619,92.163,1.733,.623,slate],
    [92.14,93.338,.913,.246,gilt],[93.26,94.99,.142,.111,lightGold]
  ])m.drum(y,t,r,b,c,24)
  for(let j=0;j<8;j++){
    const w=m.wall(0,0,-tau*j/8)
    shaft(w,0,80.08,3.733,5.549,.321)
    w.line([0,77.6,5.764],[0,79.849,5.764],.323,bronze,7,.074)
    w.line([0,86.113,4.04],[0,88.717,4.04],.212,gilt,7,.037)
    w.line([0,88.167,2.115],[0,92.167,.726],.102,lightGold)
  }
  m.ironwork.bush(0,94.725,0,.312,.383,.312,gilt)
}

export function cityHall(m:Masonry){
  const wall=m.wall()
  wall.box(0,-4,0,125.923,32.134,76.32,graniteGray)
  wall.box(0,-3,0,126.815,5.911,77.66,graniteGray)
  wall.box(0,27.075,0,126.02,1.887,76.422,dark)
  wall.box(0,28.888,0,119.777,2.598,68.323,lead)
  for(let j=0;j<4;j++){
    const short=j%2===1
    const w=m.wall(0,0,j*Math.PI/2)
    if(short){
      for(let k=-7;k<=7;k++)bay(w,k*4.714,63.089)
      for(let k=-8;k<=7;k++)w.box((k+.5)*4.696,7.524,63.529,1.177,17.678,.979,cap)
      frieze(w,0,25.324,63.414,76.43,.924)
    }else{
      wings(m.wall(0,j? -38.213:38.213,j*Math.PI/2))
      portico(w,j===0)
    }
    const l=short?38.115:62.923,d=short?63:38.093
    m.ashlar.quad(w.p(-l,28.802,d),w.p(l,28.802,d),w.p(l-4,31.603,d-4),w.p(-l+4,31.603,d-4),lead)
    for(let i=-l;i<l;i+=1.488)
      w.line([i,28.992,d],[i*(1-4/l),31.664,d-4],.043,bright,4)
  }
  cupola(m)
  for(const [u,v] of standards){
    const y=ground(...cityCenter.at(u,v))-ground(cityCenter.cx,cityCenter.cz)
    m.flag(u,y+15.968,v,3.621,2.073,u>0?'#b13331':'#2a565b',u>0,true)
  }
  return {root:m.finish()}
}

export function cityHallMaterial(air:Outdoors){return floodlight(air)}
