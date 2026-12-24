import * as T from 'three'
import {Form,trim,steel,chrome,rubber,leather,tau,marker,type Finish,type Finishes} from '../workshop'
import {type V} from '../geometry'
import {makeFigure} from '../figures'
import {reach} from '../posture'
import {machineGun,scattergun} from './handheld'
import {type Weapon} from './loadout'
import {type Pilot} from './pilot'
import {smooth,angle,clamp} from './space'

// This rig exists only in Breakaway. Its mesh and four movement clips are
// shared with the street cast. No citizen receives equipment or actions.
export const rig=-8
const graphite:Finish=[0x1f2831,.2],ink:Finish=[0x101822,.27],wake:Finish=[0x126375,.21]
const blaze:Finish=[0xf26c25,.18], reflective:Finish=[0xf1dfbc,.26], buckle:Finish=[0x7e8681,.58]
const ring=(x:number,y:number,z:number,r:number,d:number,a:number):V=>[x+r*Math.sin(a),y,z+d*Math.cos(a)]

function helmet(){
  const f=new Form()
  f.oval([0,1.651,.01],[.137,.169,.15],graphite)
  f.oval([0,1.612,.043],[.129,.132,.131],ink)
  const point=(a:number,v:number,k=1):V=>[.142*Math.sin(a)*Math.cos(v)*k,1.651+.17*Math.sin(v)*k,.019+.156*Math.cos(a)*Math.cos(v)*k]
  f.grid(40,21,(a,b)=>point(a*tau,-.19+b*1.76),graphite)
  for(const s of [-1,1]){
    f.grid(6,24,(u,v)=>point(s*(.14+.197*u),v*2.4-.55,1.009),blaze)
    f.grid(6,17,(u,v)=>point(Math.PI+s*(.13+.21*u),v*1.9-.48,1.012),blaze)
    f.grid(5,16,(u,v)=>point(Math.PI+s*(.36+.045*u),v*1.7-.5,1.011),reflective)
    f.rod([s*.115,1.634,.009],[s*.151,1.634,.009],.055,rubber,19)
    f.rod([s*.151,1.634,.009],[s*.157,1.634,.009],.044,wake,19)
    f.rod([s*.157,1.634,.009],[s*.16,1.634,.009],.024,ink,14)
    f.path([[s*.119,1.6,-.011],[s*.115,1.525,.02],[s*.069,1.499,.112],[0,1.518,.141]],.025,graphite,7)
    f.box([s*.071,1.606,-.113],[.055,.024,.024],rubber,[0,-s*.53,0])
    for(let i=0;i<3;i++)f.box([s*(.052+.012*i),1.606,-.127+.0058*i],[.005,.015,.006],buckle)
  }
  f.grid(30,9,(u,v)=>point((u-.5)*2.62,-.43+v*.677-.08*Math.cos(tau*u),1.081),[0x112330,.94])
  f.line(22,u=>point((u-.5)*2.64,.24-.08*Math.cos(tau*u),1.109),.009,ink)
  f.line(22,u=>point((u-.5)*2.6,-.436-.08*Math.cos(tau*u),1.093),.004,blaze)
  f.box([0,1.588,-.135],[.091,.048,.018],trim)
  f.box([0,1.59,-.147],[.061,.011,.008],marker)
  f.oval([0,1.546,.138],[.073,.04,.037],rubber)
  for(let i=-2;i<=2;i++)f.box([i*.018,1.548,.173],[.008,.026,.005],ink)
  return f
}

function pack(){
  const f=new Form()
  f.oval([0,1.409,-.105],[.218,.123,.124],ink)
  f.box([0,1.262,-.174],[.355,.412,.163],graphite)
  f.oval([0,1.243,-.241],[.177,.227,.061],wake)
  f.box([0,1.271,-.281],[.216,.287,.037],ink)
  f.box([0,1.255,-.305],[.142,.206,.019],graphite)
  for(let j=0;j<3;j++)for(const s of [-1,1])
    f.rod([s*.056,1.332-j*.04,-.318],[0,1.298-j*.04,-.318],.008,j===2?blaze:reflective,5)
  for(const s of [-1,1]){
    f.path([[s*.154,1.031,-.229],[s*.168,1.246,-.248],[s*.129,1.451,-.229],[s*.108,1.506,-.112],[s*.133,1.493,.049],[s*.13,1.381,.149],[s*.073,1.136,.151],[s*.142,1.026,.115]],.032,rubber,7)
    f.path([[s*.125,1.048,-.269],[s*.128,1.275,-.288],[s*.116,1.413,-.263],[s*.087,1.489,-.207]],.012,blaze)
    f.path([[s*.142,1.072,-.277],[s*.147,1.277,-.291],[s*.131,1.406,-.269]],.0035,reflective)
    f.box([s*.13,1.176,-.287],[.061,.074,.022],buckle,[0,s*.21,0])
    f.box([s*.13,1.18,-.303],[.037,.043,.011],trim)
    f.box([s*.13,1.198,-.311],[.033,.011,.007],blaze)
    f.box([s*.124,1.365,.179],[.076,.071,.031],steel)
    f.box([s*.124,1.365,.193],[.054,.052,.011],trim)
    f.oval([s*.197,1.412,-.005],[.115,.105,.135],graphite)
    f.oval([s*.219,1.423,-.011],[.103,.091,.132],blaze)
    f.line(14,v=>[s*(.217+.074*Math.sin(v*Math.PI)),1.463-.064*Math.sin(v*Math.PI),-.13+.23*v],.006,reflective)
    f.rod([s*.181,1.114,-.213],[s*.181,1.366,-.213],.036,buckle,12)
    for(const h of [1.137,1.316])f.rod([s*.181,h,-.213],[s*.181,h+.036,-.213],.042,ink,12)
  }
  f.box([0,1.314,.165],[.28,.041,.039],trim)
  f.box([0,1.317,.19],[.052,.039,.02],blaze)
  f.rod([0,1.441,-.23],[0,1.462,-.23],.073,trim)
  f.rod([-.169,1.326,-.167],[-.217,1.661,-.215],.006,trim,7,.003)
  return f
}

function belt(){
  const f=new Form()
  f.grid(32,1,(u,v)=>ring(0,.945+.106*v,0,.192,.159,u*tau),rubber)
  for(let i=0;i<12;i++){
    const a=i/12*tau
    f.box(ring(0,.986,0,.184,.152,a),[.069,.111,.047],i%3===0?graphite:leather,[0,a,0])
    f.box(ring(0,1.013,0,.206,.174,a),[.063,.023,.009],buckle,[0,a,0])
  }
  for(const s of [-1,1])f.path([[s*.123,.97,.096],[s*.195,.85,.07],[s*.14,.733,-.046],[s*.084,.777,-.122],[s*.052,.966,-.101]],.023,ink,6)
  f.rod([0,.996,-.137],[0,.996,-.226],.079,graphite,22)
  f.rod([0,.996,-.203],[0,.996,-.228],.058,blaze,22)
  f.rod([0,.996,-.226],[0,.996,-.233],.036,rubber,22)
  return f
}

function launcher(){
  const f=new Form()
  const tube=(a:number,b:number,r:number,c:Finish,end=r)=>f.rod([0,0,a],[0,0,b],r,c,20,end)
  tube(-.72,.58,.063,[0x415554,.31])
  for(const s of [-1,1]){
    tube(s*.52,s*.63,.075,trim,.081)
    tube(s*.615,s*.659,.084,steel)
    tube(s*.659,s*.752,.082,graphite,.103)
    tube(s*.752,s*.761,.102,blaze)
    tube(s*.76,s*.765,.1,ink,.001)
    tube(s*.124,s*.278,.069,rubber)
    for(let i=0;i<7;i++)tube(s*(.125+i*.021),s*(.134+i*.021),.071,trim)
    tube(s*.443,s*.477,.066,blaze)
    tube(s*.418,s*.431,.065,reflective)
  }
  for(const z of [.121,.478])f.box([0,-.107,z],[.058,.156,.059],rubber,[-.16,0,0])
  f.box([0,.064,.167],[.068,.039,.31],ink)
  f.rod([0,.109,.015],[0,.109,.271],.036,ink,14)
  f.rod([0,.109,.267],[0,.109,.286],.034,[0x26485e,.93],14)
  f.box([-.058,.012,.31],[.025,.06,.122],trim)
  f.box([-.069,.012,.281],[.012,.02,.019],marker)
  for(let i=0;i<8;i++)f.box([0,.068,-.436+i*.041],[.058,.017,.015],trim)
  return f
}

function foil(){
  const wing=new Form()
  const sections=13
  const point=(t:number,v:number,bottom=false):V=>{
    const x=t*2-1,r=Math.cos(x*Math.PI*.331)
    const chamber=.5-.5*Math.cos(t*tau*sections)
    const chord=Math.sin(v*Math.PI)
    const billow=(.195+.119*chamber)*Math.pow(Math.max(0,1-v),.55)
    return [x*4.24,4.04+1.5*r+.276*chord+(bottom?-billow:billow),(.39-v)*(2.28+.56*r)-x*x*.37]
  }
  for(let i=0;i<sections;i++){
    const stripe=i===2||i===10
    const fabric=i===0||i===12||i===6?ink:stripe?reflective:i>2&&i<10?wake:blaze
    for(const bottom of [false,true]){
      wing.grid(6,12,(u,v)=>point((i+u)/sections,v,bottom),fabric)
      for(const [p,q,color]of [[.03,.09,graphite],[.79,.852,blaze],[.861,.882,reflective]] as const){
        wing.grid(6,2,(u,v)=>{
          const x=point((i+u)/sections,p+(q-p)*v,bottom)
          x[1]+=(bottom?-1:1)*.014
          return x
        },color)
      }
    }
    wing.grid(4,1,(u,v)=>point((i+u)/sections,.014,!!v),ink)
    wing.grid(11,1,(u,v)=>point(i/sections,u,!!v),graphite)
    wing.line(12,v=>point(i/sections,v,true),.008,ink)
  }
  wing.grid(11,1,(u,v)=>point(1,u,!!v),graphite)
  // Split the risers so the suspension lines converge above each wrist.
  for(const side of [-1,1])for(const leading of [false,true]){
    const anchor:V=[side*.176,.51,leading?.02:-.084]
    const handle:V=[side*.327,1.015,leading?.232:-.03]
    wing.rod(anchor,handle,.021,ink,5)
    wing.rod(handle,[handle[0],1.14,handle[2]],.016,blaze)
    for(let k=0;k<3;k++){
      const knot:V=[side*(.51+k*.31),1.703,leading?.364:-.363]
      wing.rod(handle,knot,.011,buckle,4)
      for(let n=0;n<3;n++){
        const u=.5+side*(k*2.12+n)*.079
        const v=leading?.118:.774
        wing.rod(knot,point(u,v,true),.006,n===0?blaze:ink,4)
      }
    }
  }
  return wing
}
function membranes(){
  const f=new Form()
  // Two inflated cells under each arm and a tail between the boots.
  for(const s of [-1,1]){
    const panel=(u:number,v:number):V=>{
      const r=.115+u*(.145+v*.51)
      return [s*r,.196+1.213*v+Math.sin(v*Math.PI)*.096*u,-.047+v*.068+.112*Math.sin(Math.PI*u)*Math.sin(v*Math.PI)]
    }
    for(const [a,b,c] of [[0,.38,ink],[.38,.47,reflective],[.47,.83,wake],[.83,.97,blaze],[.97,1,ink]] as const)
      f.grid(6,16,(u,v)=>panel(a+(b-a)*u,v),c)
    for(let i=1;i<=5;i++)f.line(12,v=>panel(i/6,v),.003,graphite,4)
  }
  for(const [a,b,c] of [[0,.08,ink],[.08,.22,blaze],[.22,1,wake]] as const)
    f.grid(16,5,(u,v)=>[(u-.5)*(.54-.31*v),.104+(a+(b-a)*v)*.757,-.065+.07*Math.sin(u*Math.PI)],c)
  return f
}

const vec=(p:V)=>new T.Vector3(...p)
export async function suit(palette:Finishes){
  const model=makeFigure(rig)
  await model.ready
  const skin=model.root.children.find(o=>o instanceof T.SkinnedMesh) as T.SkinnedMesh<T.BufferGeometry,T.MeshLambertMaterial>
  const {bones,boneInverses}=skin.skeleton
  skin.material.customProgramCacheKey=()=> 'pilot'
  skin.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 localBody;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalBody=position;')
    s.fragmentShader='varying vec3 localBody;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float l=dot(diffuseColor.rgb,vec3(.27,.6,.13));
      float edge=abs(localBody.x),h=localBody.y;
      vec3 panel=mix(vec3(.019,.027,.041),vec3(.031,.108,.124),step(.14,edge)*smoothstep(.45,.9,h));
      float rib=.96+.04*cos(localBody.y*1700.+localBody.x*250.);
      if(edge>.186&&h>1.03&&h<1.17)panel=vec3(.68,.155,.014);
      if(h<.21||h>1.48||edge>.5)panel=vec3(.012,.017,.021);
      diffuseColor.rgb=panel*rib*(.53+min(4.,l*6.25));
    `)
  }
  const root=new T.Group(),body=new T.Group()
  body.position.y=1
  model.root.position.y=-1
  body.add(model.root);root.add(body)
  const pieces:{mesh:T.Mesh;bone:number}[]=[]
  const attach=(form:Form,bone:number,name:string)=>{
    const mesh=form.mesh(palette.paint,name)
    mesh.matrixAutoUpdate=false
    model.root.add(mesh);pieces.push({mesh,bone})
    return mesh
  }
  attach(helmet(),5,'Visor')
  attach(pack(),3,'Rig')
  attach(belt(),0,'Harness')
  for(const s of [-1,1]){
    const cuff=new Form(),knee=new Form()
    const a=s>0?7:15
    const bindPoint=(i:number)=>new T.Vector3().setFromMatrixPosition(boneInverses[i].clone().invert())
    const p=bindPoint(a+2),q=bindPoint(a+1)
    const spot=(k:number)=>p.clone().lerp(q,k).toArray() as V
    cuff.rod(spot(.042),spot(.59),.054,graphite,10,.067)
    cuff.rod(spot(.16),spot(.29),.059,blaze,10,.061)
    cuff.oval(spot(.38),[.058,.064,.066],ink)
    cuff.oval(spot(-.141),[.063,.061,.064],rubber)
    attach(cuff,a+1,'Gauntlet')
    const leg=bindPoint(a+4),boot=bindPoint(a+5)
    const shin=(k:number)=>leg.clone().lerp(boot,k).toArray() as V
    knee.rod(shin(.03),shin(.145),.091,trim,10,.094)
    knee.rod(shin(.289),shin(.355),.087,ink,10,.085)
    knee.oval([leg.x,leg.y-.062,leg.z+.062],[.081,.11,.053],graphite)
    knee.box([leg.x,leg.y-.066,leg.z+.115],[.071,.012,.006],blaze)
    attach(knee,a+4,'Knee shell')
  }
  const equipment={
    rocket:launcher().mesh(palette.paint,'Rocket tube'),
    machine:machineGun().mesh(palette.paint,'Machine gun'),
    scatter:scattergun().mesh(palette.paint,'Scattergun'),
  }
  const tips={rocket:.765,machine:.84,scatter:.685}
  let equipped:Weapon='rocket',reload=0
  let weapon=equipment.rocket
  for(const mesh of Object.values(equipment)){
    mesh.visible=mesh===weapon
    model.root.add(mesh)
  }
  function equip(next:Weapon,remaining:number){
    if(equipped!==next){
      equipment[next].position.copy(weapon.position)
      equipment[next].quaternion.copy(weapon.quaternion)
      weapon.visible=false
      equipped=next
      weapon=equipment[next]
    }
    reload=remaining
  }
  const sail=foil().mesh(palette.paint,'Parafoil')
  body.add(sail)
  const wings=membranes().mesh(palette.paint,'Wings')
  model.root.add(wings)
  let open=0,spread=0
  const pitchPivot=new T.Matrix4(),pitchDelta=new T.Matrix4(),pose=new T.Vector3()
  const left=new T.Vector3(),right=new T.Vector3()
  const hand=new T.Vector3(),goal=new T.Vector3()
  function animate(p:Pilot,time:number,dt:number,kick:number,gun?:number){
    const slip=p.mode==='suit',canopy=p.mode==='chute',sling=p.mode==='hook'
    open=smooth(open,canopy?1:0,canopy?9:16,dt)
    spread=smooth(spread,slip?1:0,slip?12:18,dt)
    root.position.copy(p.p)
    const bearing=gun===undefined?p.facing:gun
    root.rotation.y=bearing
    body.position.y=1-p.landing*.21
    body.rotation.set(p.incline,0,p.bank,'ZXY')
    model.step(p.moving>.161?p.phase:time,p.moving>.161,p.pace>5)
    sail.visible=open>.04
    if(sail.visible){
      sail.scale.set(Math.max(.08,open),.19+.81*open,.66+open*.34)
      sail.rotation.set(.036+.022*Math.sin(time*3.12),.047*Math.sin(time*2.34),p.bank*-.48+.035*Math.sin(time*1.91))
    }
    wings.visible=spread>.1
    if(wings.visible)wings.scale.x=.51+.49*spread
    weapon.visible=gun===undefined
    const raised=gun===undefined&&!canopy&&!slip&&!sling
    if(raised){
      const pitch=clamp(p.pitch,-.94,.95)
      const compact=equipped!=='rocket'
      const dip=Math.sin(reload*Math.PI)
      weapon.position.set(compact?-.272:-.243,(compact?1.485:1.488)+.011*Math.sin(time*3)-dip*.109,
        (compact?.109:.02)-.105*kick)
      weapon.rotation.set(-pitch-kick*.085+dip*.396,clamp(angle(p.yaw-p.facing),-.6,.6)+.21*dip-(compact?.051:0),-.065+.81*dip,'YXZ')
      weapon.updateMatrix()
      left.set(0,-.092-.13*dip,.449-.206*dip).applyMatrix4(weapon.matrix)
      right.set(0,-.095,.099).applyMatrix4(weapon.matrix)
      left.x+=.059
      // The elbow pole is a direction in rig space. Keep both elbows
      // under the barrel and clear of the stock as the muzzle elevates.
      reach(bones,7,true,left,goal.set(.33,-.83,.18))
      reach(bones,15,true,right,goal.set(-.51,-.91,-.18))
    }else{
      weapon.position.set(-.19,1.217,-.306)
      weapon.rotation.set(-1.49,.02,-.265,'ZXY')
      for(const s of [-1,1]){
        const idx=s===1?7:15
        if(slip)hand.set(s*.747,1.414+.046*Math.sin(2*time+s),.047)
        else if(canopy)hand.set(s*.326,1.92,.17)
        else if(gun!==undefined)hand.set(s*.205,1.179,.33)
        else if(sling&&s===1)hand.set(.206,1.535,.661)
        else hand.set(s*.22,1.36,.464)
        reach(bones,idx,true,hand,goal.set(s*.61,slip?1.6:1.24,-.113))
      }
    }
    if(p.airborne){
      for(const s of [-1,1]){
        if(slip)hand.set(s*.272,.128,-.066)
        else hand.set(s*.177,.176+(s>0?.096:0),canopy?.25:-.147)
        reach(bones,s===1?10:18,false,hand,goal.set(s*.16,.37,.73))
      }
    }
    if(p.incline>.28){
      pose.setFromMatrixPosition(bones[5].matrixWorld)
      pitchPivot.makeRotationX(-Math.min(1,p.incline*.62))
      pitchPivot.setPosition(pose)
      pitchDelta.makeTranslation(-pose.x,-pose.y,-pose.z)
      bones[5].matrixWorld.premultiply(pitchPivot.multiply(pitchDelta))
    }
    for(const {mesh,bone} of pieces){
      mesh.matrix.multiplyMatrices(bones[bone].matrixWorld,boneInverses[bone])
      mesh.matrixWorldNeedsUpdate=true
    }
  }
  function muzzle(){
    return weapon.localToWorld(vec([0,0,tips[equipped]]))
  }
  function dispose(){
    for(const {mesh} of pieces)mesh.geometry.dispose()
    for(const obj of [sail,wings,...Object.values(equipment)])obj.geometry.dispose()
    model.dispose();root.removeFromParent()
  }
  function wrist(out:T.Vector3){
    return model.root.localToWorld(out.setFromMatrixPosition(bones[9].matrixWorld))
  }
  function tip(sign:number){
    return model.root.localToWorld(new T.Vector3(sign*.748,1.39,.055))
  }
  return {root,animate,muzzle,wrist,tip,equip,dispose,get handheld(){return equipped!=='rocket'}}
}
