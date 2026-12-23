import * as T from 'three'
import {seeded,type XY} from './terrain'
import {texture,type V} from './geometry'
import {enamel as finish,object,panelArt,softBox,colored} from './tabletop'
import {Form,tau} from './workshop'
import {revolved} from './room-kit'
import {bottleNames,enamel} from './sisters'

export type Jewelry={gold:T.MeshStandardMaterial;opal:T.MeshStandardMaterial;silver:T.MeshStandardMaterial}
const ink=0x191916
const halfPi=Math.PI*.5
function weave(){
  const r=seeded(19341)
  const map=texture(g=>{
    g.fillStyle='#a49884';g.fillRect(0,0,512,512)
    for(let y=-3;y<=128;y++)for(let x=-3;x<=104;x++){
      const a=5*x+(y%2)*2.5+r(),b=y*4+r()
      g.fillStyle='#46372873';g.fillRect(a,b,3.9,4.732)
      g.fillStyle=['#fcf3d9','#c2ac92','#e2d8c7','#fff2cc','#dfd4c6'][Math.floor(r()*5)]
      g.fillRect(a,b,2.38+r(),3.647)
      g.fillStyle='#fffbeadd'
      g.fillRect(a+.35,b+.83,1.644,1.941)
    }
  },512,512)
  map.anisotropy=8
  return map
}
function towel(root:T.Group,cloth:T.Texture){
  const r=seeded(14378)
  const mat=new T.MeshStandardMaterial({map:cloth,vertexColors:true,bumpMap:cloth,bumpScale:.000476,roughness:.95,side:T.DoubleSide})
  const f=new Form()
  const on=(u:number,v:number):V=>{
    const x=(u-.5)*.526,z=(v-.5)*.471+.028
    const edge=Math.max(0,Math.abs(x)-.079)
    const crease=Math.sin(x*73+Math.cos(z*37))*.007+Math.sin(-x*145+Math.sin(z*13))*.003
    return [x+.0021*Math.cos(41*z+u),-.00073+edge*crease*.65+Math.sin(z*187)*.00027,z+.002*Math.cos(x*46)]
  }
  const stripe=(a:number,b:number,c:number)=>{
    const cols=Math.max(2,Math.ceil(68*(b-a)))
    f.grid(cols,40,(u,v)=>on(a+(b-a)*u,v),c,(u,v)=>[(a+(b-a)*u)*6.376,v*5.318])
  }
  const points=[0,.103,.112,.131,.177,.185,.193,.209,.214,.784,.791,.821,.839,.881,.886, .902,1]
  const colors=[0xf1eaca,0x46756d,0xefdfbd,0x206062,0xe3ac7d,0xb95830,0xe4dfc9,0x559294,0xf6ecdc,0x477776,0xf1e6d7,0xcf6f42,0x2d5e64,0xf0e1b4,0x308681,0xf5e9d6]
  for(let i=1;i<points.length;i++)stripe(points[i-1],points[i],colors[i-1])
  const crease=(u:number,v:number,t:number):V=>{
    const p=on(u,v);p[1]-=t
    return p
  }
  for(const x of [0,1]){
    f.grid(32,1,(u,v)=>crease(x,u,v*.017),0xe1dcc8,(u,v)=>[v*.41,u*6.321])
    f.grid(47,1,(u,v)=>crease(u,x,v*.019),0xe1ddcc,(u,v)=>[u*6.321,v*.38])
    for(let j=0;j<106;j++){
      const p=on(j/106,x),dx=.017*(r()-.5)
      f.line(6,t=>[p[0]+t*dx,p[1]-.012*t*t,p[2]+(x*2-1)*.026*t],.001517,0xe5dbc4,4)
    }
  }
  root.add(f.mesh(mat,'Folded towel'))
}
export function polishBottle(root:T.Group,index:number,x:number,z:number,angle:number){
  const q=new T.Group()
  root.add(q);q.position.set(x,0,z);q.rotation.y=angle
  const material=new T.MeshPhysicalMaterial({color:enamel[index],roughness:.312,clearcoat:1,clearcoatRoughness:.137})
  const lid=new T.MeshStandardMaterial({color:0x242222,roughness:.306})
  softBox(q,[0,.019,0],[.033,.034,.026],material,.0053)
  const frosted=new T.MeshStandardMaterial({color:0xf5e4ce,roughness:.126,metalness:.394,transparent:true,opacity:.31})
  softBox(q,[0,.0198,0],[.035,.039,.028],frosted,.0061)
  const lip=new Form()
  revolved(lip,0,0,0,[[0,.033],[.011,.034],[.0092,.04],[.0094,.043],[0,.043]],0xf0ddbe,32)
  q.add(lip.mesh(colored(.19,.628)))
  const cap=new Form()
  revolved(cap,0,0,0,[[0,.039],[.0095,.039],[.0097,.041],[.0099,.078],[.0092,.079],[0,.079]],ink,33)
  for(let j=0;j<53;j++){
    const a=tau*j/53
    cap.rod([.00967*Math.sin(a),.041,.00967*Math.cos(a)],[.00972*Math.sin(a),.077,.00972*Math.cos(a)],.00026,ink,4)
  }
  q.add(cap.mesh(lid,'Polish'))
  const name=panelArt(256,256,g=>{
    g.fillStyle='#ffefd4';g.fillRect(0,0,256,256)
    g.textAlign='center';g.fillStyle='#322525'
    g.font='italic bold 94px Georgia';g.fillText('Dee',128,138,210)
    g.font='bold 21px Arial';g.fillText('O A K   •   S F',128,51,206)
    g.fillStyle='#94392c';g.fillRect(43,159,170,4)
    g.font='bold 27px Arial';g.fillText(bottleNames[index].toUpperCase(),128,203,211)
  })
  object(q,new T.PlaneGeometry(.019,.02),name,[0,.019,.01414],false)
  const spot=panelArt(128,128,g=>{
    g.fillStyle='#1a1617';g.fillRect(0,0,128,128)
    g.fillStyle=enamel[index];g.beginPath();g.arc(64,64,59,0,tau);g.fill()
    g.fillStyle=[0,4,5,7].includes(index)?'#fff7db':'#1b1716';g.textAlign='center'
    g.font='bold 52px Georgia';g.fillText('0'+(index+1),64,83,89)
  })
  object(q,new T.CircleGeometry(.009,36),spot,[0,.07911,0]).rotation.x=-halfPi
  return q
}
function bottles(root:T.Group){
  const placement=[[.103,.037,-.46],[.121,-.003,-.42],[.139,.042,-.063],[.076,-.016,.016],
    [-.121,-.061,.249],[-.147,-.026,.398],[-.101,-.031,.514],[.081,-.067,.168]]
  placement.forEach(([x,z,a],i)=>polishBottle(root,i,x,z,a))
  const buffer=new T.Group()
  root.add(buffer);buffer.position.set(-.14,.003,.068);buffer.rotation.y=-.61
  softBox(buffer,[0,0,0],[.023,.0048,.157],finish(0xe2a2a8),.0023)
  softBox(buffer,[0,.0023,0],[.022,.001,.156],finish(0xea806f,.91),.00031)
  const label=panelArt(480,82,g=>{
    g.fillStyle='#df745c';g.fillRect(0,0,480,82)
    g.fillStyle='#60372d';g.font='bold 38px Arial'
    g.fillText('G E N T L E   •   1 8 0',31,54,413)
  })
  object(buffer,new T.PlaneGeometry(.071,.013),label,[0,.003,0]).rotation.set(-halfPi,0,halfPi)
  const dish=new Form()
  revolved(dish,.093,.002,.116,[[0,0],[.031,0],[.048,.008],[.052,.023],[.05,.024],[.045,.013],[.026,.005],[0,.005]],0x28505b,42)
  revolved(dish,.093,.002,.116,[[.052,.022],[.0521,.023],[.05,.0242],[.0495,.023]],0xd1a452,42)
  root.add(dish.mesh(colored(.274,.09)))
  const soft=finish(0xfff2db,.981)
  for(let j=0;j<6;j++){
    const a=tau*j*.38
    const w=new T.SphereGeometry(.016,22,13)
    const p=w.getAttribute('position')
    for(let i=0;i<p.count;i++){
      const amp=.994+.024*Math.sin(j*2+p.getX(i)*852)*Math.cos(p.getY(i)*932)*Math.cos(470*p.getZ(i))
      p.setXYZ(i,p.getX(i)*amp,p.getY(i)*amp*.783,p.getZ(i)*amp*.857)
    }
    w.computeVertexNormals()
    object(root,w,soft,[.092+Math.sin(a)*.022,.016+j*.002,.117+Math.cos(a)*.022])
  }
  const pointed=new Form()
  for(let j=0;j<3;j++){
    const a=.029*j
    pointed.rod([.078+a,.035,.148],[.054+a*1.4,.029,.092],.00106,0xca8847,7)
    pointed.rod([.054+a*1.4,.029,.092],[.051+a*1.457,.028,.085],.00106,0xd6a464,7,.0001)
  }
  root.add(pointed.mesh(colored(.831,.02)))
}
export function armrest(scene:T.Scene){
  const canvas=texture(c=>{
    const r=seeded(7239)
    c.fillStyle='#834a2d';c.fillRect(0,0,512,512)
    for(let i=0;i<11;i++)for(let j=0;j<8;j++){
      const u=i*51.2,v=j*64
      c.fillStyle=(i+j)%2?'#b96842':'#e5ce97'
      c.fillRect(u+2,v+2,49.2,62)
    }
    for(let j=0;j<70000;j++){
      c.fillStyle=j%2?'#54272231':'#ffd97233'
      c.fillRect(r()*512,r()*512,.5+r()*5,.5+r()*2)
    }
  },512,512)
  canvas.repeat.set(7,6)
  const ground=object(scene,new T.PlaneGeometry(7,7),new T.MeshStandardMaterial({map:canvas,roughness:.642}),[0,-.017,0],false)
  ground.rotation.x=-halfPi
  const cloth=weave()
  const root=new T.Group()
  scene.add(root)
  towel(root,cloth)
  bottles(root)
  return cloth
}

export function bracelet(root:T.Group,cloth:T.Texture){
  const knit=new Form(),trims=new Form()
  const ring=(n:number,y:number,z:number,x:number,rz:number,r:number,metal:number,slip=0)=>{
    trims.line(n,t=>{
      const a=tau*t
      return [x+Math.sin(a)*rz,y+Math.cos(a)*rz,z+slip*Math.sin(a)]
    },r,metal,9)
  }
  const rose=0xefb76d,polished=0xffd37d
  ring(49,.0161,.0116,.0166,.01062,.00124,rose,-.00126)
  ring(49,.0164,.0147,.01707,.0106,.00074,polished,-.00125)
  ring(46,.0158,.0093,-.0264,.01135,.00094,polished,.0014)
  const gem=finish(0x164140,.121,.37)
  const setting=new T.Group()
  setting.rotation.y=.144
  setting.position.set(.0161,.0276,.0119);root.add(setting)
  object(setting,new T.CylinderGeometry(.0048,.004,.0021,12),finish(0xe2a34f,.216,.82),[0,.00037,0])
  const jewel=object(setting,new T.IcosahedronGeometry(.0039,0),gem,[0,.00176,0])
  jewel.scale.set(.922,.61,1.064)
  const bangle=(t:number,offset=0):V=>[-.005+.039*Math.sin(t*tau),.01893+.02136*Math.cos(t*tau),-.0755+.0051*Math.cos(t*tau+.34)+offset]
  for(const z of [0,.00536,-.0021])trims.line(57,t=>bangle(t,z),z?.00086:.0013,z?rose:polished,9)
  for(let i=0;i<32;i++){
    const point=bangle(i/32,.0092)
    trims.oval(point,[.00287,.00282,.00273],i%6?polished:0x329480,undefined,false)
  }
  const cuff=new T.MeshStandardMaterial({map:cloth,vertexColors:true,bumpMap:cloth,bumpScale:.00054,roughness:1,side:T.DoubleSide})
  for(const [lo,hi,tone]of [[0,.046,0x632b2d],[.046,.107,0xffdb95],[.107,.137,0x894749],[.137,.182,0xffdfa5],[.182,1,0xa4423b]]){
    knit.grid(89,Math.max(1,Math.round((hi-lo)*33)),(u,v)=>{
      const a=u*tau,t=lo+(hi-lo)*v
      const r=.042+.011*t+.0043*Math.sin(t*15+Math.cos(a*3))+.00091*Math.cos(a*40)
      return [r*Math.sin(a)-.006,.0118+r*.702*Math.cos(a),-.092-t*.21+.0053*Math.sin(a+.584)]
    },tone,(u,v)=>[u*2.614,(lo+(hi-lo)*v)*2.274])
  }
  root.add(knit.mesh(cuff),trims.mesh(colored(.234,.744)))
}
