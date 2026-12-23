import * as T from 'three'
import {RoomKit,pi,quarter} from './room-kit'
import {Form,tau} from './workshop'
import {bassHands} from './hands'
import {bassSteps} from './tape'
import type {V} from './geometry'

export function bass(k:RoomKit,x:number,z:number,yaw=0){
  const amp=new T.Group(),joint=new T.Group(),guitar=new T.Group()
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const pos=(u:number,y:number,v:number):V=>[x+cs*u+sn*v,y,z+cs*v-sn*u]
  amp.rotation.y=yaw
  amp.position.set(x,0,z)
  k.static.add(amp)
  k.scene.add(joint)
  joint.add(guitar)
  guitar.position.y=-.582
  const tolex=k.finish(0x231f1b,'cloth',[1.56,1.37])
  const maple=k.finish(0xffdd93,'oak',[.52,1.14])
  const velvet=k.finish(0x5b3322,'oak',[.173,.512])
  const red=k.finish(0xa81c20,undefined,[1,1],.194)
  const nickel=k.own(new T.MeshStandardMaterial({color:0xb9b6ac,metalness:.74,roughness:.211}))
  const steel=new Form(),black=new Form(),cab=new Form(),teeth=new Form()
  k.box([0,.272,-.267],[.563,.528,.337],tolex,.03,0,amp)
  k.box([0,.241,-.092],[.523,.407,.011],k.finish(0x646254,'twill',[2,1]),.01,0,amp)
  k.box([0,.483,-.098],[.497,.058,.024],nickel,.004,0,amp)
  for(let i=0;i<7;i++){
    const a=i*.051-.121
    cab.rod([a,.483,-.092],[a,.483,-.071],.015,0x131517,12)
    teeth.box([a,.49,-.069],[.002,.009,.003],0xfcf4e9,[0,0,.1*i-.37])
  }
  teeth.rod([-.218,.484,-.087],[-.218,.484,-.068],.009,0xf03c18,10)
  for(const s of [-1,1]){
    cab.box([s*.214,.031,-.226],[.05,.044,.26],0x171511)
    teeth.box([s*.257,.238,-.08],[.003,.382,.003],0xb7b4a6)
    teeth.box([0,.238+s*.191,-.08],[.515,.003,.003],0xb7b4a6)
    cab.path([[s*.238,.025,-.21],[s*.112,.162,.064],[s*.186,.04,.195]],.012,0x21201e,8)
    cab.path([[s*.098,.151,-.018],[s*.103,.108,.147],[s*.108,.15,.152]],.014,0x323132,8)
  }
  cab.rod([0,.052,-.054],[0,.89,-.066],.016,0x22201d,10)
  cab.line(17,t=>[Math.cos(t*pi)*.055,.893+Math.sin(t*pi)*.036,-.041+.071*Math.cos(t*tau)],.009,0x232323)
  cab.path([[-.186,.484,-.068],[-.187,.488,-.016],[-.284,.201,.014],[-.38,.027,.114],[-.376,.012,.334],[-.312,.009,.444],[-.191,.01,.391],[-.186,.008,.273],[-.244,.011,.217],[-.32,.01,.327],[-.267,.009,.526],[-.147,.009,.54]],.005,0x15161a,8)
  teeth.rod([-.186,.484,-.102],[-.186,.484,-.014],.009,0x958a6d,10)
  k.mesh(cab,k.bare,amp)
  k.mesh(teeth,k.detail,amp)
  k.shade([0,.003,-.129],1.029,.825,.88,amp)
  const contour=(shape:T.Shape,mat:T.Material,depth:number,d:number,bevel=.005)=>{
    const mesh=new T.Mesh(k.own(new T.ExtrudeGeometry(shape,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:28})),mat)
    mesh.position.z=d
    mesh.castShadow=mesh.receiveShadow=true
    guitar.add(mesh)
  }
  const outline=new T.Shape()
  outline.moveTo(-.018,0)
  outline.bezierCurveTo(-.184,.007,-.201,.132,-.131,.232)
  outline.bezierCurveTo(-.068,.316,-.204,.344,-.068,.504)
  outline.bezierCurveTo(-.032,.538,-.061,.461,-.042,.412)
  outline.bezierCurveTo(-.029,.381,.016,.389,.036,.392)
  outline.bezierCurveTo(.027,.319,.104,.308,.114,.367)
  outline.bezierCurveTo(.127,.412,.167,.391,.122,.295)
  outline.bezierCurveTo(.094,.246,.16,.198,.166,.136)
  outline.bezierCurveTo(.184,.027,.099,.002,-.018,0)
  outline.closePath()
  contour(outline,red,.039,-.017,.009)
  const scratch=new T.Shape()
  scratch.moveTo(-.071,.17)
  scratch.bezierCurveTo(-.089,.216,-.055,.296,-.086,.352)
  scratch.bezierCurveTo(-.106,.39,-.078,.442,-.062,.476)
  scratch.bezierCurveTo(-.077,.367,-.021,.378,.023,.375)
  scratch.bezierCurveTo(.056,.277,.116,.333,.091,.247)
  scratch.bezierCurveTo(.071,.19,.137,.095,.084,.075)
  scratch.bezierCurveTo(.034,.071,.076,.147,-.071,.17)
  contour(scratch,k.finish(0xf8ead0,undefined,[1,1],.348),.002,.033,.001)
  const head=new T.Shape()
  head.moveTo(-.021,.941)
  head.lineTo(-.049,1.141)
  head.bezierCurveTo(-.069,1.205,.055,1.174,.037,1.121)
  head.bezierCurveTo(.01,1.087,.042,1.055,.016,1.014)
  head.quadraticCurveTo(.009,.993,.02,.941)
  head.closePath()
  contour(head,maple,.02,.009,.001)
  k.box([0,.649,.02],[.056,.604,.028],maple,.01,0,guitar)
  k.box([0,.653,.037],[.057,.596,.012],velvet,.003,0,guitar)
  k.box([0,.953,.047],[.045,.007,.009],0xddd3b8,.0008,0,guitar)
  k.box([0,.086,.041],[.093,.051,.021],nickel,.003,0,guitar)
  k.box([0,.173,.041],[.097,.021,.012],0x16181a,.003,0,guitar)
  for(const s of [-1,1])k.box([s*.021,.248+s*.014,.042],[.056,.022,.014],0x171819,.003,0,guitar)
  for(const y of [.096,.138,.184]){
    steel.rod([.08,y,.035],[.08,y,.054],.012,0xb7aea7,18)
    black.rod([.08,y,.053],[.08,y,.055],.01,0x1e1f1a,16)
  }
  const fret=(semitone:number)=>.089+.864*Math.pow(2,-semitone/12)
  for(let i=1;i<21;i++){
    const u=.019+.000399*i, v=fret(i)
    steel.rod([-u-.001,v,.043],[u+.001,v,.043],.001,0xd5d2c3)
    if([3,5,7,9,12,15,17,19].includes(i)){
      for(const dx of i===12?[-.011,.011]:[0])black.oval([dx,.5*(v+fret(i-1)),.043],[.0036,.0036,.0013],0xe2dabc)
    }
  }
  const plucked=[-1,-1,-1,-1]
  const strings:T.Mesh[]=[]
  for(let i=0;i<4;i++){
    const s=i-1.5
    const a=.019*s,b=.0098*s
    const y=1.004+.043*i
    steel.rod([-.036,y,.021],[-.063,y,.021],.006,0xa7a6a3,9)
    steel.oval([-.069,y,.021],[.009,.016,.004],0xf6f3e5)
    steel.rod([-.016,y,.021],[-.016,y,.045],.0087,0xc1bcb9,13)
    steel.box([a,.081,.052],[.015,.013,.013],0xb4b3ad)
    steel.rod([b,.953,.052],[-.016,y,.045],.00085,0xeaece3)
    for(const r of [-1,1])for(const v of [.176,.249+Math.sign(a)*.014])steel.oval([a+r*.004,v,.048],[.002,.002,.001],0xadaca6)
    const string=new Form()
    string.rod([a,.089,.058],[b,.953,.052],.00094-.000139*i,0xf9faf6,7)
    strings.push(k.mesh(string,k.detail,guitar))
  }
  for(const [u,v] of [[-.059,.185],[.069,.22],[-.074,.344],[.074,.301],[.068,.099]]){
    steel.oval([u,v,.037],[.0024,.0024,.001],0x857f79)
  }
  k.mesh(black,k.bare,guitar)
  k.mesh(steel,k.detail,guitar)
  k.decal([.008,1.1,.033],.104,.026,c=>{
    c.font='italic bold 91px Georgia'
    c.fillStyle='#211a16'
    c.textAlign='center';c.fillText('Rosal',256,93)
  },[0,0,quarter+.058],guitar,512,128)
  k.block(x-.117*sn,z-.117*cs,.6,.628,yaw)
  k.mark('bass',pos(0,.986,.019),'Play the red bass',['@bass'],pos(.068,1.107,1.022))
  let t=0,blend=0,stamp=0
  const hands=bassHands(k,guitar)
  k.trigger.bass=note=>{
    const string=Math.min(3,Math.floor(bassSteps[note]/5))
    plucked[string]=t
    hands.play(t,string,fret(bassSteps[note]-5*string))
  }
  const local=new T.Ray(),inverse=new T.Matrix4(),at=new T.Vector3(),p=new T.Plane(new T.Vector3(0,0,1),-.062)
  k.pad.bass=rc=>{
    inverse.copy(guitar.matrixWorld).invert()
    local.copy(rc.ray).applyMatrix4(inverse)
    if(!local.intersectPlane(p,at))return
    if(at.y>.99||at.y<.052||Math.abs(at.x)>(at.y<.357?.146:.077))return
    if(at.y<.357)return [0,3,6,7][Math.max(0,Math.min(3,Math.floor(at.x/.048+2)))]
    const note=Math.round(-12*Math.log2((at.y-.089)/.864))
    return bassSteps.reduce((best,n,i)=>Math.abs(n-note)<Math.abs(bassSteps[best]-note)?i:best,0)
  }
  k.animation.push(now=>{
    const dt=Math.max(0,now-stamp)
    stamp=t=now
    const play=k.performing==='bass'
    blend+=(Number(play)-blend)*(1-Math.exp(-dt*8))
    const narrow=window.innerHeight>window.innerWidth
    hands.update(t,dt,play&&blend>.44)
    joint.rotation.set(-.108+.271*blend,yaw-.074*blend,.128+blend*(narrow?.461:1.023),'YXZ')
    joint.position.set(...pos(-.024*blend,.706+.236*blend,.029+.095*blend))
    for(let j=0;j<strings.length;j++){
      const delta=t-plucked[j]
      strings[j].position.x=Math.sin(153*delta)*.004*Math.exp(-19*delta)
      strings[j].scale.x=1+.112*Math.exp(-21*delta)
    }
  })
}
