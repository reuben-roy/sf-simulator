import * as T from 'three'
import {beat} from './waltz'
import {reach} from './posture'

const tau=Math.PI*2
const track=[[0,0],[0,.251],[.267,.251],[.281,.251],[.281,0],[.018,0],[0,0]]
const shift=new T.Matrix4(),R=new T.Matrix4(),a=new T.Vector3(),pole=new T.Vector3(),anchor=new T.Vector3()
const soft=(u:number)=>u*u*(3-2*u)
const blend=(value:number)=>soft(Math.min(1,Math.max(0,value)))

// Six steps form a box. On the last step of each half, the free foot
// closes alongside the weighted one. Six boxes complete one rotation.
export function boxStep(beat:number,role:1|-1,routine?:string){
  const j=Math.floor(beat)
  const u=soft(beat-j)
  const i=(j%6+6)%6
  let dir=beat*tau/36+.661
  let xShift=0,zShift=0,finish=0
  if(routine){
    const t=blend((beat-6)/12),s=blend((beat-18)/12)
    if(routine[0]==='1')dir-=t*4*Math.PI/3
    if(routine[1]==='1'){
      xShift=Math.sin(s*tau)*.278
      zShift=-.244*Math.sin(s*Math.PI)
    }
    // Finish with the partners on opposite sides, ready to face the room.
    if(beat>26){
      const atEnd=.661+tau-(routine[0]==='1'?4*Math.PI/3:0)
      finish=Math.round((atEnd-Math.PI/2)/tau)*tau
      dir+=blend((beat-26)/9)*(finish+Math.PI/2-dir)
    }
  }
  const dx=track[i][0]+u*(track[i+1][0]-track[i][0])-.141
  const dz=track[i][1]+u*(track[i+1][1]-track[i][1])-.125
  const sn=Math.sin(dir),cs=Math.cos(dir)
  const gap=.303+.015*Math.sin(beat*Math.PI/3)
  const face=routine?blend((beat-30)/5):0
  const x=(1-.35*face)*dx+(-sn*gap+cs*.053)*role+xShift
  const z=(1-.35*face)*dz+(-cs*gap-sn*.053*(1-face))*role+zShift
  const start=dir+(role===1?0:Math.PI)
  const angle=start+face*(finish+(role===-1?tau:0)-start)
  return {x,z,yaw:angle}
}
export type Foot={x:number;y:number;z:number}
export type DanceStep={x:number;z:number;yaw:number;sway:number;rise:number;side:1|-1;feet:Foot[];face:number;bump:number;bow:number}
export function waltzStep(seconds:number,side:1|-1,routine?:string):DanceStep{
  const ticks=Math.max(0,Math.min(seconds/beat,36))
  const p=boxStep(ticks,side,routine),n=Math.floor(ticks),f=ticks-n
  const lift=-.026+.019*(1-Math.cos(ticks*tau/3))*.5
  const face=routine?blend((ticks-30)/5):0
  const bump=routine?.[2]==='1'?blend((ticks-33.8)/1.82):0
  const bow=routine?.[2]==='0'?blend((ticks-34.37)/1.61):0
  const sway=Math.sin(ticks*Math.PI/3)*side*.074-side*bump*.119
  const width=side>0?.108:.1
  const feet=[1,-1].map(sign=>{
    const stepping=sign*side*(n%2?1:-1)>0
    function mark(j:number){
      const q=boxStep(routine?Math.min(36,j):j,side,routine)
      return {x:q.x+Math.cos(q.yaw)*width*sign-Math.sin(q.yaw)*.047,
        z:q.z-Math.sin(q.yaw)*width*sign-Math.cos(q.yaw)*.047}
    }
    const start=mark(stepping?n-1:n)
    const end=mark(stepping?n+1:n)
    const u=soft(f)
    const dx=start.x+u*(end.x-start.x)-p.x,dz=start.z+u*(end.z-start.z)-p.z
    return {x:dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw),
      y:.099+(stepping?Math.sin(f*Math.PI)*.056:0),
      z:dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw)}
  })
  const rise=Math.min(lift,...feet.map((q,j)=>q.y+Math.sqrt(Math.max(.12,.822**2-(q.x-(j?-.089:.089))**2-q.z**2))-.922))
  return {...p,rise,sway,side,feet,face,bump,bow}
}
export function ballroom(bones:T.Bone[],step:DanceStep,height:number){
  const {rise,sway,side,feet,bump,bow,face}=step
  anchor.setFromMatrixPosition(bones[0].matrixWorld)
  const y=anchor.y+rise
  shift.makeTranslation(-anchor.x,-anchor.y,-anchor.z)
  shift.premultiply(R.makeRotationZ(-sway*.79)).premultiply(R.makeRotationX(-.058))
  shift.premultiply(R.makeTranslation(0,y,0))
  for(const b of bones)b.matrixWorld.premultiply(shift)
  if(bow){
    const waist=anchor.setFromMatrixPosition(bones[0].matrixWorld)
    shift.makeTranslation(-waist.x,-waist.y,-waist.z)
    shift.premultiply(R.makeRotationX(.432*bow))
    shift.premultiply(R.makeTranslation(waist.x,waist.y,waist.z))
    for(const i of [1,2,3,4,5,6,7,8,9,14,15,16,17])bones[i].matrixWorld.premultiply(shift)
  }
  const head=bones[5]
  anchor.setFromMatrixPosition(head.matrixWorld)
  head.matrixWorld.premultiply(R.makeRotationY(-.122+sway*.441+face*(.122+.37*side)))
    .premultiply(R.makeRotationX(.074)).setPosition(anchor)
  for(const s of [1,-1]){
    const first=s>0?7:15
    const outside=s===side
    if(outside)a.set((.368-.053*side)*s,1.408+sway*side*.497,.236)
    else if(side===1)a.set(-.293,1.235+rise,.442)
    else a.set(.251,1.352+rise,.348)
    if(face){
      const x=outside?.249-bump*.102:.255
      const y=outside?.925+bump*(.305+.053*side):.917-bow*.032
      const z=outside?.138+bump*(.117-.029*side)+bow*.096:.109
      a.x+=(x*s-a.x)*face;a.y+=(y-a.y)*face;a.z+=(z-a.z)*face
    }
    a.divideScalar(height)
    pole.set((.904-face*.54+(outside?.711*bump:0))*s,(outside?-.624:-.433)-face*.291+.113*bump,-.396+.271*bump)
    reach(bones,first,true,a,pole)
    const foot=feet[s===1?0:1]
    a.set(foot.x,foot.y,foot.z).divideScalar(height)
    pole.set(s*.179,.061,1)
    reach(bones,first+3,false,a,pole)
  }
}
