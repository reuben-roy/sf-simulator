import * as T from 'three'
import type {RoomKit} from './room-kit'
import {Form} from './workshop'
import {arrangeKit} from './backline'
import {makeFigure} from './figures'
import {SessionBeat,parts} from './waltz'
import type {V} from './geometry'

const down=new T.Vector3(0,1,0)
function betweenNotes(voice:typeof parts,t:number){
  let i=0
  while(i<voice.length&&t>voice[i].time)i++
  const recent=voice[Math.max(i-1,0)],next=voice[Math.min(i,voice.length-1)]
  const age=t-recent.time,until=next.time-t
  const f=T.MathUtils.smoothstep(-until,-Math.min(.267,(next.time-recent.time)*.772),-.017)
  const key=recent.key+(next.key-recent.key)*f
  const strike=Math.exp(-12*Math.min(Math.abs(age),Math.abs(until)*1.751))
  return {key,hit:strike}
}
function player(k:RoomKit,id:number,at:V,rotation:number,space:T.Object3D=k.static){
  const p=makeFigure(id)
  space.add(p.root)
  p.root.rotation.y=rotation
  p.root.position.set(...at)
  k.setups.push(p.ready)
  k.disposal.push(p.dispose)
  k.shade([at[0],at[1]+.008,at[2]],.822,.664,.593,space)
  return p
}
function baton(k:RoomKit){
  const maple=new Form()
  maple.rod([0,-.103,0],[0,.22,0],.0087,0xcf8950,9,.0064)
  maple.rod([0,.219,0],[0,.307,0],.0064,0xd39e65,9,.0031)
  maple.oval([0,.312,0],[.006,.009,.006],0xc7824a)
  for(let j=0;j<8;j++)maple.rod([0,-.085+j*.0074,0],[0,-.079+j*.0074,0],.009,0x302d30)
  return k.mesh(maple)
}

export function duet(k:RoomKit,x:number,z:number,px:number,pz:number,yaw:number){
  const frame=arrangeKit(k,px,pz,yaw)
  const kitX=0,kitZ=0
  const show=k.band=new SessionBeat()
  const pianist=player(k,-1,[x,.046,z+.462],Math.PI)
  const drums=player(k,-5,[kitX+.206,.018,kitZ+.391],Math.PI,frame)
  const sticks=[baton(k),baton(k)]
  frame.add(...sticks)
  const cymbal=new T.Vector3(.542,.908,.524)
  const snare=new T.Vector3(.173,.711,.39)
  const L=new T.Vector3(),R=L.clone(),tip=L.clone()
  const left=parts.filter(n=>n.instrument==='keys'&&n.left)
  const right=parts.filter(n=>n.instrument==='keys'&&!n.left)
  const ride=parts.filter(n=>n.instrument==='drums'&&n.key===3)
  const skin=parts.filter(n=>n.instrument==='drums'&&(n.key===1||n.key===2))
  let at=-12
  k.animation.push(t=>{
    const p=show.sec
    const playing=k.performing
    pianist.root.visible=playing!=='keys'
    drums.root.visible=playing!=='drums'
    if(!playing&&p>=at&&p-at<.324){
      for(const n of parts)if(n.time>at&&n.time<=p)k.trigger[n.instrument]?.(n.key)
    }
    at=p
    if(pianist.root.visible){
      const l=betweenNotes(left,p),r=betweenNotes(right,p)
      L.set(Math.max(.07,-l.key*.0141+.013),.819-.049*l.hit,.439)
      R.set(Math.min(-.047,-r.key*.0136-.023),.814-.044*r.hit,.437)
      pianist.perform(t,true,L,R)
    }
    const h=betweenNotes(ride,p).hit,s=betweenNotes(skin,p).hit
    L.set(.31,.951+.036*(1-h),.298)
    R.set(-.093,.802+.044*(1-s),.262)
    if(drums.root.visible)drums.perform(t,false,L,R)
    for(let i=0;i<2;i++){
      const obj=sticks[i]
      obj.visible=drums.root.visible
      if(!obj.visible)continue
      const arm=i===0?L:R
      tip.copy(i===0?cymbal:snare).sub(arm)
      tip.y+=i===0?.236*(1-h):.216*(1-s)
      tip.x=-tip.x;tip.z=-tip.z
      tip.normalize()
      obj.position.set(kitX+.206-arm.x,.018+arm.y,kitZ+.391-arm.z).addScaledVector(tip,.047)
      obj.quaternion.setFromUnitVectors(down,tip)
    }
  })
}
