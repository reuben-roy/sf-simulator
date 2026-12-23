import * as T from 'three'
import {gripPoint} from './grip'

const a=new T.Vector3(),b=new T.Vector3(),end=new T.Vector3(),bend=new T.Vector3()
const dir=new T.Vector3(),tangent=new T.Vector3(),from=new T.Vector3(),to=new T.Vector3()
const target=new T.Vector3(),pole=new T.Vector3(),toe=new T.Vector3()
const turn=new T.Quaternion(),rot=new T.Matrix4(),around=new T.Matrix4(),rest=new T.Vector3()
const pos=(bone:T.Bone,out:T.Vector3)=>out.setFromMatrixPosition(bone.matrixWorld)
function aim(bone:T.Bone,start:T.Vector3,finish:T.Vector3,base:T.Vector3,goal:T.Vector3) {
  from.subVectors(finish,start).normalize()
  to.subVectors(goal,base).normalize()
  turn.setFromUnitVectors(from,to)
  bone.matrixWorld.premultiply(rot.makeRotationFromQuaternion(turn)).setPosition(base)
}

// Solve a two-link limb in the plane through the shoulder, grip, and a point
// on the outside of the elbow. Feet use a forward-facing pole for the knee.
function limb(bones:T.Bone[],first:number,hand:boolean) {
  const upper=bones[first],lower=bones[first+1],terminal=bones[first+2]
  pos(upper,a);pos(lower,b);pos(terminal,end)
  const u=a.distanceTo(b),v=b.distanceTo(end)
  dir.subVectors(target,a)
  const len=Math.max(1e-4,dir.length())
  dir.divideScalar(len)
  tangent.copy(pole).addScaledVector(dir,-pole.dot(dir)).normalize()
  const projection=Math.max(-u,Math.min(u,(len*len+u*u-v*v)/(2*len)))
  bend.copy(a).addScaledVector(dir,projection).addScaledVector(tangent,Math.sqrt(Math.max(0,u*u-projection*projection)))
  aim(upper,a,b,a,bend)
  aim(lower,b,end,bend,target)
  if(hand)terminal.matrixWorld.premultiply(rot).setPosition(target)
  else {
    const tip=bones[first+3]
    pos(tip,toe)
    rest.set(0,-.082,.14).add(target)
    aim(terminal,end,toe,target,rest)
    tip.matrixWorld.premultiply(rot).setPosition(rest)
  }
}
// Raise one arm in greeting, using the shoulder as the origin on either rig.
export function hail(bones:T.Bone[],t:number,lift:number){
  const shoulder=pos(bones[15],rest)
  const wave=Math.sin(t*7.1)
  target.set(-.195,.075,.269)
  target.lerp(to.set(-.153+wave*.093,.352,.201),lift).add(shoulder)
  target.lerp(pos(bones[17],to),1-lift)
  pole.set(-.64,-.52,-.25)
  limb(bones,15,true)
}
export function railGrip(bones:T.Bone[]){
  for(const s of [1,-1]){
    target.set(s*.164,.874,.472-.237*s)
    pole.set(s*.41,-.36,-.61)
    limb(bones,s>0?7:15,true)
  }
}
export function seatedPose(bones:T.Bone[],bike:boolean,steer:number,travel:number) {
  if(bike){
    pos(bones[0],rest)
    around.makeTranslation(-rest.x,-rest.y,-rest.z).premultiply(rot.makeRotationX(.49))
    around.premultiply(rot.makeTranslation(rest.x,rest.y,rest.z))
    for(const j of [1,2,3,4,5,6,7,8,9,14,15,16,17])bones[j].matrixWorld.premultiply(around)
    const head=bones[5]
    pos(head,rest)
    head.matrixWorld.premultiply(rot.makeRotationX(-.416)).setPosition(rest)
  }
  const cycle=travel*1.34
  for(const s of [1,-1]){
    const shoulder=s===1?7:15
    const [x,y,z]=gripPoint(s,bike,steer)
    if(bike){
      target.set(x,y-.011,z-.064)
      pole.set(s*.56,-1,-.52)
    }else{
      target.set(x-.379,y-.035,z-.06)
      pole.set(s*.43,-1,-.34)
    }
    target.y-=bike?.406:-.034
    target.z+=bike?.249:.056
    limb(bones,shoulder,true)
    if(bike)target.set(s*.129,.328-.157*s*Math.sin(cycle)+.11-.406,-.112+.157*s*Math.cos(cycle)-.095+.249)
    else target.set(.131*s,.224,.557)
    pole.set(s*.19,.09,1)
    limb(bones,shoulder+3,false)
  }
}

export function reach(bones:T.Bone[],first:number,hand:boolean,point:T.Vector3,hint:T.Vector3) {
  target.copy(point)
  pole.copy(hint)
  limb(bones,first,hand)
}

// Relative to a chair facing +Z, with a 76 cm tabletop. Keep feet planted
// while the upper body leans toward the bowl or the person opposite.
export function atTable(bones:T.Bone[],t:number,id:number,attention=0,opposite=false){
  const phase=t*(.91+.066*Math.sin(id))+id*1.414
  const eat=Math.max(0,Math.sin(phase*.831))**5*(1-attention)
  const talk=Math.sin(phase*1.245)
  const spine=pos(bones[0],rest)
  const lean=.185+.028*talk+.098*eat-.089*attention
  around.makeTranslation(-spine.x,-spine.y,-spine.z).premultiply(rot.makeRotationX(lean))
  around.premultiply(rot.makeTranslation(spine.x,spine.y,spine.z))
  if(attention>0&&!opposite){
    const pivot=rest
    around.premultiply(rot.makeTranslation(-pivot.x,-pivot.y,-pivot.z))
    around.premultiply(rot.makeRotationY(attention*.313))
    around.premultiply(rot.makeTranslation(pivot.x,pivot.y,pivot.z))
  }
  for(const j of [1,2,3,4,5,6,7,8,9,14,15,16,17])bones[j].matrixWorld.premultiply(around)
  const head=bones[5]
  pos(head,rest)
  const nod=.064*Math.sin(phase*3.63)+.11*eat
  head.matrixWorld.premultiply(rot.makeRotationX(nod-.08-attention*(opposite?.142:.319))).premultiply(rot.makeRotationY(.212*talk*(1-eat)*(1-.77*attention)+Number(!opposite)*.566*attention)).setPosition(rest)
  for(const s of [-1,1]){
    const index=s>0?7:15
    const lift=s>0?eat:0
    const gesture=s<0?.09*Math.max(0,-Math.cos(phase*.8))**6:0
    target.set(s*(.167-lift*.072),.837+.222*lift+gesture,.353-.119*lift+.016*talk)
    pole.set(s*.52,-.84,-.31)
    limb(bones,index,true)
    target.set(.125*s,.097,.373+.063*s)
    pole.set(s*.154,.084,1)
    limb(bones,index+3,false)
  }
}

export function flyingKite(bones:T.Bone[],angle:number,pull:number){
  const head=bones[5]
  pos(head,rest)
  head.matrixWorld.premultiply(rot.makeRotationX(-.66*angle)).setPosition(rest)
  for(const s of [1,-1]){
    target.set(s*.079+pull*.18,1.233+angle*.172+.049*s,.393+.071*s)
    pole.set(s*.649,-1,-.391)
    limb(bones,s>0?7:15,true)
  }
}

// Move the grip up to the actual face on this skeleton, then solve each
// arm from its shoulder. The same arc works with both actor rigs.
export function observe(bones:T.Bone[],t:number,lift:number,both:boolean,grip:T.Vector3){
  const head=bones[5]
  pos(head,rest)
  const wave=Math.sin(t*1.942)*.009
  const look=both?.14*(1-lift)-lift*.108:-lift*.166
  head.matrixWorld.premultiply(rot.makeRotationX(look+wave)).setPosition(rest)
  grip.set(both?0:.125*(1-lift),1.13+.065*Number(both)+wave,.359+.092*Math.sin(lift*Math.PI))
  rest.y+=both?.089:.017
  rest.z+=both?.168:.16
  grip.lerp(rest,lift)
  for(const s of [1,-1]){
    if(!both&&s<0)continue
    target.copy(grip)
    target.x+=s*(both?.103:.057)
    target.y-=both?.022:.011
    target.z-=.028
    pole.set(s*(.47+.47*lift),-1,-.47)
    limb(bones,s>0?7:15,true)
  }
}

export function playSeated(bones:T.Bone[],t:number,piano:boolean,first:T.Vector3,second:T.Vector3){
  const swaying=Math.sin(t*2.182)
  const nod=Math.cos(t*13.08997)
  const spine=pos(bones[0],rest)
  const lean=(piano?.327:.171)+.041*swaying+.024*nod
  around.makeTranslation(-spine.x,-spine.y,-spine.z)
  around.premultiply(rot.makeRotationX(lean)).premultiply(rot.makeRotationZ(.046*swaying))
  around.premultiply(rot.makeTranslation(spine.x,spine.y,spine.z))
  for(const i of [1,2,3,4,5,6,7,8,9,14,15,16,17])bones[i].matrixWorld.premultiply(around)
  const head=bones[5]
  pos(head,rest)
  head.matrixWorld.premultiply(rot.makeRotationX(.058*nod-.061))
    .premultiply(rot.makeRotationY(.066*Math.sin(t*1.038))).setPosition(rest)
  for(const s of [1,-1]){
    const i=s>0?7:15
    target.copy(s>0?first:second)
    pole.set(.58*s,-.831,-.473)
    limb(bones,i,true)
    target.set((piano?.082:.198)*s,.097+(s<0&&!piano?.023*(1-nod):0),piano?.534:.358)
    pole.set(s*(piano?.189:.474),.112,1)
    limb(bones,i+3,false)
  }
}

// Start from the actor's breathing pose on every frame. Pivot at the hips,
// fold the knees, then brace with the palms as the torso lifts off the ground.
export function brace(bones:T.Bone[],drop:number,lean:number,spread:number,side:number,lift:number){
  const base=pos(bones[0],rest)
  const dx=.072*drop*side,dy=lift+(.174-base.y)*drop
  const cx=base.x+dx,cy=base.y+dy,cz=base.z
  around.makeTranslation(dx,dy,0)
  for(const bone of bones)bone.matrixWorld.premultiply(around)
  around.makeTranslation(-cx,-cy,-cz)
  around.premultiply(rot.makeRotationX(lean))
  around.premultiply(rot.makeRotationZ(.119*side*spread))
  around.premultiply(rot.makeTranslation(cx,cy,cz))
  for(const j of [1,2,3,4,5,6,7,8,9,14,15,16,17])bones[j].matrixWorld.premultiply(around)
  pos(bones[5],rest)
  bones[5].matrixWorld.premultiply(rot.makeRotationX(.33*spread-.156*lean)).setPosition(rest)
  for(const sign of [-1,1]){
    const first=sign>0?7:15
    const shoulder=pos(bones[first],rest)
    const plant=drop*Math.max(0,1-Math.abs(lean+.3))
    target.set(shoulder.x+sign*(.137+.146*spread),
      Math.max(.123,shoulder.y-.381+.315*spread),shoulder.z+.229*spread)
    target.lerp(to.set(cx+.357*sign,.115,cz-.28),plant)
    target.lerp(pos(bones[first+2],to),1-spread)
    pole.set(sign*.83,-.66,-.48)
    limb(bones,first,true)
    target.set(cx+sign*(.127+.107*drop),.102+lift+.061*spread*(side===sign?1:0),
      cz+drop*(.413-.112*sign*side)+Math.max(0,-lean)*.123)
    target.lerp(pos(bones[first+5],to),1-Math.max(drop,spread))
    pole.set(.223*sign,.13,1)
    limb(bones,first+3,false)
  }
}
