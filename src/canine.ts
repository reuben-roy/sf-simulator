import * as T from 'three'
import type {V} from './geometry'
import {strideLength} from './fetch'

const tau=Math.PI*2
const {clamp,smoothstep,lerp}=T.MathUtils

export const neck:V=[0,.287,.166],poll:V=[0,.348,.207]
const withers:V=[0,.245,.122],rump:V=[0,.243,-.142]
const base:V=[0,.285,-.207],tip:V=[0,.335,-.243]
export const joints=[
  {a:[.056,.228,.151],b:[.056,.143,.104],c:[.055,.055,.133],toe:[.055,0,.158]},
  {a:[.051,.245,-.148],b:[.055,.152,-.089],c:[.058,.077,-.173],toe:[.057,0,-.151]}
] as {a:V;b:V;c:V;toe:V}[]

// Positions are in model space in the standing pose. Each bone has its
// own pivot, including the toes. A paw can stay put as the body moves on.
function rig(){
  const offsets=[rump,withers,neck,poll,base,tip]
  for(const {a,b,c} of joints)for(const s of [-1,1])for(const p of [a,b,c])offsets.push([s*p[0],p[1],p[2]])
  const bones=offsets.map(x=>{
    const b=new T.Bone()
    b.position.set(...x)
    b.updateMatrixWorld()
    return b
  })
  return new T.Skeleton(bones)
}

export function weights(x:number,y:number,z:number,cage=1){
  const side=x>0?1:0
  const rear=z<0
  const stride=6+(rear?6:0)+side*3
  const tail=smoothstep(-z+.56*(y-.284),.187,.223)
  const end=smoothstep(y,.306,.372)
  const head=smoothstep(z*.65+y,.421,.492)
  const chin=smoothstep(z*.65+y,.326,.408)
  const front=smoothstep(z,-.127,.099)
  const foot=1-smoothstep(y,rear?.057:.038,rear?.093:.074)
  const fore=1-smoothstep(y,rear?.12:.117,rear?.179:.167)
  const cuff=smoothstep(Math.abs(x),.019,.051)
  const move=(1-smoothstep(y,rear?.176:.158,rear?.285:.274))*
    Math.max(1-smoothstep(y,.115,.137),cuff*smoothstep(Math.abs(z),.036,.103)*smoothstep(cage,-.064,.37))
  if(rear&&tail>0)return [[4,5,0,0],[tail*(1-end),tail*end,1-tail,0]]
  if(rear||chin<.005){
    if(foot>0)return [[stride,stride+1,stride+2,Number(!rear)],[move*(1-fore),move*(fore-foot),move*foot,1-move]]
    return [[stride,stride+1,1,0],[move*(1-fore),move*fore,front*(1-move),(1-front)*(1-move)]]
  }
  return [[0,1,2,3],[(1-front)*(1-chin),front*(1-chin),chin*(1-head),chin*head]]
}

export type Canter={
  t:number
  phase:number
  speed:number
  look:number
  raise:number
  tilt:number
  bow:number
  jump:number
  lean:number
  bite:boolean
}

export const standing=():Canter=>({t:0,phase:0,speed:0,look:0,raise:0,tilt:0,bow:0,jump:0,lean:0,bite:false})

function place(b:T.Bone,at:T.Vector3,theta:number){
  b.position.copy(at)
  b.rotation.set(theta,0,0)
}
function local(q:T.Vector3,b:T.Bone,p:V,offset:V){
  return q.set(p[0]-offset[0],p[1]-offset[1],p[2]-offset[2]).applyQuaternion(b.quaternion).add(b.position)
}
const rotation=(a:V,b:V,c:T.Vector3,d:T.Vector3)=>{
  const u=b[1]-a[1],v=b[2]-a[2]
  const ty=d.y-c.y,tz=d.z-c.z
  return Math.atan2(u*tz-v*ty,u*ty+v*tz)
}

// Solve shoulder, elbow and carpus (or hip, stifle and hock) in the
// sagittal plane. The outside pair lands a fraction of a beat later.
function stride(bones:T.Bone[],i:number){
  const rear=i>=2,s=i%2?1:-1,start=6+3*i
  const blade=bones[start],elbow=bones[start+1],foot=bones[start+2]
  const {a,b,c,toe}=joints[Number(rear)]
  const length=(p:V,q:V)=>Math.hypot(p[1]-q[1],p[2]-q[2])
  const ab=length(a,b),bc=length(b,c)
  const arm=new T.Vector3(),mid=new T.Vector3(),wrist=new T.Vector3()
  const joint=rear?bones[0]:bones[1]
  const anchor=rear?rump:withers
  const frame=(m:Canter,run:number,gallop:number)=>{
    local(arm,joint,a,anchor)
    arm.x*=s
    const shift=lerp((i===1||i===2)?.5:0,(rear?.485:0)+(s===1?.109:0),gallop)
    const cycle=(m.phase+shift+1)%1
    const contact=lerp(.582,.153,smoothstep(m.speed,0,5.3))
    const span=strideLength(m.speed)*contact
    const swing=clamp((cycle-contact)/(1-contact),0,1)
    const fold=Math.sin(swing*Math.PI)
    const reach=cycle<contact?span*(.5-cycle/contact):
      -span*.5*Math.cos(swing*Math.PI)-Math.sin(swing*tau)*(.029+.064*gallop)
    const gait=run*(1-m.bow)
    const tuck=smoothstep(m.jump,0,.133)
    const lift=fold*(.047+.064*gallop)*gait
    const dx=(rear?-.035:.052)*m.bow
    const dz=reach*gait+dx+tuck*(rear?-.066:.065)
    const y=lift+m.jump+tuck*(rear?-.042:.086)
    const stretch=Math.sin(tau*swing)*fold
    const angle=((rear?.834:.832)*fold+gallop*(rear?.71:1.346)*stretch)*gait+.087*tuck
    const u=c[1]-toe[1],v=c[2]-toe[2]
    wrist.set(c[0]*s,y+Math.cos(angle)*u-Math.sin(angle)*v,toe[2]+dz+Math.cos(angle)*v+Math.sin(angle)*u)
    const dy=wrist.y-arm.y,dz0=wrist.z-arm.z
    const d=Math.max(.001,Math.hypot(dy,dz0))
    const ny=dy/d,nz=dz0/d
    const excess=Math.max(0,d-ab-bc+.002)
    arm.y+=ny*excess
    arm.z+=nz*excess
    const actual=d-excess
    const section=(ab*ab-bc*bc+actual*actual)/(2*actual)
    const h=Math.sqrt(Math.max(0,ab*ab-section*section))*(rear?-1:1)
    mid.set(s*b[0],arm.y+section*ny-nz*h,arm.z+section*nz+ny*h)
    place(blade,arm,rotation(a,b,arm,mid))
    place(elbow,mid,rotation(b,c,mid,wrist))
    place(foot,wrist,angle)
  }
  return frame
}

export function canineRig(){
  const skeleton=rig(),bones=skeleton.bones
  const [pelvis,chest,throat,head,tail,plume]=bones
  const legs=[0,1,2,3].map(i=>stride(bones,i))
  const set=(m:Canter)=>{
    const {t,jump,bow,lean}=m
    const run=smoothstep(m.speed,0,.87),gallop=smoothstep(m.speed,1.75,3.87)
    const gait=run*(1-bow)
    const phase=m.phase*tau
    const beat=Math.sin(phase*2-1.87)*.0081
    const breath=Math.sin(t*4.26)*.0017
    const back=lerp(beat,-.002+.024*Math.cos(phase-.272),gallop)*gait
    const front=lerp(beat,-.004-.029*Math.cos(phase-.64),gallop)*gait
    const spring=.015*gallop*Math.sin(phase+.43)
    pelvis.position.set(0,rump[1]+jump+back+.016*bow-.153*Math.sin(lean),rump[2]+spring*.72+.142*(1-Math.cos(lean))-.016*bow)
    pelvis.rotation.set(-.287*bow-lean+.178*gallop*Math.cos(phase),0,0)
    chest.position.set(0,withers[1]+breath+jump+front-.109*bow+.113*Math.sin(lean),withers[2]-spring*.61-.122*(1-Math.cos(lean))-.014*bow)
    chest.rotation.set(.321*bow-lean-.165*gallop*Math.cos(phase),0,0)
    for(const leg of legs)leg(m,run,gallop)
    local(throat.position,chest,neck,withers)
    throat.rotation.set(.324*run+.321*bow-lean-.54*m.raise,m.look*.419,.158*m.tilt,'YXZ')
    local(head.position,throat,poll,neck)
    head.rotation.set(.03*run-lean-.657*m.raise+.19*bow,m.look,m.tilt,'YXZ')
    local(tail.position,pelvis,base,rump)
    tail.rotation.set(-.319-.993*run+.143*Math.sin(t*4.37)-lean*.56,0,.622*Math.sin(t*14.1+.142)*(1-.56*run))
    local(plume.position,tail,tip,base)
    plume.rotation.copy(tail.rotation)
    plume.rotation.z+=.431*Math.sin(t*14.1-.72)
  }
  return {skeleton,set,head,throat}
}
