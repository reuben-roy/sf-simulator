import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {RoomKit,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import type {V} from './geometry'

export function piano(k:RoomKit,x:number,z:number,angle:number,grand=true){
  const base=new T.Group()
  base.rotation.y=angle
  base.position.set(x,0,z)
  k.static.add(base)
  const mid=(xx:number,y:number,zz:number):V=>[x+Math.cos(angle)*xx+Math.sin(angle)*zz,y,z+Math.cos(angle)*zz-Math.sin(angle)*xx]
  const wood=k.finish(0x151418,undefined,[1,1],.22)
  const black=k.finish(0x100f11,undefined,[1,1],.248)
  const ivory=k.finish(0xfff7df,undefined,[1,1],.31)
  const dark=0x17161a,brass=0xceab6d
  const gold=new Form(),timber=new Form()
  const ll=(a:V,b:V,r=.013,c=brass)=>gold.rod(a,b,r,c,10)
  const d=grand?1.674:.513
  k.box([0,.661,-.172],[1.482,.106,.538],wood,.013,0,base)
  k.box([0,.787,-.268],[1.42,.066,.072],wood,.009,0,base)
  k.box([0,.726,-.176],[1.349,.012,.048],0x6b211a,.002,0,base)
  k.shade([0,.002,-d*.449],2.576,d*1.72,.71,base)
  for(const s of [-1,1]){
    k.box([s*.68,.726,-.073],[.094,.112,.294],wood,.017,0,base)
    k.box([s*.723,.764,-.124],[.054,.214,.459],wood,.024,0,base)
    k.box([s*.719,.884,-.34],[.072,.251,.217],wood,.011,0,base)
    ll([s*.728,.802,-.329],[s*.728,.802,.028],.003)
    const a=s*.623
    timber.rod([a,.104,-.028],[a,.648,-.028],.026,dark,9,.061)
    ll([a,.052,-.028],[a,.145,-.028],.031)
    gold.oval([a,.052,-.028],[.048,.035,.046],brass)
    timber.rod([a-.04,.038,-.028],[a+.04,.038,-.028],.025,dark)
    k.shade([a,.002,-.028],.32,.29,.92,base)
    timber.rod([s*.09,.18,-.3],[s*.09,.642,-.3],.019,dark)
    ll([s*.091,.19,-.261],[s*.091,.632,-.261],.0098)
  }
  k.box([0,.161,-.295],[.261,.082,.109],wood,.012,0,base)
  for(let i=-1;i<=1;i++){
    ll([i*.058,.119,-.29],[i*.058,.073,-.134],.013)
    gold.oval([i*.058,.066,-.124],[.021,.011,.037],brass)
    ll([i*.048,.123,-.286],[i*.048,.65,-.286],.0067)
  }
  if(grand){
    // The tail narrows around the high strings. Sample the rim and use the
    // same curve for the lid, the soundboard and the gilt piping.
    const shape=new T.Shape()
    shape.moveTo(-.744,.25)
    shape.lineTo(-.744,1.443)
    shape.bezierCurveTo(-.744,1.794,-.076,1.897,.068,1.543)
    shape.bezierCurveTo(.284,.99,.703,1.37,.744,.722)
    shape.lineTo(.744,.25);shape.closePath()
    const cut=shape.getPoints(38)
    const half=new Form()
    for(let i=1;i<cut.length;i++){
      const a=cut[i-1],b=cut[i]
      half.face([a.x,.61,-a.y],[a.x,.931,-a.y],[b.x,.931,-b.y],[b.x,.61,-b.y],dark)
      ll([a.x,.914,-a.y],[b.x,.914,-b.y],.0026)
    }
    k.mesh(half,k.porcelainPaint,base)
    function board(h:number,color:T.Material,tilt=false){
      const geo=k.own(new T.ExtrudeGeometry(shape,{depth:.022,bevelSegments:2,bevelSize:.006,bevelThickness:.004,curveSegments:32}))
      const lid=new T.Mesh(geo,color)
      lid.rotation.x=-quarter
      const pivot=new T.Group()
      if(tilt){
        lid.position.x=.744
        pivot.position.x=-.744
        pivot.rotation.z=.53
      }
      pivot.position.y=h
      base.add(pivot)
      pivot.add(lid)
      lid.castShadow=lid.receiveShadow=true
    }
    board(.607,wood)
    board(.789,k.finish(0xbd8641,'oak',[.52,.51]))
    board(.941,wood,true)
    for(let i=0;i<6;i++){
      const a=-.632+i*.23
      const b=1.009+.567*Math.sqrt(1-i/6)
      ll([a,.867,-.279],[a-.061,.867,-b],.016)
      for(let j=0;j<13;j++){
        const u=a+j*.017
        ll([u,.836,-.328],[u-.106,.836,-b],.0019,0xe5ac58)
        ll([u,.819,-.29],[u,.879,-.29],.003,0xc9c2b7)
      }
    }
    ll([.561,.868,-.438],[.305,1.54,-.539],.016)
    timber.rod([-.435,.092,-1.461],[-.435,.661,-1.461],.031,dark,7,.069)
    ll([-.435,.039,-1.461],[-.435,.148,-1.461],.037)
    k.shade([-.435,.004,-1.46],.34,.36,.89,base)
  }else{
    k.box([0,.614,-.425],[1.487,1.182,.312],wood,.014,0,base)
    k.box([0,1.231,-.403],[1.526,.053,.388],wood,.011,0,base)
    for(const v of [.151,.547,1.143])ll([-.707,v,-.258],[.707,v,-.258],.004)
    for(const s of [-1,1])timber.box([s*.656,.113,-.252],[.089,.128,.548],dark)
  }
  // Each group uses one draw call. The individual keys remain pickable.
  const white=.0236
  const keys:{mesh:T.InstancedMesh;index:number;x:number;y:number;z:number;prev:number}[]=[]
  const ivorySet=new T.InstancedMesh(k.own(new RoundedBoxGeometry(white-.0009,.032,.169,1,.0014)),ivory,52)
  const ebonySet=new T.InstancedMesh(k.own(new RoundedBoxGeometry(.0128,.029,.105,1,.0011)),black,36)
  const whiteNotes:number[]=[],blackNotes:number[]=[]
  for(const mesh of [ivorySet,ebonySet]){
    mesh.castShadow=mesh.receiveShadow=true
    k.disposal.push(()=>mesh.dispose())
    base.add(mesh)
  }
  for(let i=0;i<52;i++){
    const xx=(i-25.5)*white
    whiteNotes.push(keys.length)
    keys.push({mesh:ivorySet,index:i,x:xx,y:.721,z:-.0775,prev:-1})
    if(![2,6].includes((i+5)%7)&&i<51){
      blackNotes.push(keys.length)
      keys.push({mesh:ebonySet,index:blackNotes.length-1,x:xx+.5*white,y:.75,z:-.1095,prev:-1})
    }
  }
  k.pad.keys=ray=>{
    const hit=ray.intersectObjects([ebonySet,ivorySet],false)[0]
    if(!hit||hit.instanceId===undefined)return
    return (hit.object===ebonySet?blackNotes:whiteNotes)[hit.instanceId]-39
  }
  k.box([0,.819,-.219],[1.339,.148,.071],wood,.007,0,base)
  ll([-.676,.773,-.182],[.676,.773,-.182],.0027)
  for(const s of [-1,1])ll([s*.244,.862,-.298],[s*.244,1.03,-.305],.009)
  k.box([0,.957,grand?-.243:-.183],[.734,.028,.156],wood,.006,0,base)
  k.box([0,1.118,grand?-.327:-.201],[.659,.36,.046],wood,.009,0,base).rotation.x=-.236
  k.decal([0,.825,-.181],.318,.046,c=>{
    c.font='bold 49px Georgia';c.textAlign='center';c.fillStyle='#f7c679';c.fillText('H A L S T E D',256,52)
  },[0,0,0],base,512,76)
  for(const s of [-1,1])k.decal([s*.112,1.122,grand?-.282:-.159],.224,.301,c=>{
    c.fillStyle='#fff7dd'
    c.fillRect(0,0,392,512)
    c.fillStyle='#322c26'
    c.textAlign='center';c.font='italic 24px Georgia'
    c.fillText(s===-1?(k.world.lead===15?'Last chorus':'Air for two hands'):'II',199,45)
    for(let j=0;j<9;j++){
      const y=j*47+80
      for(let l=0;l<5;l++)c.fillRect(21,y+l*4,350,.9)
      for(let i=0;i<15;i++){
        const x=33+i*22.5,dy=Math.round(8+Math.sin(i*.59+j*2)*7)
        c.beginPath();c.ellipse(x,y+dy,4.5,3.5,-.4,0,tau);c.fill()
        c.fillRect(x+3,y+dy-18,1.7,17)
      }
    }
  },[-.226,-.068*s,.019*s],base,392,512)
  k.box([0,.487,.533],[.754,.111,.401],k.finish(0x513425,'rug',[1,.75]),.048,0,base)
  k.box([0,.391,.532],[.728,.095,.37],wood,.017,0,base)
  k.shade([0,.002,.533],1.38,.8,.59,base)
  for(const s of [-1,1])for(const t of [-1,1]){
    timber.rod([s*.335,.029,.53+t*.167],[s*.301,.375,.53+t*.139],.024,dark,7,.038)
    ll([s*.335,0,.53+t*.167],[s*.335,.062,.53+t*.167],.028)
  }
  k.mesh(gold,k.detail,base)
  k.mesh(timber,k.porcelainPaint,base)
  const strikeTime=keys.map(()=>-1)
  let t=0
  const m=new T.Matrix4()
  k.trigger.keys=n=>{strikeTime[n+39]=t}
  k.animation.push(now=>{
    t=now
    for(let j=0;j<keys.length;j++){
      const age=now-strikeTime[j]
      const f=age<.11?1:Math.max(0,1-(age-.11)*12)
      const key=keys[j]
      if(f===key.prev)continue
      key.prev=f
      m.makeRotationX(.067*f)
      m.setPosition(key.x,key.y-f*.006,key.z)
      key.mesh.setMatrixAt(key.index,m)
      key.mesh.instanceMatrix.needsUpdate=true
    }
  })
  const [ax,,az]=mid(0,0,-d*.48)
  const [u,,v]=mid(0,0,.534)
  k.block(ax,az,1.49,d+.187,angle)
  k.block(u,v,.75,.402,angle)
  k.mark('piano',mid(.039,.818,-.108),'Play piano',['@keys'],mid(.052,1.259,.536))
}
