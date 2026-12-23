import * as T from 'three'
import {coffeeSign} from './coffee-sign'
import {displayWindow} from './display-window'
import type {Front} from './fronts'
import type {World} from './world'
import {Form,tau,trim,bulb,type Finish,type Finishes} from './workshop'
import {texture,type V} from './geometry'
import {seeded,ground} from './terrain'
import {bucket} from './blooms'

const oak:Finish=[0x663b24,-2],pine:Finish=[0x163f35,.235]
const pale:Finish=[0xe2c89e,-.1],brass:Finish=[0xb48d54,.677],rust:Finish=[0xad432b,.359]
const mould:Finish=[0x30271e,.191]
export function coffeeFront(a:Front,palette:Finishes,root:T.Group){
  const f=new Form(),g=new Form(),print=new Form()
  const r=seeded(18474),w=a.width-.021
  const atlas=texture(coffeeSign,2048,1024)
  const sign=new T.MeshLambertMaterial({map:atlas,side:T.DoubleSide,alphaTest:.4,emissiveMap:atlas,emissive:0xffecce,emissiveIntensity:.417})
  const paper=(p:V,width:number,h:number,x:number,y:number,b:number,d:number,yaw=0,pitch=0)=>{
    print.grid(1,1,(u,v)=>{
      const dx=(u-.5)*width,dy=(v-.5)*h
      return [p[0]+Math.cos(yaw)*dx+Math.sin(yaw)*dy*Math.sin(pitch),p[1]+Math.cos(pitch)*dy,p[2]-Math.sin(yaw)*dx+Math.cos(yaw)*dy*Math.sin(pitch)]
    },0xffffff,(u,v)=>[(x+b*u)/2048,1-(y+(1-v)*d)/1024])
  }
  const rail=(y:number,h:number,z:number,m:Finish)=>f.box([0,y,z*.5],[w,h,z],m)
  rail(-.855,1.72,.451,0x74665a)
  rail(2.59,.312,.265,pine)
  rail(2.49,.083,.458,brass)
  rail(2.829,.646,.388,pine)
  rail(3.168,.08,.488,oak)
  rail(3.231,.083,.517,brass)
  rail(3.291,.067,.573,pine)
  paper([0,2.828,.396],5.491,.621,0,0,2048,367)
  for(const s of [-1,1]){
    for(let j=0;j<6;j++)f.box([s*(3.011+j*.251),2.816,.4],[.148,.544,.087],pine)
    for(const x of [.762,w*.5-.119]){
      const u=s*x
      f.box([u,1.224,.276],[.209,2.452,.361],oak)
      f.box([u,1.366,.461],[.134,1.884,.031],pine)
      for(const q of [-1,1])f.box([u+.069*q,1.366,.483],[.011,1.876,.025],brass)
      for(const y of [.51,2.256]){
        f.box([u,y,.268],[.261,.183,.422],pine)
        for(const t of [-1,1])f.box([u,y+t*.078,.278],[.275,.031,.448],brass)
      }
      f.box([u,.208,.242],[.255,.433,.47],pine)
    }
    const mid=s*2.566
    f.box([mid,.235,.25],[3.482,.517,.352],mould)
    const tiles=[0x205344,0x2a594a,0x1c473d,0x1b5145,0x326256,0x265346]
    for(let row=0;row<5;row++)for(let j=0;j<17;j++)f.box([mid+(j-8)*.202,.035+row*.098,.419],[.198,.094,.033],[tiles[Math.floor(r()*6)],.539])
    f.box([mid,.5,.334],[3.511,.073,.359],pine)
    f.box([mid,.54,.326],[3.536,.021,.407],brass)
    f.box([mid,.572,.322],[3.516,.053,.411],oak)
    f.box([mid,2.045,.281],[3.477,.069,.152],oak)
    f.box([mid,2.068,.365],[3.477,.013,.021],brass)
    for(let i=1;i<3;i++){
      const u=s*(.809+i*(4.369-.964)/3)
      f.box([u,1.54,.287],[.063,1.918,.144],oak)
      f.box([u,1.535,.369],[.019,1.917,.025],brass)
    }
    g.grid(1,1,(u,v)=>[mid+(u-.5)*3.493,.555+v*1.901,.246],[0x455456,.407])
    const x=.342*s
    g.grid(1,1,(u,v)=>[x+(u-.5)*.678,.635+v*1.824,.243],[0x4f5149,.352])
    for(const y of [.101,.684,2.236,2.419])f.box([x,y,.255],[.682,.122,.171],oak)
    for(const u of [.046,.619])f.box([u*s,1.222,.248],[.082,2.385,.184],oak)
    f.box([x,.379,.235],[.6,.537,.118],pine)
    f.box([x,.385,.311],[.471,.312,.041],oak)
    f.box([x,.392,.333],[.422,.263,.02],pine)
    f.box([x,.127,.351],[.621,.082,.013],brass)
    f.box([s*.133,1.147,.27],[.064,.51,.081],brass)
    for(const y of [.941,1.363])f.rod([s*.134,y,.277],[s*.134,y,.443],.016,brass,10)
    f.rod([s*.134,.939,.443],[s*.134,1.363,.443],.018,brass,11)
    f.box([s*.371,.022,.448],[.739,.062,.467],0x9d9281)
    const ox=s*3.621
    f.box([ox,2.831,.449],[1.651,.074,.085],pine)
    for(let j=0;j<3;j++){
      const u=s*(1.831+j*1.149)
      f.line(13,t=>[u,3.168+.315*Math.sin(t*Math.PI)-t*.037,.342+.723*t],.019,trim,9)
      f.rod([u,3.176,1.061],[u,3.062,1.061],.069,rust,16,.14)
      f.rod([u,3.061,1.061],[u,3.036,1.061],.155,brass,16)
      f.oval([u,3.026,1.061],[.131,.031,.131],bulb)
    }
    const side=s*3.931
    const level=ground(a.center[0]-.769,a.center[1]+side)+.174-a.level
    bucket(f,r,[side,level,.779],s<0?0xffb466:0xd44830,pine,1.231)
  }
  for(const s of [-1,1])f.rod([.355,1.841,.351],[.355+s*.189,1.65,.368],.0045,brass,4)
  f.box([.355,1.565,.381],[.472,.223,.015],brass)
  paper([.355,1.565,.393],.46,.211,578,414,755,328)
  paper([2.486,1.747,.275],.973,.258,552,767,812,236)
  const boardX=-1.321,angle=-.187
  const floor=ground(a.center[0]-.835,a.center[1]+boardX)+.194-a.level
  for(const t of [-1,1])for(const s of [-1,1]){
    f.rod([boardX+s*.315,floor,.891+.247*t],[boardX+s*.315,floor+1.066,.907+.033*t],.033,oak,6)
  }
  f.box([boardX,floor+.676,1.045],[.707,.712,.049],oak,[angle,0,0])
  paper([boardX,floor+.681,1.077],.658,.668,1413,401,615,610,0,angle)
  const u=-3.687
  for(const z of [.817,1.501])f.rod([u,4.197,z],[u,3.907,z],.021,brass,9)
  f.rod([u,4.233,.005],[u,4.233,1.854],.03,trim,11)
  f.rod([u,4.79,.204],[u,4.248,.951],.019,trim,9)
  f.rod([u-.073,3.617,1.159],[u+.073,3.617,1.159],.52,brass,44)
  for(const s of [-1,1])paper([u+.075*s,3.617,1.159],1.017,1.017,11,443,512,512,s*Math.PI/2)
  root.add(f.mesh(palette.paint,'café joinery'),g.mesh(palette.glass,'shop glass',false),print.mesh(sign,'gold leaf',false))
  root.name=a.id
  displayWindow(root,a.id,palette,8.69,2.469)
  return {root,update(_w:World){}}
}
