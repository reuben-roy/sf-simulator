import * as T from 'three'
import {RoomKit,quarter,revolved} from './room-kit'
import type {V} from './geometry'
import {Form} from './workshop'
import {sleeve} from './wardrobe'
import {sculptedHands} from './hands'
import {easelArt,width,height,lettering} from './watercolor'
import {pigments,type Painting,unpackCard} from './postcard'
import {person} from './people'
import {day} from './world'

const brass=0xbe9952,walnut=0x59371f,pine=0x9e652f,cream=0xe4cfac
const origin:V=[26.424,1.115,-.102],eye:V=[25.54,1.392,-.102]
const angle=-Math.atan2(eye[1]-origin[1],origin[0]-eye[0]),sheetW=.544,sheetH=sheetW*height/width
const distance=Math.hypot(eye[0]-origin[0],eye[1]-origin[1])-.015

function boards(k:RoomKit,board:T.Group){
  const f=new Form(),m=new Form()
  k.box([0,0,0],[.603,.405,.02],k.finish(0xd6a16d,'oak',[.85,.54]),.007,0,board)
  f.box([0,0,.011],[.558,.365,.004],cream)
  f.box([0,-.2,.022],[.618,.02,.064],pine)
  f.box([0,-.194,.054],[.618,.031,.008],walnut)
  f.box([0,.188,-.026],[.074,.152,.03],pine)
  f.box([0,.216,.016],[.139,.035,.016],walnut)
  m.rod([0,.216,.022],[0,.216,.052],.008,brass,24)
  m.rod([-.023,.216,.047],[.023,.216,.047],.0042,brass,16)
  for(const s of [-1,1]){
    f.box([s*.218,-.06,-.03],[.028,.438,.037],walnut)
    f.box([s*.218,-.277,-.051],[.031,.022,.075],walnut)
    f.rod([s*.218,.093,-.025],[s*.218,-.144,-.343],.018,pine,7)
    m.rod([s*.244,-.196,.011],[s*.244,-.192,.057],.005,brass,14)
    m.box([s*.232,.17,.018],[.046,.034,.009],0x2a3032)
    for(let d=-1;d<=1;d+=2) {
      m.rod([s*.232+d*.018,.179,.023],[s*.232+d*.008,.21,.031],.0015,0xdfdcc6,8)
    }
    m.rod([s*.232-.008,.21,.031],[s*.232+.008,.21,.031],.0015,0xb1a379,8)
    k.shade([26.353,.838,origin[2]+s*.218],.671,.152,.582)
  }
  k.mesh(f,k.bare,board);k.mesh(m,k.detail,board)
}
function supplies(k:RoomKit){
  const f=k.carpentry,m=k.hardware,b=k.porcelain,top=.837
  const x=26.434,y=top,z=origin[2]-.421
  revolved(b,x,y,z,[[0,0],[.057,.003],[.059,.129],[.053,.145],[.049,.145],[.054,.126],[.051,.019],[0,.015]],0x2a5354)
  for(const c of [.01,.024,.121,.13])revolved(b,x,y,z,[[.059,c],[.059,c+.004]],0xbebba4)
  b.rod([x,y+.095,z],[x,y+.104,z],.053,0x1c2428,28)
  for(let j=-3;j<=3;j++){
    const pt=(v:number):V=>[x+Math.sin(2.37*j)*v*.245,y+v,z+Math.cos(2.37*j)*v*.305]
    const h=.192+.074*(.5+.5*Math.sin(j*6.78))
    f.rod(pt(.059),pt(h),.0037,j%2?0xa33521:0x202326,12,.0069)
    m.rod(pt(h),pt(h+.031),.007,0xb79b6b,12,.0058)
    f.rod(pt(h+.031),pt(h+.055),.0056,0x70452f,12,.0012)
  }
  k.shade([x,y+.001,z],.31,.281,.632)
  const p=26.339,q=origin[2]+.472
  k.box([p,y+.022,q],[.226,.041,.248],0x203d48,.009)
  f.box([p,y+.042,q],[.213,.007,.232],0xe9e3cd)
  for(let i=0;i<8;i++){
    const a=p+(.5-(i%2))*.074,d=q+((i>>1)-1.5)*.055
    const paint=i===7?0xffefe1:parseInt(pigments[i][1].slice(1),16)
    f.box([a,y+.048,d],[.061,.007,.046],0x99998b)
    f.box([a,y+.051,d],[.057,.007,.04],0xfff5d7)
    b.box([a,y+.055,d],[.052,.004,.036],paint)
    b.oval([a,y+.056,d],[.021,.002,.014],paint)
  }
  k.box([p+.164,y+.129,q],[.204,.026,.248],0x203343,.009).rotation.z=1.231
  k.box([p+.153,y+.133,q],[.186,.014,.229],0xe3dfc9,.008).rotation.z=1.231
  k.shade([p,y+.001,q],.433,.518,.571)
  for(const s of [-1,1]){
    const z=s*1.731
    k.prop('bush',[26.521,y,z],0,.473)
    for(let j=0;j<4;j++) k.box([26.463,y+.012+j*.023,z+s*.48],[.282,.023,.409],j===3?0x385461:j===2?0x8c3c26:0xcfbe97,.004,j*.097)
  }
}
function roundBrush(k:RoomKit,board:T.Group){
  const hand=new T.Group(),wood=new Form(),finish=new Form(),point=new Form()
  hand.visible=false
  board.add(hand)
  sculptedHands(k,'brush-hand.bin',[hand])
  const p=(n:number):V=>[.615*n,.251*n,.747*n]
  point.rod(p(.0001),p(.015),.0006,0xffffff,15,.0054)
  wood.rod(p(.012),p(.023),.0052,0x654434,16,.0048)
  finish.rod(p(.022),p(.057),.0055,0xc4b497,18,.0067)
  for(const n of [.024,.041,.046,.052,.055])finish.rod(p(n),p(n+.0015),.0067,0x89764e,17)
  wood.rod(p(.057),p(.111),.0066,0x173c45,18,.0074)
  wood.rod(p(.11),p(.247),.0074,0x13303b,18,.0041)
  for(const n of [.151,.154,.239])finish.rod(p(n),p(n+.002),n<.2?.0069:.0047,brass,16)
  const {tone,cloth}=sleeve(k.world.lead)
  const nail=new T.Color(tone).lerp(new T.Color(0xf4cab5),.39).getHex()
  wood.oval([.033,.0117,.0606],[.0074,.0075,.0018],nail,[-.234,-.285,.128])
  wood.oval([.049,.0347,.045],[.0067,.002,.0064],nail,[.123,.205,-.27])
  const a=(f:number):V=>[.132+.216*f,-.062-.216*f,.101+.293*f]
  wood.rod(a(.056),a(.184),.0396,cloth,28,.049)
  wood.rod(a(.178),a(1.76),.049,cloth,32,.116)
  for(let j=0;j<5;j++){
    const t=.055+j*.021
    const r=.0405+.00185*j
    wood.rod(a(t),a(t+.02),r,j<2?0xc3bdab:cloth,28,r+.002)
  }
  for(let i=0;i<4;i++){
    const t=.202+.055*i
    const r=.051+i*.0023
    const c=new T.Color(cloth).multiplyScalar(1.118-.135*(i%2)).getHex()
    wood.rod(a(t),a(t+.023),r,c,26,r+.002)
    wood.rod(a(t+.023),a(t+.055),r+.002,cloth,26,r+.001)
  }
  const color=k.own(new T.MeshStandardMaterial({color:0x24678f,roughness:.68}))
  k.mesh(wood,k.bare,hand,false);k.mesh(finish,k.detail,hand,false)
  k.mesh(point,color,hand,false)
  const blob=k.own(new T.MeshBasicMaterial({map:k.shadow,transparent:true,opacity:.363,depthWrite:false}))
  const shade=new T.Mesh(k.own(new T.PlaneGeometry(.31,.245)),blob)
  board.add(shade)
  shade.visible=false
  return function dab(u=-1,v=-1,hue=0,up=0){
    if(!(hand.visible=shade.visible=u>=0))return
    const x=(u-.5)*sheetW,y=(.5-v)*sheetH
    hand.position.set(x,y,.0154+up)
    shade.position.set(x+.083,y-.045,.016)
    hand.rotation.set((v-.45)*.179,(.5-u)*.359,.12*(v-.5)-u*.082)
    color.color.set(pigments[hue][1])
  }
}

export function easel(k:RoomKit){
  const board=new T.Group()
  k.static.add(board)
  board.position.set(...origin)
  board.rotation.set(angle,-quarter,0,'YXZ')
  boards(k,board);supplies(k)
  const painter=k.world.lead
  const sheet=k.decal([0,0,.015],sheetW,sheetH,()=>{},[0,0,0],board,width,height,true)
  const map=sheet.material.map!
  sheet.material.transparent=false
  const canvas=map.image as HTMLCanvasElement
  const paint=easelArt(canvas,painter)
  const cast=new T.Raycaster(),pointer=new T.Vector2()
  const dab=roundBrush(k,board)
  k.mark('slips',origin,'Sketch the ferry slips',['@watercolor'],eye,16.024)
  function render(art:Painting,stage=-1,hue=-1,progress=0,stamp=-1){
    paint(art,stage,hue,progress)
    if(stamp>=0)lettering(canvas.getContext('2d')!,person(painter).name,stamp+1)
    map.needsUpdate=true
  }
  function close(){
    dab()
    const previous=k.world.flags['card'+painter]
    render(previous?unpackCard(previous):{layers:[],pen:[],plain:false},-1,-1,0,previous?k.world.people[painter].marks.postcard:-1)
  }
  close()
  return {render,dab,close,
    layout(w:number,h:number){
      const aspect=w/Math.max(h,1)
      const fill=Math.min(h<510?.525:.45,.88*aspect*height/width)
      const half=sheetH/(distance*fill*2)
      const y=h<510?.51:aspect<.9?.456:.541
      return {zoom:2*Math.atan(half)*180/Math.PI/(aspect<.87?79:61),tilt:angle+Math.atan((2*y-1)*half)}
    },
    hit(px:number,py:number,view:HTMLElement,camera:T.PerspectiveCamera){
      const r=view.getBoundingClientRect()
      pointer.set(2*(px-r.left)/r.width-1,1-2*(py-r.top)/r.height)
      cast.setFromCamera(pointer,camera)
      const p=cast.intersectObject(sheet,false)[0]?.uv
      if(p)return{x:p.x,y:1-p.y}
    },
    ready(art:Painting){render(art,-1,-1,0,day(k.world.now))}
  }
}
export type Easel=ReturnType<typeof easel>
