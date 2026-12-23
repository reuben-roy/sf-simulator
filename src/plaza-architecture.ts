import * as T from 'three'
import {Form,tau,trim,chrome,steel,type Finish,type Finishes} from './workshop'
import {high,level} from './mission-floor'
import {circle,shaft,metroSigns,plazaKiosk} from './plaza'
import {handbills} from './handbills'
import type {V} from './geometry'
import type {Print} from './mission-signs'

const pebble:Finish=[0x917866,-.281],dark:Finish=[0x313838,.458],rust:Finish=[0x965242,-.23]
const cap:Finish=[0xb0a596,-.21],white:Finish=[0xe6e1d9,.266]
const half=Math.PI*.5
const both=[-1,1]

function north(f:Form,ink:Print){
  const {x,z,w,d}=shaft
  const h=level(x,z)
  f.box([x,h-.096,z],[w,.77,d],pebble)
  f.box([x,h+.273,z],[w-.4,.221,d-.27],0x161a19)
  // A ribbed concrete parapet and brushed-steel grille around the stairwell.
  for(const [xx,zz,len,a]of [[x,z-d*.5,w,0],[x,z+d*.5,w,0],[x+w*.5,z,d,half]]){
    const along=(j:number,y:number,depth=0):V=>[xx+j*Math.cos(a)+depth*Math.sin(a),h+y,zz-j*Math.sin(a)+depth*Math.cos(a)]
    const strip=(y:number,hei:number,deep:number,hue:Finish)=>f.box(along(0,y),[len+.18,hei,deep],hue,[0,a,0])
    strip(.26,1.472,.226,pebble);strip(1.041,.079,.273,cap)
    strip(.8,.067,.247,0x4b4742)
    const count=Math.floor(len/.086)
    for(let i=0;i<count;i++){
      const u=(i+.5)*len/count-len*.5
      f.box(along(u,.356),[.04,1.268,.239],i%4?pebble:0x877466,[0,a,0])
    }
    strip(1.126,.048,.079,steel);strip(1.943,.06,.053,steel)
    for(let i=0;i<=count;i++){
      const u=i*len/count-len*.5,r=i%14===0?.026:.011
      f.rod(along(u,1.063),along(u,2.02),r,steel,5)
    }
  }
  f.box([x+1.54,h+1.559,z],[w-3.09,1.973,d-.43],pebble)
  f.box([x+1.497,h+2.624,z],[w-2.369,.22,d+.514],cap)
  f.box([x+1.496,h+2.74,z],[w-2.28,.034,d+.6],steel)
  for(let k=0;k<96;k++){
    const a=z-d*.5+(k+.5)*(d/96)
    f.box([x-3.091,h+2.57,a],[.625,.295,.048],k%3?0x765a49:0x936c50)
  }
  const left=x-w*.5
  for(const s of both){
    f.box([left+.517,h+.699,z+s*4.162],[1.218,.752,1.31],pebble)
    f.box([left+1.483,h+1.091,z+s*3.529],[2.831,2.281,.31],rust)
    for(const stripe of [1.121,1.422])f.rod([left-.035,h+stripe,z+s*3.54],[left+2.743,h+stripe,z+s*3.54],.047,chrome,9)
  }
  f.box([left+2.429,h+1.255,z],[.153,2.586,7.014],0x161717)
  f.box([left-.135,h+2.352,z],[.353,.523,7.62],trim)
  ink.post('24th St Mission',[left-.328,h+2.35,z],3.294,.435,-half)
  for(let i=-10;i<=10;i++)f.box([left+.918,h+2.258,z+i*.317],[2.24,.108,.126],0x654233)
  for(let i=-2;i<=2;i++){
    const b=z+i*1.261
    f.box([left+.825,h+2.06,b],[1.472,.043,.106],[0xfff2cd,2.713])
    f.rod([left-.183,h+.282,b],[left+1.838,h+.042,b],.033,steel)
  }
  for(let k=0;k<7;k++)f.box([left+.17+k*.347,h+.218-.023*k,z],[.338,.134,6.941],k%2?0x734635:0x804b37)
  for(const b of [-3,-1.26,1.26,3]){
    f.rod([left+.183,h+.162,z+b],[left+.183,h+1.02,z+b],.036,chrome)
    f.rod([left+.173,h+1.019,z+b],[left+2.513,h+.367,z+b],.041,chrome)
  }
  const front=z+.519*d
  f.box([x,h+2.154,front],[3.76,.571,.126],trim)
  ink.post('24th St Mission',[x,h+2.154,front+.071],3.651,.475)
  for(const a of [x-4.691,x+4.691]){
    f.box([a,h+2.318,front],[.722,.693,.088],trim)
    ink.post('BART',[a,h+2.32,front+.049],.622,.584)
  }
}

function south(f:Form,ink:Print){
  const {x,z,r}=circle
  const h=level(x,z)
  const p=(a:number,b:number,y:number):V=>[x+Math.cos(a)*b,h+y,z+Math.sin(a)*b]
  const arc=(a:number,b:number)=>.047+(tau-.094)*a/b
  f.rod([x,h-.575,z],[x,h+.487,z],r,pebble,80)
  for(let i=0;i<86;i++){
    const a=arc(i,86),b=arc(i+1,86),m=(a+b)*.5
    f.face(p(a,r,-.43),p(a,r,1.032),p(b,r,1.032),p(b,r,-.43),pebble)
    f.box(p(m,r-.138,1.048),[.584,.125,.401],cap,[0,-m+half,0])
    f.face([x,h+.507,z],p(a,r-.11,.507),p(b,r-.11,.507),[x,h+.507,z],0x201c17)
    for(const y of [1.202,1.851])f.rod(p(a,r-.026,y),p(b,r-.026,y),.033,steel)
    for(let j=0;j<4;j++){
      const v=a+(b-a)*j/4
      f.rod(p(v,r-.026,1.061),p(v,r-.026,1.957),j===0&&i%2===0?.03:.012,steel,5)
      f.rod(p(v,r+.003,-.358),p(v,r+.003,1.026),.023,0x746455,5)
    }
  }
  for(const angle of [-half,-2.38,-.671]){
    const box=(v:number,y:number):V=>p(angle,r+v,y)
    f.box(box(.127,.65),[2.72,.51,.146],trim,[0,half-angle,0])
    ink.post('24th St Mission',box(.21,.65),2.594,.4,half-angle)
  }
  // A court of fluted concrete around the circular opening.
  for(let n=0;n<32;n++){
    const a=n*tau/32+.03
    f.box(p(a,r-.479,.824),[1.187,.469,.294],n%2?0x675047:0x825b40,[0,-a+half,0])
  }
}

function pylons(f:Form,ink:Print){
  for(const [i,[x,z]] of metroSigns.entries()){
    const h=level(x,z)
    const angle=i===2?half:0
    const p=(u:number,v:number,y:number):V=>[x+u*Math.cos(angle)+v*Math.sin(angle),h+y,z-u*Math.sin(angle)+v*Math.cos(angle)]
    f.box(p(0,0,.092),[.383,.26,.351],dark)
    f.rod(p(0,0,0),p(0,0,4.373),.088,steel,10,.067)
    for(const s of both){
      f.rod(p(.558*s,0,2.014),p(.558*s,0,3.626),.027,steel,9)
      f.box(p(0,0,2.549),[1.257,.359,.192],dark,[0,angle,0])
      ink.post('24th St Mission',p(0,.106*s,2.549),1.213,.335,angle+(s<0?Math.PI:0))
      f.box(p(0,0,3.489),[1.253,1.428,.244],dark,[0,angle,0])
      ink.post('BART',p(0,.134*s,3.489),1.152,1.321,angle+(s<0?Math.PI:0))
      f.rod(p(.492*s,0,4.298),p(.492*s,0,4.431),.027,steel,8)
    }
    f.box(p(0,0,4.42),[1.309,.043,.266],dark,[0,angle,0])
  }
  for(const dir of both){
    const x=9.63*dir,z=-11.415*dir
    const p=(a:number,b:number,h:number):V=>high(x+a,z+b,h)
    f.rod(p(0,0,-.075),p(0,0,6.435),.11,[0x853229,.428],12,.071)
    f.rod(p(0,0,.018),p(0,0,.741),.227,[0x73372e,.371],12,.129)
    for(const s of both){
      f.rod(p(0,0,5.571),p(.876*s,0,5.852),.037,0x883526)
      f.rod(p(.874*s,0,5.819),p(.874*s,0,6.181),.045,0x893834)
      f.oval(p(s*.874,0,6.303),[.198,.32,.195],[0xf5f2e4,2.359])
      f.rod(p(.872*s,0,6.593),p(.872*s,0,6.657),.201,dark,12,.039)
      f.box(p(0,0,3.648),[1.386,.337,.087],white)
      ink.post('24th St',p(0,.054*s,3.648),1.349,.32,s<0?Math.PI:0)
      f.box(p(0,0,3.229),[.086,.347,1.623],white)
      ink.post('MISSION',p(.054*s,0,3.229),1.593,.323,s*half)
    }
    const px=.502*dir
    for(const y of [4.024,5.527])f.rod(p(0,0,y),p(px*2,0,y),.027,0x5a3026)
    for(const s of both)ink.post('MISIÓN',p(px,.008*s,4.789),1.465,.886,s<0?Math.PI:0,s*half)
  }
}

function redCanopy(f:Form,glass:Form,ink:Print){
  for(const s of both){
    const x=7.47*s,z=-29*s
    const h=level(x,z)
    const p=(a:number,y:number,b:number):V=>[x+a*s,h+y,z+b*s]
    const arc=(u:number,v:number,y=0)=>p(u*2.303-1.151,2.658+.119*Math.sin(8*Math.PI*v)+y+.15*u,(v-.5)*6.149)
    f.grid(3,88,(u,v)=>arc(u,v),[0xe22723,.419])
    for(const a of [0,1])f.grid(88,1,(u,v)=>arc(a,u,-v*.093),[0xb12926,.538])
    for(const b of [-2.886,-1.445,0,1.445,2.886]){
      f.box(p(.787,1.349,b),[.093,2.931,.084],steel)
      f.rod(p(.865,2.579,b),p(-1.076,2.478,b),.05,steel)
      if(Math.abs(b)>2.2)continue
      f.rod(p(.763,2.275,b),p(-.845,2.53,b),.025,chrome)
      f.rod(p(.348,.165,b),p(.348,.422,b),.051,steel)
    }
    glass.grid(1,1,(u,v)=>p(.771,.196+v*2.333,(u-.5)*5.732),[0x344746,.573])
    for(const y of [.171,1.238,1.302,2.527])f.box(p(.77,y,0),[.071,.045,5.768],steel)
    for(let n=0;n<5;n++)f.box(p(.111+n*.104,.444,0),[.094,.071,4.641],dark)
    f.box(p(.748,1.69,-1.972),[.055,1.477,1.041],0xd5d5cf)
    for(let i=0;i<34;i++)f.box(p(.712,2.093-i*.034,-1.95),[.013,.007,.896-i%4*.072],i%5?0x6a898a:0x983528)
    ink.post(s>0?'49   VAN NESS':'14   MISSION',p(.71,2.243,-1.97),1.041,.288,-half*s)
    for(const dir of both){
      f.box(p(-.14,2.221,2.735*dir),[1.621,.364,.072],0x832b21)
      ink.post(s>0?'49   VAN NESS':'14   MISSION',p(-.14,2.221,2.776*dir),1.58,.315,dir*s>0?0:Math.PI)
    }
  }
}

export function underground(root:T.Group,kit:Finishes,ink:Print){
  const f=new Form(),glass=new Form()
  north(f,ink);south(f,ink);pylons(f,ink);redCanopy(f,glass,ink)
  const [x,z]=plazaKiosk,h=level(x,z),poster=handbills()
  f.rod([x,h-.082,z],[x,h+3.225,z],1.175,dark,16)
  for(const [height,s] of [[.14,1.23],[.51,1.201],[2.573,1.19],[3.101,1.406],[3.161,1.298]]){
    f.rod([x,h+height,z],[x,h+height+.076,z],s,0x3b4540,16)
  }
  f.rod([x,h+3.219,z],[x,h+3.457,z],1.491,dark,16,.001)
  for(let i=0;i<8;i++){
    const a=(i+.5)*tau/8
    poster.tack(i,[x+Math.sin(a)*1.199,h+1.596,z+Math.cos(a)*1.199],.845,a)
  }
  root.add(f.mesh(kit.paint,'24th Street Mission'),glass.mesh(kit.glass,'Shelter',false),poster.mesh())
}
