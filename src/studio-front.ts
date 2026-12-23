import * as T from 'three'
import {ground,seeded,type XY} from './terrain'
import {Form,tau,trim,steel,type Finish} from './workshop'
import {districtShader,type Outdoors} from './outdoors'
import {texture,type V} from './geometry'
import {studioPrint} from './studio-print'
import {practicePiece} from './studio-tools'
import {revolved} from './room-kit'
import {blossom} from './blooms'
import {patioXY,courtyardTrees,patioPots,stools,bigPiece,tables,trestle} from './kiln-court'
import type {Front} from './fronts'

const pine:Finish=[0x945631,-2],brass:Finish=[0x97743f,.771],iron:Finish=[0x202e30,.523]
const slip:Finish=[0xe5cb99,.317],kiln:Finish=[0xa8472c,-.197]
const glazes=[0xb86a3b,0x33605c,0xe1c391,0x204658,0x9eb989,0xb74a2c]
type Level=(x:number,z:number)=>number
function mosaic(root:T.Group,air:Outdoors,h:Level){
  const base=new T.MeshLambertMaterial({map:air.cement,side:T.DoubleSide})
  base.onBeforeCompile=s=>{
    districtShader(s,air)
    s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vMapUv;
      vec3 dust=texture2D(map,p*.231).rgb;
      vec3 variance=texture2D(map,p*.057).rgb;
      float salt=dot(dust,vec3(.45,1.17,.33));
      float speck=.91+.32*(fract(sin(dot(floor(p*335.),vec2(48.51,13.15)))*4179.)-.46);
      vec2 q=p-vec2(.05,5.41);
      float r=length(q);
      float a=atan(q.y,q.x);
      vec2 slab=vec2(p.x*.867+.177,p.y*.886);
      vec2 brick=vec2(p.x*3.861,p.y*7.722);
      brick.x+=floor(brick.y)*.5;
      float edge=min(1.19-abs(p.x)/7.918,1.196-abs(p.y-5.95)/5.715);
      float apron=smoothstep(.193,.207,edge);
      float artist=(1.-smoothstep(3.69,3.704,r))*smoothstep(2.37,2.38,r);
      vec2 cell=mix(brick,slab,apron);
      vec2 piece=mix(cell,vec2((a/6.283185+.5)*158.,(r-2.372)*8.32),artist);
      float k=fract(sin(dot(floor(piece),vec2(49.312,78.274)))*2311.);
      vec2 aa=fwidth(piece);
      vec2 m=mix(vec2(.023,.032),vec2(.0045),apron);
      m=mix(m,vec2(.049),artist);
      vec2 line=smoothstep(m-aa*.49,m+aa*.49+.0003,.5-abs(fract(piece)-.5));
      float joint=mix(.382,1.,line.x*line.y);
      vec3 brickRed=mix(vec3(.304,.122,.066),vec3(.449,.198,.106),k);
      vec3 buff=mix(vec3(.42,.376,.331),vec3(.539,.492,.443),k);
      float wave=sin(floor(piece.x)*.398-.1)*2.17;
      float band=abs(floor(piece.y)-5.-wave);
      vec3 glaze=mix(vec3(.069,.209,.206),vec3(.171,.334,.312),k);
      if(band<1.32||piece.y<1.||piece.y>10.)glaze=vec3(.809,.692,.437);
      if(band<.57)glaze=vec3(.672,.153,.066);
      vec3 stone=mix(mix(brickRed,buff,apron),glaze,artist);
      float dim=smoothstep(.04,1.42,p.y)*.49+.51;
      dim*=.7+.3*smoothstep(.16,1.04,abs(p.y-1.529)+max(0.,abs(abs(p.x)-3.8)-1.39));
      dim*=.62+.38*smoothstep(.65,1.39,length(p-vec2(-5.786,3.775)));
      diffuseColor.rgb=stone*joint*dim*speck*(.438+salt*.916)*(.662+variance*.842)*(1.-.332*dampness);
    `).replace('#include <opaque_fragment>',`
      vec3 v=normalize(districtPosition-cameraPosition);
      vec3 bounced=reflect(v,vec3(0.,1.,0.));
      outgoingLight+=cityReflection(bounced,1.92+3.*(1.-dampness))*(.017+dampness*.28)*(.29+pow(1.-abs(v.y),4.));
      outgoingLight+=sunWarmth*pow(max(0.,dot(bounced,sunVector)),142.)*(.071+.321*dampness);
      #include <opaque_fragment>`)
  }
  const court=new Form()
  const at=(u:number,v:number):XY=>[-9.029+18.058*u,.097+12.782*v]
  court.grid(29,22,(u,v)=>{
    const [x,z]=at(u,v)
    return [x,h(x,z),z]
  },0xffffff,at)
  root.add(court.mesh(base,'Clay mosaic',false))
}

function green(f:Form,at:XY,h:Level,r:()=>number,shade:number){
  const [x,z]=at,y=h(x,z)
  const dark:Finish=[0x644438,-.121]
  revolved(f,x,y,z,[[.17,-.056],[.181,.01],[.22,.028],[.275,.419],[.327,.437],[.327,.521],[.286,.521],[.276,.466]],shade,24)
  revolved(f,x,y,z,[[.279,.41],[.288,.449],[.291,.464]],slip,24)
  revolved(f,x,y,z,[[.283,.471],[0,.478]],dark,24)
  for(let i=0;i<44;i++){
    const a=i*2.41,c=Math.cos(a),s=Math.sin(a)
    const t=i/44,b=.125+r()*.064+t*.254,reach=.189+r()*.413+(1-t)*.385,width=.043+r()*.082
    f.grid(4,7,(u,v)=>{
      const p=(u-.5)*width*Math.pow(Math.sin(Math.PI*v),.68)
      const d=.027+r0(a)*.109+b*v+.087*Math.sin(v*2.61)
      return [x+d*c-s*p,y+.462+v*(reach+Math.abs(u-.5)*.086)-v**3*.17,z+d*s+c*p]
    },[0x50654e,0x404d32,0x70864e,0x525736,0x8d934c][i%5])
  }
  for(let i=0;i<5;i++){
    const a=2.394*i+1,rd=.187+r()*.092
    blossom(f,r,[x,y+.49,z],[x+rd*Math.cos(a),y+.976+r()*.273,z+rd*Math.sin(a)],.038,[0xffb32b,0xe67930,0xf5d785][i%3])
  }
}
const r0=(angle:number)=>.5+.5*Math.sin(angle*13.886)

function kilnLight(f:Form,p:V,q:V,count:number){
  const wire=(t:number):V=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-.402*Math.sin(t*Math.PI),p[2]+(q[2]-p[2])*t]
  f.line(27,wire,.0085,trim)
  for(let i=0;i<count;i++){
    const [x,y,z]=wire((i+.5)/count)
    f.rod([x,y,z],[x,y-.075,z],.017,trim)
    f.oval([x,y-.101,z],[.04,.057,.04],[0xffc86f,2.898],undefined,false)
  }
}

function wheelSpool(f:Form,at:XY,h:Level,r:number,index:number){
  const [x,z]=at,y=h(x,z)
  revolved(f,x,y,z,[[.446,-.044],[.467,.062],[.461,.078],[.264,.078],[.264,r-.062],[.454,r-.062],[.485,r-.031],[.476,r],[0,r]],pine,32)
  for(let i=0;i<14;i++){
    const angle=tau*i/14
    const dx=.294*Math.cos(angle),dz=.294*Math.sin(angle)
    f.rod([x+dx,y+.046,z+dz],[x+dx,y+r-.04,z+dz],.064,i%4?pine:0x774626,5)
    f.rod([x+dx,y+r,z+dz],[x+dx,y+r+.006,z+dz],.019,iron,8)
  }
  if(index===0){
    practicePiece({carpentry:f,porcelain:f},x-.113,y+r,z-.071,.115,2,0x9e3c23)
    f.box([x+.161,y+r+.024,z+.097],[.192,.039,.268],0xe3b879,[0,-.362,0])
    f.box([x+.161,y+r+.045,z+.097],[.193,.01,.272],0x43665c,[0,-.362,0])
  }
}
function hallOfFire(f:Form,h:Level){
  const [x,z]=bigPiece,y=h(x,z)
  revolved(f,x,y,z,[[.881,-.06],[.912,.087],[.828,.146],[.753,.153],[.743,.418],[.631,.476],[0,.476]],iron,48)
  const point=(a:number,w:number,v:number):V=>{
    const height=a/2.78,lean=.148*Math.sin(a*3.77)
    const edge=.455+.176*Math.cos(a*7.042)+.124*Math.sin(a*3.41+v)
    return [x+edge*Math.cos(v)+lean+w*Math.cos(v*2.541+a),y+.51+height+.073*Math.cos(v*2+a),z+edge*Math.sin(v)*.725+w*Math.sin(v*2.541+a)]
  }
  for(let i=0;i<36;i++){
    const band=i/36
    f.grid(63,4,(u,v)=>point((band+v/36)*tau,0,u*tau),i%9<2?slip:i<12?kiln:i<23?[0x278075,.529]:[0x903322,.484])
  }
  const ring=(u:number,r:number)=>{
    const [a,b,c]=point(tau,0,u*tau)
    return [x+(a-x)*r,b,z+(c-z)*r] as V
  }
  f.grid(64,1,(u,v)=>ring(u,1-.09*v),slip)
  f.grid(64,6,(u,v)=>{
    const [a,b,c]=ring(u,.91*(1-v))
    return [a,b-.417*v,c]
  },0x542b1a)
  f.box([x+.202,y+.268,z+.724],[.252,.117,.021],brass,[0,.247,0])
}
function display(f:Form,h:Level,at:XY,i:number){
  const [x,z]=at,y=h(x,z)+.856
  const r=seeded(148371+i)
  for(const side of [-1,1]){
    const u=x+side*1.269
    for(const end of [-1,1]){
      const v=z+end*.33,b=h(u,v)
      f.rod([u,b-.02,v],[u,y-.076,z-.287*end],.029,iron)
      f.box([u,b+.012,v],[.084,.053,.103],trim)
      f.rod([u,y-.542,v],[x+.553*side,y-.07,v],.014,steel)
    }
    f.box([x,y-.097,z+side*.335],[2.6,.083,.041],pine)
  }
  for(let col=0;col<7;col++)f.box([x,y-.035,z+(col-3)*.118],[2.926,.07,.115],pine)
  const pottery={porcelain:f,carpentry:f}
  const base=i===0?0xb54e2a:0x234b4e
  for(let j=0;j<9;j++){
    const xi=x+(j-4)*.317,s=j%5===3?.304:j%3===1?.172:0
    if(s)f.box([xi,y+s*.5,z-.148],[.301,s,.394],j%3===1?base:pine)
    practicePiece(pottery,xi,y+s,z-.189,.104+r()*.047,j+5*i)
    if(j%4===0)for(let a=0;a<3;a++)practicePiece(pottery,xi,y+.032*a,z+.21,.119,1,j%3?0x9c552f:0x2f5362)
    else practicePiece(pottery,xi,y,z+.235,.067+r()*.037,(j+2*i)%3,glazes[(i*2+j)%6])
  }
  for(let j=-2;j<=2;j++){
    f.box([x+j*.52,y+.046,z+.362],[.147,.092,.012],0xf7e6b5,[-.21,0,0])
    for(let l=-1;l<=1;l++)f.box([x+j*.52,y+.042+.015*l,z+.374-.003*l],[l?.062:.077,.004,.001],0x80563b)
  }
  f.box([x,y-.238,z+.348],[.83,.426,.054],base)
  for(const sign of [-1,1]){
    const u=x+sign*.357
    f.rod([u,y-.081,z+.381],[u,y-.397,z+.381],.006,slip)
    f.rod([x-.366,y-.243+.166*sign,z+.381],[x+.366,y-.243+.166*sign,z+.381],.006,slip)
  }
}
function prints(root:T.Group,timber:Form,h:Level){
  const colours=texture(g=>{
    for(let j=0;j<3;j++){
      g.save();g.translate(j*512,0);g.scale(512/810,696/1100);studioPrint(g,j);g.restore()
    }
    g.save();g.translate(1536,0)
    g.fillStyle='#efdeb3';g.fillRect(0,0,512,696)
    g.fillStyle='#183d3d';g.fillRect(16,16,480,664)
    g.strokeStyle='#eda246';g.lineWidth=8;g.strokeRect(32,32,448,632)
    g.fillStyle='#efe3c2';g.textAlign='center';g.font='bold 39px Arial'
    g.fillText('D O G P A T C H',256,102,382)
    g.font='bold 109px Georgia';g.fillText('Clay',238,223,406)
    g.font='italic bold 121px Georgia';g.fillText('yard',255,322,412)
    g.fillStyle='#df7541';g.beginPath();g.arc(253,379,152,0,Math.PI);g.fill()
    g.fillRect(162,506,183,28)
    g.fillStyle='#f7cb83'
    for(let j=0;j<3;j++)g.fillRect(123+j*7,414+j*17,259-14*j,8)
    g.font='bold 38px Arial';g.fillStyle='#fff0c3';g.fillText('T R Y   T H E   W H E E L',256,607,382)
    g.restore()
    for(let i=0;i<2;i++){
      const left=1024*i
      g.fillStyle=i?'#254744':'#b34b2c';g.fillRect(left,699,1024,325)
      g.font='italic bold 111px Georgia';g.textAlign='center'
      g.fillStyle='#f2daaf';g.fillText(i?'New work':'Student show',left+512,861,879)
      g.font='bold 52px Arial';g.fillText(i?'W E E K   1   /   G L A Z E S':'D O G P A T C H   /   C L A Y',left+512,942,822)
    }
  },2048,1024)
  const mat=new T.MeshLambertMaterial({map:colours,side:T.DoubleSide,emissive:0xffffff,emissiveMap:colours,emissiveIntensity:.118})
  const print=new Form()
  const poster=(x:number,y:number,z:number,size:number,index:number,angle=0,tilt=0)=>{
    const pos=(u:number,v:number):V=>{
      const local=(u-.5)*.733*size,up=(v-.5)*size
      return [x+local*Math.cos(angle)+up*Math.sin(angle)*Math.sin(tilt),y+up*Math.cos(tilt),z-local*Math.sin(angle)+up*Math.cos(angle)*Math.sin(tilt)]
    }
    print.grid(1,1,pos,0xffffff,(u,v)=>[(u+index)*.25,1-(1-v)*.678])
  }
  for(const sign of [-1,1]){
    const u=sign*6.066
    timber.box([u,1.261,.361],[1.067,1.384,.052],pine)
    poster(u,1.263,.397,1.303,sign>0?1:2)
  }
  const [x,z]=trestle,y=h(x,z)
  for(const t of [-1,1]){
    for(const d of [-1,1])timber.rod([x+d*.366,y-.026,z+t*.276],[x+d*.366,y+1.167,z],.041,pine,4)
    timber.box([x,y+.669,z+.119*t],[.752,.913,.049],pine,[-.231*t,0,0])
    poster(x,y+.668,z+.16*t,.873,3,t===1?0:Math.PI,-.231)
  }
  timber.box([x,y+1.155,z],[.837,.065,.112],brass)
  for(const [i,[x,z]]of tables.entries()){
    print.grid(1,1,(u,v)=>[x+.707*(u-.5),h(x,z)+.62+(v-.5)*.311,z+.383],0xffffff,(u,v)=>[(i+u)*.5,v*.314])
  }
  root.add(print.mesh(mat,'Linocuts & chalk',false))
}
export function studioExterior(root:T.Group,f:Form,at:Front,air:Outdoors){
  const level:Level=(x,z)=>ground(...patioXY(x,z))-at.level+.052
  mosaic(root,air,level)
  prints(root,f,level)
  const r=seeded(414141)
  for(const [i,point] of tables.entries())display(f,level,point,i)
  for(const [i,point] of patioPots.entries())green(f,point,level,r,glazes[(i+3)%6])
  for(const [i,point]of stools.entries())wheelSpool(f,point,level,.416+i*.053,i)
  hallOfFire(f,level)
  for(const [x,z]of courtyardTrees){
    const y=level(x,z)
    revolved(f,x,y,z,[[.886,-.104],[.886,.252],[.856,.284],[.746,.284],[.712,.225],[.714,.019]],iron,24)
    revolved(f,x,y,z,[[.719,.214],[0,.213]],0x41322b,24)
    for(let j=0;j<11;j++){
      const a=2.399*j
      const dx=.541*Math.cos(a),dz=.541*Math.sin(a)
      f.oval([x+dx,y+.236,z+dz],[.157,.076,.098],j%2?0x7c7855:0x577144,[.14,a,.25],false)
    }
  }
  const posts:V[]=[[-6.738,2.972,6.297],[-1.33,3.144,10.813],[6.907,3.252,3.001]]
  for(const [x,y,z]of posts)f.rod([x,level(x,z),z],[x,y+.079,z],.032,iron)
  kilnLight(f,[-6.846,3.009,.527],posts[0],7)
  kilnLight(f,posts[0],posts[1],8)
  kilnLight(f,posts[1],posts[2],14)
  kilnLight(f,posts[2],[6.846,3.009,.527],3)
  kilnLight(f,posts[0],posts[2],18)
}
