import * as T from 'three'
import {Form,tau,between} from './workshop'
import type {V} from './geometry'
import {seeded} from './terrain'
import {ferrySlips} from './slips'

const navy=0x193145,bronze=0xb09354,ivory=0xeee8d3,teak=0x81543a,rigging=0x494847
const blue=0x2e627a
export function swell(x:number,z:number,t:number){
  return .075+.034*Math.sin(x*.349+z*.537-t*1.63)+.054*Math.sin(x*.459-z*.303+t*1.42)
}

function hull(f:Form,colour:number){
  const plan=(s:number,t:number,h:number):V=>{
    const beam=1.746*Math.pow(Math.max(0,Math.sin((t*.827+.173)*Math.PI)),.81)*(1.068-.317*t)
    const rake=1-Math.pow(1-h,2)*.436
    return [beam*s*rake,-.531+h*1.523+.284*t*t*t+.047*Math.cos(t*tau),-5.03+10.361*t+(h-1)*(t-.556)]
  }
  for(const s of [-1,1]){
    const band=(a:number,b:number,c:number)=>f.grid(32,3,(u,v)=>plan(s,u,a+(b-a)*v),c)
    band(0,.341,0x4c2d22);band(.341,.44,ivory);band(.44,.823,colour)
    band(.823,.862,0xd9bb7c);band(.862,.983,colour);band(.983,1,teak)
    f.line(32,t=>plan(s,t,1),.034,teak,7)
    f.grid(32,2,(u,v)=>plan(s*v,u,1),0xd9d4c4)
    for(let i=0;i<9;i++){
      const anchor=plan(s,.044+i*.113,1)
      f.rod(anchor,[anchor[0],anchor[1]+.63,anchor[2]],.014,0xb8bab9,5)
    }
    for(const h of [.31,.624])f.line(28,t=>{
      const [x,y,z]=plan(s,t,1)
      return [x,y+h,z]
    },.009,0xaaa99e,4)
  }
  f.grid(1,3,(u,h)=>plan(u*2-1,0,h),colour)
  // Raised trunk cabin with smoked side ports and a small aft cockpit.
  f.grid(11,2,(u,v)=>[(u*2-1)*(1.028-.26*v),1.317+.194*Math.sin(u*Math.PI),-2.31+4.71*v],ivory)
  for(const s of [-1,1]){
    f.face([1.129*s,.968,-2.31],[.882*s,.979,2.4],[.768*s,1.32,2.4],[1.028*s,1.32,-2.31],ivory)
    for(let j=0;j<4;j++){
      const at=(d:number,h:number):V=>[s*(1.164-d*.053-h*.084),1.019+h*.234,d-2.23]
      const t=j*1.078
      f.face(at(t,0),at(t+.971,0),at(t+.942,1),at(t+.04,1),navy)
    }
    f.box([s*.816,1.154,-3.476],[.188,.28,2.081],ivory)
    for(let i=0;i<3;i++)f.rod([s*.957,1.046,-3.911+i*.615],[s*.957,1.283,-3.911+i*.615],.108,0xb8b4a7)
  }
  f.box([0,1.154,-2.17],[1.894,.46,.33],0xbab9af)
  f.box([0,1.211,-2.366],[.671,.489,.065],teak)
  f.box([0,1.086,-3.672],[1.192,.111,1.88],0x54473c)
}

function yacht(color:number,main:number,trim:number){
  const f=new Form()
  hull(f,color)
  f.rod([0,1.33,.54],[0,14.48,.54],.092,0xc7c7be,9,.043)
  f.rod([0,2.74,.55],[.746,2.867,-4.143],.082,0x74726d,8)
  for(const s of [-1,1]){
    f.rod([1.32*s,1,.68],[0,14.165,.54],.012,rigging,4)
    f.rod([0,8.597,.54],[s*1.198,8.59,.54],.023,0xbdbfb8,4)
    f.rod([s*1.199,8.59,.54],[s*1.37,1,.61],.009,rigging,4)
    f.rod([s*1.199,8.59,.54],[0,14.197,.54],.009,rigging,4)
  }
  f.rod([.011,1.33,5.169],[0,14.014,.54],.016,rigging)
  f.rod([0,14,.54],[0,1.125,-4.793],.016,rigging)
  const sails=[[[.082,2.91,.47],[.063,14.017,.48],[.813,3.059,-4.079]],
    [[.038,1.85,5.016],[.04,13.52,.807],[1.401,2.281,.32]]] as const
  for(const [i,[bottom,top,corner]] of sails.entries()){
    const cloth=(p:number,t:number):V=>{
      const a=between([...bottom],[...corner],p)
      const [x,y,z]=between(a,[...top],t)
      return [x+1.18*Math.sin(p*3.1415)*Math.pow(1-t,.87)*(.714+.265*Math.sin(t*4)),y-.207*Math.sin(p*Math.PI)*(1-t),z]
    }
    for(let row=0;row<12;row++){
      const shade=row===1||row===6?trim:i?ivory:main
      f.grid(12,4,(u,v)=>cloth(u,(row+v)/12),shade)
      f.line(12,u=>cloth(u,row/12),.015,i?0xadaea9:0xbab39b,4)
    }
    for(const s of [0,1])f.line(12,t=>cloth(s,t),.029,0xd5cbb3,4)
    if(!i){
      for(let n=0;n<3;n++)f.line(12,t=>cloth(.38+t*.19,.563+.024*n),.039,color,5)
    }
  }
  f.face([.01,13.95,.54],[.01,14.4,.54],[.83,14.24,.32],[.63,14.073,.33],trim)
  return f
}

function schooner(){
  const f=new Form()
  const color=0x34433d,sand=0xceba90
  for(const s of [-1,1]){
    const edge=(t:number,h:number):V=>[s*(1-Math.pow(1-h,3)*.311)*3.36*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.319),
      -1.1+4.3*h+1.17*Math.pow(2*t-1,4),-16+t*32+(h-1)*(t-.5)*5.4]
    f.grid(37,8,(u,v)=>edge(u,v),color)
    for(const v of [.799,.96,1])f.line(38,u=>edge(u,v),v===1?.098:.042,v===1?teak:sand,6)
    f.grid(37,1,(u,v)=>[edge(u,1)[0]*v,edge(u,1)[1],edge(u,1)[2]],0xb8a582)
    for(let i=0;i<16;i++){
      const t=.119+i*.049
      f.oval(edge(t,.685),[.048,.111,.111],bronze,undefined,false)
      const [x,y,z]=edge(t,1)
      f.rod([x,y,z],[x,y+.811,z],.044,teak)
    }
  }
  f.box([0,3.57,-6.33],[3.744,1.34,6.77],0xe4ddc7)
  f.box([0,4.227,-6.33],[4.128,.203,7.03],teak)
  for(const [k,z] of [-8.595,1.23,9.45].entries()){
    const h=k===1?32:27
    const top:V=[0,h,z-.931],base:V=[0,3,z]
    f.rod(base,top,.295,0x936037,12,.099)
    for(const s of [-1,1]){
      for(let i=0;i<5;i++){
        f.rod([s*3.04,3.5,z+i*.62-1.76],[0,h*.717,z-.572],.027,rigging,4)
      }
      for(let j=0;j<34;j++){
        const v=j/34
        f.rod([s*(1-v)*3.039,3.5+(h*.717-3.5)*v,z-1.76+1.18*v],[s*(1-v)*3.039,3.5+(h*.717-3.5)*v,z+.72-1.29*v],.018,0x58534b,3)
      }
    }
    f.rod(top,[0,4,z-7.44],.041,rigging,5)
    f.rod(top,[0,4,k===2?21:z+8.291],.048,rigging,5)
    for(const t of [.52,.682,.801]){
      const width=(1-t)*10+1.56
      f.rod([-width,h*t,z],[width,h*t,z],.094,teak,8)
      f.rod([-width*.947,h*t-.166,z],[width*.947,h*t-.166,z],.223,0xc3bca5,8)
      for(let j=-4;j<=4;j++)f.rod([width*j*.21-.034,h*t-.166,z],[width*j*.21+.034,h*t-.166,z],.246,0x756443)
    }
  }
  f.rod([0,3.74,12],[0,5.482,22.37],.195,0x815734,9,.079)
  return f
}

export function sailing(){
  const root=new T.Group()
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const styles=[[navy,ivory,0xbd3423],[0xf0e7da,ivory,blue],[0x35726d,0xe3d4b2,0xc38540],[ivory,0xaa392c,0x232432]]
  const sailboats=styles.map(([base,main,stripe])=>yacht(base,main,stripe).mesh(mat,'Bay sloop',false))
  const tall=schooner().mesh(mat,'The Sandpiper',false)
  root.add(tall)
  const markers=new Form()
  for(const [x,z] of [[-235,-4189],[-288,-4138],[-188,-4249],[-392,-4296],[-454,-4208],[-831,-4344],[-3238,-3998],[-3321,-4013]]){
    markers.rod([x,-.35,z],[x,.79,z],.26,0xf4e3c5,10,.22)
    markers.rod([x,.414,z],[x,.63,z],.257,0xd56b2f,10,.25)
    markers.rod([x,.79,z],[x,1.04,z],.22,0xf4ebd4,10,.056)
    markers.rod([x-.43,.09,z],[x+.43,.09,z],.195,0x303231,8)
  }
  root.add(markers.mesh(mat,'Swimming buoys',false))
  const boats=[
    [-365,-4300,1.161,1.36],[-414,-4194,2.34,.944],[-258,-4296,-.935,1.09],[-397,-4417,.34,1.46],
    [-682,-4577,1.439,1.62],[-1218,-4889,-1.669,2.41],[-743,-4274,1.397,1.431],[-303,-4818,.156,2.19],
    [-3367,-4055,-1.38,1.18],[-3640,-4122,-2.9,1.113],[-3532,-4202,1.2,1.432],[-3487,-4344,-2.19,.81],
    [-3282,-4070,1.93,.931],[-3358,-4244,.34,.747],[-3840,-4441,-.71,1.842],[-3791,-4295,-.51,1.274],
    [2778,-2851,-.167,.937],[2583,-3161,1.32,1.231],[2914,-2495,2.917,1.937],[2441,-3472,.31,1.437],
  ]
  const rand=seeded(366)
  const fleet=boats.map(([x,z,a,size],i)=>{
    const boat=sailboats[i%4].clone()
    boat.scale.setScalar(size)
    const phase=rand()*tau
    root.add(boat)
    return (t:number,x0:number,z0:number)=>{
      const dist=(x0-x)**2+(z0-z)**2
      boat.visible=dist<1850**2
      if(!boat.visible)return
      const passage=i===0?51*Math.sin(.033*t+.051):i%5===0?62*Math.sin(t*.045+phase):3.45*Math.sin(t*.16+phase)
      const px=x+Math.sin(a)*passage,pz=z+Math.cos(a)*passage
      boat.position.set(px,swell(px,pz,t),pz)
      boat.rotation.set(.016*Math.sin(t*.956+phase),a+.052*Math.sin(t*.371+phase),-.079+.054*Math.sin(t*.691+phase*.98),'YXZ')
    }
  })
  const crossing=ferrySlips(root,mat)
  function tick(time:number,x:number,z:number){
    crossing(time,x,z)
    tall.position.set(-139,swell(-139,-4288,time),-4288)
    tall.rotation.set(.006*Math.cos(time*.691),-.83,.012*Math.sin(.593*time),'YXZ')
    tall.visible=Math.abs(x+179)<1000&&Math.abs(z+4284)<1000
    for(const move of fleet)move(time,x,z)
    return root.children[2]
  }
  return {root,tick}
}
