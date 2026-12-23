// Howard's home movie. This model is rendered into the frame strip offline.
import * as T from 'three'
import {Form,chrome,steel,leather,trim,marker,bulb,tau,stop,type Finish,type Finishes} from '../src/workshop'
import {glove} from '../src/grip'
import {reach} from '../src/posture'
import {makeFigure} from '../src/figures'
import type {V} from '../src/geometry'

const scarlet:Finish=[0x93261e,.74], lacquer:Finish=[0xc13b20,.755]
const silver:Finish=[0xb2a998,.95],brass:Finish=[0xe2b767,.81]
const paint:Finish=[0x232325,.68],cream:Finish=[0xf3e2be,.281]

function wheel(front:boolean,palette:Finishes){
  const form=new Form()
  const w=front?.063:.072,r=front?.339:.327
  const point=(t:number,a:number,x:number):V=>[x,a*Math.cos(t*tau),a*Math.sin(t*tau)]
  form.grid(72,24,(u,v)=>point(u,r-.048+.048*Math.cos(tau*v),w*Math.sin(tau*v)),[0x1b1a1b,-.06])
  for(const a of [-.47,.47])form.line(64,t=>point(t,r-.004,a*w),.0036,0x121313,6)
  for(let i=0;i<53;i++){
    const a=i/53
    for(const s of [-1,1])form.line(5,t=>point(a+.006*t,r-.046+.046*Math.cos(1.44*t),s*w*Math.sin(1.44*t)),.00117,0x252320,4)
  }
  for(const s of [-1,1]){
    form.line(64,t=>point(t,r-.084,s*.041),.012,chrome,10)
    form.line(64,t=>point(t,r-.063,s*w*.965),.0029,cream,6)
    form.grid(64,1,(u,v)=>point(u,r-.091,s*v*.042),steel)
    for(let j=0;j<19;j++){
      for(const i of [-1,1])form.rod(point((j+.25*i)/19,r-.093,s*.023),point((j+2*i)/19,.073,s*.051),.0022,chrome,4)
    }
    form.grid(48,2,(u,v)=>point(u,.081*v,s*.055),steel)
    if(front){
      form.grid(52,1,(u,v)=>point(u,.058+.067*v,s*.06),silver)
      for(let j=0;j<28;j++)form.rod(point(j/28,.113,s*.062),point(j/28,.113,s*.065),.0033,trim,5)
    }
    form.rod([s*.049,0,0],[s*.078,0,0],.034,chrome,18)
    for(let j=0;j<8;j++)form.rod(point(j/8,.043,s*.055),point(j/8,.043,s*.069),.008,paint,6)
  }
  form.rod([-.049,0,0],[.049,0,0],.081,steel,24)
  const mesh=form.mesh(palette.paint,'Wire wheel')
  mesh.position.set(0,r,front?.713:-.661)
  return mesh
}

function engine(f:Form){
  f.box([0,.367,-.041],[.372,.214,.374],paint)
  for(const s of [-1,1]){
    for(const [h,z,r] of [[.371,-.097,.093],[.38,.068,.118]]){
      f.rod([s*.128,h,z],[s*.19,h,z],r,steel,24)
      f.rod([s*.191,h,z],[s*.211,h,z],r*.91,chrome,24,r*.831)
      f.rod([s*.209,h,z],[s*.212,h,z],.057,paint,26)
      f.rod([s*.212,h,z],[s*.216,h,z],.034,silver,26)
      for(let j=0;j<7;j++){
        const x=h+.931*r*Math.cos(tau*j/7),y=z+.931*r*Math.sin(tau*j/7)
        f.rod([s*.19,x,y],[s*.198,x,y],.0052,steel,6)
      }
    }
    f.box([s*.092,.551,.102],[.173,.21,.169],0x3e4141,[.162,0,0])
    for(let i=0;i<12;i++){
      f.box([s*.089,.47+i*.016,.092+i*.0024],[.191,.0048,.187],i%2?0x676965:silver,[.069,0,0])
    }
    f.rod([s*.025,.65,.075],[s*.166,.65,.075],.045,chrome,16)
    f.rod([s*.028,.666,.137],[s*.171,.666,.137],.039,steel,16)
    f.path([[s*.121,.582,.173],[s*.116,.563,.296],[s*.11,.532,.326],[s*.111,.431,.344],[s*.146,.293,.288],[s*.178,.246,.206],[s*.201,.209,.118],[s*.216,.201,-.23]],.027,chrome,12)
    f.path([[s*.216,.201,-.23],[s*.214,.224,-.369],[s*.193,.267,-.82]],.048,silver,14,.065)
    f.rod([s*.193,.266,-.817],[s*.193,.272,-.872],.049,trim,18,.043)
    for(let i=0;i<4;i++){
      f.rod([s*.249,.24+i*.009,-.485],[s*.244,.255+i*.009,-.727],.003,chrome,5)
    }
    f.rod([s*.103,.282,-.138],[s*.288,.282,-.138],.021,trim,10)
    f.rod([s*.217,.282,-.138],[s*.286,.282,-.138],.024,0x191919,10)
  }
}

function buildTank(f:Form){
  const tank=(u:number,v:number,off=0):V=>{
    const z=-.163+.601*v,y=.792+v*.027
    const t=Math.pow(Math.sin(v*Math.PI),.449)
    const r=.177*t*(.743+.348*v)+off
    return [r*Math.cos(tau*u),y+(.151*t+off)*Math.sin(tau*u),z]
  }
  f.grid(44,28,(u,v)=>tank(u,v),lacquer)
  f.rod([0,.923,.179],[0,.966,.179],.041,chrome,28,.036)
  for(const s of [-1,1]){
    const u=s>0?.001:.499
    f.grid(40,4,(a,b)=>tank(u+s*(.042*a-.021),.034+b*.919,.002),scarlet)
    for(const d of [-1,1]){
      f.line(30,t=>tank(u+d*.032,.056+.87*t,.0028),.0026,cream,4)
      f.line(30,t=>tank(u+d*.039,.053+.87*t,.0028),.0013,brass,4)
    }
    const badge=tank(u,.642,.0029)
    f.oval(badge,[.006,.034,.073],0x342219)
    f.rod([badge[0],badge[1],badge[2]],[badge[0]+s*.012,badge[1],badge[2]],.029,brass,22)
    f.path([[badge[0],badge[1],badge[2]],[badge[0]+s*.011,badge[1]+.019,badge[2]-.103]],.0047,cream,7,.001)
  }
}

export function roadster(palette:Finishes) {
  const chassis=new T.Group(),f=new Form()
  const wheelA=wheel(false,palette),wheelB=wheel(true,palette)
  chassis.add(wheelA,wheelB)
  buildTank(f)
  engine(f)
  for(const s of [-1,1]){
    f.path([[s*.085,.813,.348],[s*.131,.418,.267],[s*.122,.204,.104],[s*.118,.206,-.259],[s*.115,.699,-.291],[s*.064,.836,.347]],.023,paint,9)
    f.rod([s*.109,.363,-.13],[s*.106,.327,-.718],.028,steel,10)
    f.rod([s*.078,.708,-.29],[s*.133,.73,-.875],.02,paint,8)
    f.rod([s*.112,.343,-.657],[s*.135,.681,-.482],.02,chrome,10)
    f.line(89,t=>[s*.135+.027*Math.cos(11*t*tau),.355+.282*t,.026*Math.sin(11*t*tau)-.662+.155*t],.005,chrome,6)
    f.rod([s*.132,.634,-.52],[s*.134,.718,-.479],.035,steel,10)
    f.box([s*.118,.577,-.278],[.054,.196,.258],scarlet,[-.12,0,0])
    f.oval([s*.153,.584,-.284],[.008,.021,.068],silver)
    f.rod([s*.091,.339,.712],[s*.079,.729,.543],.025,steel,18)
    f.rod([s*.084,.634,.586],[s*.078,.997,.422],.017,chrome,16)
    f.rod([s*.085,.752,.534],[s*.077,.923,.449],.031,trim,14)
    for(let j=0;j<12;j++)f.rod([s*.085,.641+.012*j,.583-.0052*j],[s*.085,.649+.012*j,.58-.0052*j],.031,0x232221,14)
    f.rod([s*.089,.518,.639],[s*.052,.777,.463],.008,steel)
    f.rod([s*.02,.971,.422],[s*.095,.991,.406],.018,chrome)
    f.path([[0,1.038,.39],[s*.14,1.058,.371],[s*.237,1.109,.363],[s*.377,1.115,.317]],.013,chrome,12)
    f.rod([s*.229,1.11,.37],[s*.372,1.115,.31],.022,trim,16)
    f.path([[s*.234,1.11,.365],[s*.216,1.174,.352],[s*.316,1.266,.338]],.005,steel)
    f.oval([s*.336,1.271,.342],[.061,.059,.017],chrome,[.195,-s*.19,0])
    f.rod([s*.127,.908,.498],[s*.204,.907,.499],.009,chrome)
    f.oval([s*.193,.909,.511],[.035,.037,.041],marker)
    f.rod([s*.087,.705,-.832],[s*.185,.711,-.826],.011,steel)
    f.oval([s*.185,.711,-.844],[.034,.032,.041],marker)
    f.line(17,t=>[s*.241*(1-t),1.124-.441*t,.4+.098*Math.sin(t*Math.PI)],.0042,trim)
    f.rod([s*.046,.975,.411],[s*.047,1.051,.384],.051,trim,20)
    f.rod([s*.046,1.037,.388],[s*.047,1.049,.383],.052,chrome,20)
    f.rod([s*.046,1.048,.385],[s*.047,1.058,.381],.046,0x1d2423,20)
  }
  // Hand-stitched saddle with piping and a passenger strap.
  for(let i=0;i<23;i++){
    const v=i/22,h=.792+.049*Math.sin(v*2.46),r=.133+.034*Math.sin(v*2.87)
    f.oval([0,h,-.134-v*.732],[r,.054,.038],i===13?0x52352a:leather)
  }
  for(const s of [-1,1])f.line(21,v=>[s*(.13+.031*Math.sin(v*2.87)),.748+.047*Math.sin(v*2.46),-.134-v*.734],.006,silver,6)
  for(const d of [-1,1]){
    const y=d===-1?.334:.338,z=d===-1?-.656:.714
    const radius=d===1?.377:.381
    f.grid(48,6,(u,v)=>{
      const a=(u-.57)*1.753*d
      const r=radius+.015*Math.sin(v*Math.PI)
      return [(v-.5)*.154,y+r*Math.cos(a),z+r*Math.sin(a)]
    },chrome)
  }
  f.oval([0,.914,.509],[.118,.118,.091],paint)
  f.rod([0,.914,.534],[0,.914,.609],.116,chrome,38,.105)
  f.oval([0,.914,.606],[.097,.096,.023],bulb)
  f.box([0,.752,-.887],[.164,.081,.076],stop)
  f.box([0,.637,-.946],[.211,.115,.017],cream,[.23,0,0])
  chassis.add(f.mesh(palette.paint,'Parallel twin'))
  const june=makeFigure(26)
  june.root.position.set(0,.318,-.306)
  chassis.add(june.root)
  const helmet=new Form()
  helmet.grid(48,24,(u,v)=>{
    const a=tau*u,limit=1.41+.741*(1-Math.max(0,Math.cos(a))**3)
    return [.134*Math.sin(a)*Math.sin(v*limit),.158*Math.cos(v*limit),.152*Math.cos(a)*Math.sin(v*limit)]
  },cream)
  for(const s of [-1,1]){
    helmet.oval([s*.098,-.022,0],[.031,.094,.093],trim)
    helmet.oval([s*.105,-.009,0],[.031,.084,.089],cream)
    helmet.rod([s*.093,-.024,.089],[s*.049,-.151,.079],.011,trim)
    const gauntlet=glove(s,true)
    gauntlet.rod([s*.009,0,-.068],[s*.028,.006,-.16],.034,[0x3d302a,-.173],15,.046)
    gauntlet.rod([s*.01,.001,-.073],[s*.015,.003,-.099],.038,leather,16,.039)
    const worn=gauntlet.mesh(palette.paint,'Riding gloves')
    worn.position.set(s*.31,1.114,.34)
    worn.rotation.y=.14*s
    chassis.add(worn)
    helmet.line(24,t=>[.021*s,.155*Math.cos(t*3.41-2.117),.152*Math.sin(t*3.41-2.117)],.0051,scarlet)
  }
  helmet.oval([0,.036,.109],[.126,.013,.128],scarlet)
  const hat=helmet.mesh(palette.paint,'Open-face helmet')
  chassis.add(hat)
  const fringes=[-1,1].map(s=>{
    const tassels=new Form()
    for(let j=0;j<19;j++){
      const l=.103+.022*Math.sin(j*3.714)
      const u=-.097+.011*j
      tassels.path([[0,0,u],[s*.006,-l*.496,u-.012],[s*(.008+.013*Math.sin(j*2.47)),-l,u-.054-.023*Math.sin(j*4.17)]],.0028,j%2?0x885438:0x56361f,4,.0016)
    }
    const mesh=tassels.mesh(palette.paint,'Jacket fringe')
    chassis.add(mesh)
    return mesh
  })
  const ready=june.ready.then(()=>{
    const body=june.root.children[0] as T.SkinnedMesh
    const original=body.material as T.MeshLambertMaterial
    const assemble=original.onBeforeCompile
    original.onBeforeCompile=function(shader,r){
      assemble.call(this,shader,r)
      shader.uniforms.style.value.x=0
      shader.uniforms.coat.value.setHex(0x693b23)
      shader.uniforms.shadeHair.value.setHex(0x2a1b13)
    }
  })
  function pose(t:number,dist:number,look:number){
    wheelA.rotation.x=dist/.327
    wheelB.rotation.x=dist/.339
    june.sit(true,0,-.947,t*.572)
    const body=june.root.children[0] as T.SkinnedMesh
    const bones=body.skeleton.bones
    for(const s of [-1,1]){
      const shoulder=s>0?7:15
      const wrist=new T.Vector3(.302*s,1.12,.26).sub(june.root.position)
      const ankle=new T.Vector3(.245*s,.367,-.217).sub(june.root.position)
      reach(bones,shoulder,true,wrist,new T.Vector3(s*.67,-.93,-.31))
      bones[shoulder+2].matrixWorld.scale(new T.Vector3(.27,.27,.27))
      reach(bones,shoulder+3,false,ankle,new T.Vector3(s*.28,.1,1))
    }
    const h=bones[5].matrixWorld
    const face=new T.Vector3().setFromMatrixPosition(h)
    const turn=new T.Matrix4().makeRotationY(look)
    h.premultiply(turn).setPosition(face)
    hat.rotation.set(-.047,look,-.029,'YXZ')
    hat.position.copy(face).add(june.root.position).add(new T.Vector3(.028*Math.sin(look),.113,.029*Math.cos(look)))
    for(const [i,index] of [15,7].entries()){
      const arm=new T.Vector3().setFromMatrixPosition(bones[index].matrixWorld).lerp(new T.Vector3().setFromMatrixPosition(bones[index+1].matrixWorld),.524)
      fringes[i].position.copy(arm).add(june.root.position)
      fringes[i].position.x+=(i?1:-1)*.042
      fringes[i].rotation.x=.216+.23*Math.sin(11*t+i)
    }
  }
  return {chassis,ready,pose}
}
