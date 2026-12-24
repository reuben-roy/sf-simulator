import * as T from 'three'
import {Form,steel,trim,rubber,chrome,stop,tau,type Finishes,type Finish} from '../workshop'
import {type V,texture} from '../geometry'
import {seeded} from '../terrain'
import type {Target} from './space'

const safety:Finish=[0xf78436,.23], iron:Finish=[0x434d51,.5], ink:Finish=[0x1f2c32,.39]
const zinc:Finish=[0x8c999e,.55], bone=0xe3dfcb
const ring=(a:number,r:number,y:number):V=>[Math.sin(a)*r,y,Math.cos(a)*r]
function tank(palette:Finishes,fine:boolean,labelArt?:T.Texture){
  const root=new T.Group(),legs=new Form(),shell=new Form()
  const braces=6
  for(let i=0;i<braces;i++){
    const a=i*tau/braces,b=a+tau/braces
    const foot=ring(a,2.55,-8)
    legs.rod(foot,ring(a,2.55,.2),.141,iron,8)
    legs.rod(foot,ring(a,2.55,-7.7),.35,0x706f6a,8)
    legs.rod(ring(a,2.55,.09),ring(a+Math.PI,2.55,.09),.28,iron,4)
    legs.rod(ring(a,2.55,-4),ring(b,2.55,-4),.133,iron,4)
    for(const y of [-7.8,-4]){
      legs.rod(ring(a,2.55,y),ring(b,2.55,y+3.9),.062,iron,5)
      legs.rod(ring(b,2.55,y),ring(a,2.55,y+3.9),.062,zinc,5)
      if(fine)legs.rod(ring(a,2.55,y),ring(a,2.55,y+.31),.19,ink,6)
    }
  }
  legs.rod([0,-8,0],[0,0,0],.43,[0x3b6467,.48],24)
  for(let y=-7;y<0;y+=2)legs.rod([0,y,0],[0,y+.18,0],.52,iron,18)
  legs.path([[2.7,-8,1.18],[2.7,-1.4,1.18],[2.65,-1.02,1.16],[2.38,-.65,1.03],[1.29,-.6,.63],[1.2,.5,.56]],.185,0xa95032,10)
  for(const s of [-1,1])legs.rod([-4.28,-8,s*.384],[-4.28,.2,s*.384],.047,safety,6)
  if(fine)for(let y=-7.85;y<0;y+=.33)legs.rod([-4.28,y,-.384],[-4.28,y,.384],.032,steel)
  const support=legs.mesh(palette.paint,'trestle')
  root.add(support)
  const cap=(y:number,r:number,l:number,h:number,c:Finish)=>{
    shell.rod([0,y,0],[0,y+h,0],r,c,48,l)
  }
  cap(-.62,1.87,3.64,.89,iron)
  cap(.1,4.19,4.19,.16,ink)
  cap(.26,4.23,4.23,.076,safety)
  cap(.335,3.67,3.67,6.24,[0x487879,.24])
  cap(6.52,3.81,.43,1.19,zinc)
  cap(7.68,.5,.5,.12,iron)
  shell.rod([0,7.802,0],[0,7.81,0],.51,iron,32,.001)
  shell.rod([0,.097,0],[0,.101,0],4.17,ink,40,.001)
  for(const y of [.44,1.61,5.11,6.47])cap(y,3.708,3.708,.098,ink)
  for(const y of [.61,5.83])cap(y,3.695,3.695,.32,bone)
  cap(5.63,3.699,3.699,.112,safety)
  for(let i=0;i<16;i++){
    const a=tau*i/16
    shell.rod(ring(a,3.667,.37),ring(a,3.667,6.54),.037,[0x365454,.29],4)
    shell.rod(ring(a,3.8,6.55),ring(a,.48,7.69),.043,iron,4)
    shell.rod(ring(a,4.08,.3),ring(a,4.08,1.32),.039,zinc,6)
  }
  for(const y of [.85,1.34])shell.line(48,u=>ring(u*tau,4.08,y),.04,zinc)
  const ladder=Math.PI*1.5
  for(const u of [ladder-.35/4,ladder+.35/4]){
    shell.rod(ring(u,4.29,-.02),ring(u,4.29,1.94),.046,safety,6)
  }
  if(fine){
    for(let j=0;j<6;j++)shell.rod(ring(ladder-.095,4.29,j*.302+.09),ring(ladder+.095,4.29,j*.302+.09),.029,steel)
    for(let n=0;n<72;n++)for(const y of [1.78,4.93,6.26])shell.oval(ring(tau*n/72,3.667,y),[.038,.038,.038],zinc,undefined,false)
    shell.rod([.42,7.61,0],[.42,8.1,0],.076,iron,9)
    shell.oval([.42,8.14,0],[.086,.119,.086],stop)
  }
  const barrel=shell.mesh(palette.paint,'reservoir')
  root.add(barrel)
  const map=labelArt??texture(c=>{
    const rand=seeded(375)
    c.fillStyle='#477575';c.fillRect(0,0,2048,512)
    for(let i=0;i<8200;i++){
      const y=rand()*512,x=rand()*2048
      c.fillStyle=rand()>.58?'#ddeec414':'#161e260f'
      c.fillRect(x,y,1+rand()*7,1+rand()*81)
    }
    c.fillStyle='#efe9d4';c.textAlign='center'
    for(const x of [512,1536]){
      c.font='950 108px Arial';c.fillText('WEST BAY',x,281,778)
      c.fillRect(x-290,346,123,6);c.fillRect(x+165,346,125,6)
      c.font='700 56px Arial';c.fillText('W A T E R',x,368)
      for(let j=0;j<3;j++){
        c.beginPath()
        for(let i=-106;i<=106;i++)c.lineTo(x+i,79+j*28+14*Math.sin(i*.032))
        c.strokeStyle='#efe9d4';c.lineWidth=11;c.stroke()
      }
    }
    for(let i=0;i<19000;i++){
      c.fillStyle=rand()<.5?'#19272437':'#ccdad322'
      c.fillRect(rand()*2048,rand()*512,rand()*3+.5,rand()*4+.5)
    }
    for(let i=0;i<135;i++){
      const x=rand()*2048
      c.fillStyle='#4a281728'
      c.fillRect(x,0,rand()*9+.5,rand()**4*430)
    }
  },2048,512)
  const label=new T.Mesh(new T.CylinderGeometry(3.679,3.679,3.37,64,1,true,Math.PI/2),new T.MeshLambertMaterial({map}))
  label.name='reservoir lettering';label.receiveShadow=true;label.position.y=3.4
  root.add(label)
  return root
}

function turret(palette:Finishes){
  const root=new T.Group(),pedestal=new Form(),frame=new Form(),drum=new Form()
  for(const [y,r,h,f] of [[0,.748,.125,iron],[.12,.54,.21,ink],[.32,.24,.77,iron],[.96,.38,.125,safety],[1.08,.4,.08,trim]] as const)
    pedestal.rod([0,y,0],[0,y+h,0],r,f,20)
  for(let i=0;i<8;i++){
    const a=i*tau/8
    pedestal.rod(ring(a,.68,.01),ring(a,.217,.57),.066,steel,4)
    pedestal.rod(ring(a,.666,.03),ring(a,.666,.133),.052,ink,6)
  }
  pedestal.box([0,1.05,0],[.43,.49,.41],iron)
  frame.box([0,.01,-.018],[.38,.364,.81],ink)
  frame.box([0,.185,-.12],[.33,.049,.59],iron)
  frame.box([0,.237,.01],[.095,.064,.185],trim)
  for(const s of [-1,1]){
    frame.box([.259*s,0,-.16],[.111,.411,.574],iron)
    frame.box([.428*s,.017,.07],[.291,.59,.092],[0x52605f,.36],[-.11,-s*.29,0])
    frame.box([.428*s,.136,.051],[.293,.071,.101],safety,[-.11,-s*.29,0])
    frame.rod([.21*s,-.2,-.41],[.21*s,.141,-.41],.045,rubber)
    frame.rod([.19*s,0,-.11],[.334*s,0,-.11],.097,steel,16)
  }
  frame.box([.39,-.166,-.218],[.237,.429,.387],0x546043)
  frame.box([.39,.044,-.218],[.255,.063,.401],0x353d32)
  for(let i=0;i<7;i++)frame.rod([.312,i*.021-.029,-.4],[.421,i*.021-.029,-.4],.011,0xc08d40,6)
  for(let i=0;i<6;i++){
    const u=i*tau/6,x=.085*Math.sin(u),y=.085*Math.cos(u)
    drum.rod([x,y,.25],[x,y,1.48],.032,iron,10)
    drum.rod([x,y,1.47],[x,y,1.49],.023,0x111314,10)
  }
  for(const z of [.36,.53,1.15,1.33])drum.rod([0,0,z],[0,0,z+.089],.145,trim,20)
  const gun=frame.mesh(palette.paint,'gun')
  gun.position.y=1.3
  gun.add(drum.mesh(palette.paint,'rotor'))
  root.add(pedestal.mesh(palette.paint,'turret base'),gun)
  return root
}


function crate(palette:Finishes,freight:boolean){
  const shell=new Form()
  const paint:Finish=freight?[0x923f2d,.19]:[0xdb8730,.16]
  const w=freight?2.49:1.5,h=freight?2.48:1.72,d=freight?5.96:2.14
  shell.box([0,h*.5,0],[w-.13,h-.08,d-.14],paint)
  for(const s of [-1,1]){
    const x=s*(w-.1)*.5,z=s*(d-.1)*.5
    for(const dir of [-1,1])shell.box([x,h*.5,z*dir],[.12,h,.116],iron)
    for(const y of [.077,h-.083]){
      shell.box([x,y,0],[.126,.124,d],iron)
      shell.box([0,y,z],[w,.125,.132],iron)
    }
    if(freight){
      for(let u=-d*.5+.24;u<d*.5-.15;u+=.286)shell.box([x,h*.5,u],[.062,h-.28,.145],paint)
      for(const k of [-1,1]){
        shell.box([k*.574,h*.5,z],[1.119,h-.295,.075],paint)
        for(const q of [.28,.82])shell.rod([k*q,.19,z+s*.062],[k*q,h-.19,z+s*.062],.028,zinc)
        shell.box([k*.532,.88,z+s*.082],[.557,.05,.046],zinc)
      }
      shell.box([x+s*.021,1.44,.53],[.095,.616,1.31],bone)
      for(let k=0;k<5;k++)shell.box([x+s*.082,1.445,.082+k*.22],[.028,.43,.09],ink,[.32,0,0])
    }else{
      shell.box([x,.92,.23],[.09,.9,1.15],iron)
      for(let j=0;j<12;j++)shell.box([x+s*.046,.55+j*.067,.225],[.045,.032,1.03],trim)
      shell.box([0,.97,z],[1.062,1.04,.075],ink)
      shell.box([0,.911,z+s*.061],[.511,.456,.056],safety)
      shell.box([0,.92,z+s*.095],[.28,.083,.031],trim)
      for(let j=0;j<3;j++)shell.oval([.312-j*.109,1.31,z+s*.091],[.031,.031,.011],j?stop:chrome)
    }
  }
  if(freight)for(let j=0;j<20;j++)shell.box([0,h-.052,-2.69+j*.286],[w-.22,.066,.136],paint)
  else {
    shell.box([0,h-.026,0],[w,.091,d],iron)
    shell.rod([.52,h,-.78],[.52,h+.27,-.78],.084,trim)
  }
  const base=new T.Group()
  base.add(shell.mesh(palette.paint))
  return base
}

export function fixtures(palette:Finishes){
  const library=new Map<string,T.Group>()
  let labelArt:T.Texture|undefined
  function load(kind:Target['kind'],close=true){
    const id=kind+(kind==='tank'?Number(close):'')
    let source=library.get(id)
    if(!source){
      if(kind==='tank'){
        source=tank(palette,close,labelArt)
        labelArt=(source.getObjectByName('reservoir lettering') as T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>).material.map!
      }else source=kind==='turret'?turret(palette):crate(palette,kind==='freight')
      library.set(id,source)
    }
    return source
  }
  function build(t:Target,distance:number){
    const root=load(t.kind,distance<108).clone(true)
    root.position.set(t.x,t.bottom,t.z);root.rotation.y=t.yaw
    if(t.kind==='tank'){
      const support=root.getObjectByName('trestle')!
      support.scale.y=(t.bottom-(t.deck??(t.bottom-8)))/8
    }
    return root
  }
  return {load,build,dispose(){
    labelArt?.dispose()
    for(const g of library.values())g.traverse(o=>{
      if(o instanceof T.Mesh){
        o.geometry.dispose()
        if(o.material!==palette.paint)o.material.dispose()
      }
    })
    library.clear()
  }}
}
