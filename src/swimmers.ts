import * as T from 'three'
import type {V} from './geometry'
import {Form,tau} from './workshop'
import {seeded} from './terrain'
import {harborSeal} from './seal'
import {swell} from './sailing'

const black=0x191f24,band=0x2a373d,rubber=0x38434a
function swimmerFace(cap:number,skin:number){
  const f=new Form()
  const dark=new T.Color(skin).multiplyScalar(.54).getHex()
  f.oval([0,0,0],[.093,.121,.103],skin,[-.114,0,0])
  f.oval([0,-.063,.032],[.073,.068,.073],skin)
  f.oval([0,-.107,.064],[.041,.029,.039],skin)
  f.oval([0,-.027,.096],[.015,.034,.023],skin,[-.119,0,0])
  f.oval([0,-.049,.109],[.018,.009,.014],skin)
  const head=(t:number,h:number):V=>{
    const a=t*tau
    const angle=h*(1.917-.547*Math.cos(a))
    return [.098*Math.sin(angle)*Math.sin(a),.132*Math.cos(angle),-.002+.117*Math.sin(angle)*Math.cos(a)]
  }
  f.grid(36,16,head,cap)
  f.line(36,t=>head(t,.997),.0039,cap,5)
  f.line(28,t=>head(t,.93),.0017,0xe7decb,4)
  f.line(30,t=>[.103*Math.sin(t*tau),-.004+.013*Math.cos(t*tau),.113*Math.cos(t*tau)],.007,black)
  f.line(30,t=>[.101*Math.sin(t*tau),-.016+.021*Math.cos(t*tau),.116*Math.cos(t*tau)],.003,black)
  for(const s of [-1,1]){
    f.oval([s*.084,-.024,-.001],[.014,.033,.022],skin,[.16,0,0])
    f.oval([s*.047,-.006,.089],[.045,.03,.028],0x14191a,[0,.318*s,.171*s])
    f.oval([s*.051,-.006,.104],[.038,.0238,.02],0xb7ae96,[0,.331*s,.153*s])
    f.oval([s*.053,-.006,.108],[.033,.021,.021],0x1b3644,[0,.341*s,.158*s])
    f.oval([s*.055,.002,.125],[.018,.003,.0036],0x6b9098,[0,.285*s,.153*s])
    f.line(6,t=>[s*t*.034,-.086+.011*t*t,.11-.013*t*t],.00271,dark)
    f.oval([s*.009,-.053,.116],[.004,.002,.004],dark,undefined,false)
  }
  return f
}

function palm(side:number,skin:number){
  const f=new Form()
  f.oval([0,.056,0],[.048,.066,.022],skin)
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.022
    const h=[.167,.186,.176,.153][j]
    f.rod([x,.081,0],[x*1.28,.132,.009],.0134,skin,9,.01)
    f.rod([x*1.28,.132,.009],[x*1.57,h,.018],.0103,skin,8,.0082)
    f.oval([x*1.57,h,.018],[.0084,.009,.0085],skin,undefined,false)
  }
  f.rod([.022*side,.037,0],[.063*side,.086,.017],.019,skin,8,.013)
  f.oval([.063*side,.086,.017],[.013,.016,.013],skin,undefined,false)
  return f
}

function torso(){
  const f=new Form()
  f.oval([0,-.165,0],[.218,.232,.128],black)
  f.oval([0,-.371,0],[.156,.277,.119],black)
  f.oval([0,-.577,-.028],[.184,.171,.121],band)
  for(const s of [-1,1]){
    f.oval([s*.173,-.043,0],[.099,.103,.103],black)
    f.oval([s*.097,-.096,.037],[.116,.102,.082],band)
    f.path([[.19*s,-.009,.084],[.136*s,-.032,.111],[s*.098,-.181,.126],[s*.099,-.303,.083]],.0051,0x637a7c)
    f.rod([s*.087,-.571,0],[s*.11,-1.427,.001],.094,black,10,.052)
  }
  f.rod([0,-.063,0],[0,.066,0],.102,rubber,18,.083)
  f.rod([0,.057,0],[0,.126,0],.072,0xb98065,18,.062)
  return f
}

// Keep the shoulder and wrist at their actual joint positions while the
// palm leaves the water, recovers and reaches out for the next stroke.
function arm(side:number,skin:number,mat:T.Material){
  const group=new T.Group()
  const shoulder=new Form(),forearm=new Form()
  shoulder.rod([0,0,0],[0,.302,0],.091,black,17,.058)
  shoulder.rod([0,.063,0],[0,.121,0],.086,0x50717c,17,.079)
  shoulder.oval([0,.302,0],[.061,.061,.062],black)
  forearm.oval([0,.065,0],[.064,.114,.061],band)
  forearm.rod([0,.029,0],[0,.269,0],.062,black,16,.038)
  forearm.rod([0,.229,0],[0,.253,0],.043,0x5b8184,14,.041)
  const upper=shoulder.mesh(mat,'Upper arm',false)
  const lower=forearm.mesh(mat,'Sleeve',false)
  const hand=palm(side,skin).mesh(mat,'Hand',false)
  group.add(upper,lower,hand)
  upper.position.x=.187*side
  const path=new T.CatmullRomCurve3([
    [.044,.591,.036],[.067,.533,.21],[.162,.261,.388],[.134,-.111,.414],
    [.057,-.483,.268],[.082,-.554,.013],[.307,-.289,-.106],
    [.433,.046,-.113],[.349,.416,-.141],[.166,.527,-.058],
  ].map(([x,y,z])=>new T.Vector3(x*side,y,z)),true)
  const handAt=new T.Vector3(),elbow=new T.Vector3(),pole=new T.Vector3()
  const along=new T.Vector3(),up=new T.Vector3(0,1,0)
  const pose=new T.Quaternion(),euler=new T.Euler()
  return {group,move(phase:number,lift:number,wave:number){
    const a=phase+(side<0?Math.PI:0)
    path.getPoint((a/tau)%1,handAt)
    const d=Math.min(.573,handAt.length())
    along.copy(handAt).normalize()
    handAt.copy(along).multiplyScalar(d)
    const across=(d*d+.302**2-.272**2)/(2*d)
    pole.set(side*.63,-.031,-.81).projectOnPlane(along).normalize()
    elbow.copy(along).multiplyScalar(across).addScaledVector(pole,Math.sqrt(Math.max(0,.302**2-across**2)))
    upper.quaternion.setFromUnitVectors(up,elbow.normalize())
    lower.quaternion.setFromUnitVectors(up,handAt.addScaledVector(elbow,-.302).normalize())
    const greeting=side===1?wave:0
    pose.setFromEuler(euler.set(-.201,.161,-side*(2.35-.604*greeting),'ZXY'))
    upper.quaternion.slerp(pose,lift)
    pose.setFromEuler(euler.set(.079,.025,-side*(2.528-2.046*greeting)+greeting*Math.sin(phase*1.957)*.381,'ZXY'))
    lower.quaternion.slerp(pose,lift)
    lower.position.set(0,.302,0).applyQuaternion(upper.quaternion).add(upper.position)
    hand.position.set(0,.272,0).applyQuaternion(lower.quaternion).add(lower.position)
    hand.quaternion.copy(lower.quaternion)
    hand.rotateY(.721*side*(1-lift))
    hand.rotateZ(greeting*Math.cos(phase*1.8)*.266)
  }}
}

function swimmer(i:number,mat:T.Material){
  const root=new T.Group(),pivot=new T.Group()
  const skin=[0xb37652,0xe0a278,0x89563f,0xc68f74,0xb48769][i]
  const cap=[0xe32617,0x225779,0xffbf24,0xf0eada,0xeb6a22][i]
  const face=swimmerFace(cap,skin).mesh(mat,'Goggles',false)
  const arms=[-1,1].map(s=>arm(s,skin,mat))
  root.add(pivot)
  pivot.add(torso().mesh(mat,'Neoprene',false),face,...arms.map(a=>a.group))
  face.position.set(0,.194,.025)
  const spray=new Form(),r=seeded(9741+i)
  for(let j=0;j<72;j++){
    const x=r()-.5,y=r()**2*.174,z=r()*.29
    const size=.002+r()*.006
    spray.rod([x*.287,y,z],[.281*x,y+size*2.28,z+size],size,0xd5dfed,4,.00062)
  }
  const foam=spray.mesh(mat,'Spray',false)
  root.add(foam)
  const initial=[[-216.72,-4182],[-247,-4173],[-230,-4202],[-267,-4168],[-282,-4230]][i]
  const from=new T.Vector3()
  function update(t:number,respond:number,waving:number,eye:T.Vector3,lap:number){
    const beat=t*(3.718+i*.146)+i*2.321
    const theta=lap*.067+i*1.745
    const path=Math.sin(theta)*(i===0?11.4:15.4)
    const x=initial[0]+path*.773,z=initial[1]-path*.634+2.825*Math.cos(theta)
    const active=i===0?respond:0
    const wave=i===0?waving:0
    const y=swell(x,z,t)+.019*Math.sin(beat*2)
    root.position.set(x,y,z)
    const yaw=Math.atan2(.773*Math.cos(theta),-.634*Math.cos(theta)-.202*Math.sin(theta))
    const observer=Math.atan2(eye.x-x,eye.z-z)
    root.rotation.y=yaw+active*Math.atan2(Math.sin(observer-yaw),Math.cos(observer-yaw))
    const crawl=1-active
    pivot.position.y=.019+.071*active+.019*Math.cos(beat)
    pivot.rotation.set(1.315*crawl,.074*Math.cos(beat),.226*Math.sin(beat)*crawl,'YXZ')
    face.rotation.set(-.658*crawl+.059*Math.sin(beat),-.092*active+.947*Math.cos(beat)*crawl,.019+wave*.097)
    for(const a of arms)a.move(beat,active,wave)
    foam.position.x=Math.cos(beat)>0?.245:-.245
    foam.position.z=.658
    foam.position.y=-.025
    foam.rotation.y=Math.sin(beat)
    foam.scale.y=.19+Math.abs(Math.cos(beat))**5*.811*crawl
    foam.visible=crawl>.11&&foam.scale.y>.234
    from.copy(face.position).applyQuaternion(pivot.quaternion).add(pivot.position).applyQuaternion(root.quaternion).add(root.position)
  }
  return {root,update,from}
}

export function coveLife(signal:AbortSignal){
  const root=new T.Group()
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  const seal=harborSeal(mat,signal)
  const laps=Array.from({length:5},(_,i)=>swimmer(i,mat))
  root.add(seal.root,...laps.map(p=>p.root))
  let wave=0,response=0,time=0,was=0
  function tick(t:number,eye:T.Vector3,waved:boolean,current:T.Vector2[]){
    const dt=Math.min(.1,Math.max(0,t-was));was=t
    const target=waved?1:0
    response+=(target-response)*(1-Math.exp(-dt*3.75))
    wave+=((response>.793&&waved?1:0)-wave)*(1-Math.exp(-dt*5.31))
    time+=dt*(1-response)
    seal.tick(t)
    for(const [i,p] of laps.entries()){
      p.update(t,response,wave,eye,i?t:time)
      const {x,z}=p.root.position
      current[i].set(x,z)
    }
    return {swimmer:laps[0].from,seal:seal.root.position}
  }
  return {root,tick}
}
