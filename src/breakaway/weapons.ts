import * as T from 'three'
import {Form,steel,trim,marker} from '../workshop'
import {type Stage} from './stage'
import {type Pilot} from './pilot'
import {type Hit,type Target,clamp,middle,heading} from './space'
import {slipstream} from './slipstream'
import {effects} from './effects'
import {Loadout, type Weapon} from './loadout'
import {Score} from './score'
import {destruction} from './destruction'
import type {stuntAudio} from './sound'

interface Rocket{p:T.Vector3;v:T.Vector3;model:T.Group;travel:number;trail:number}
interface Delayed{key:object;seconds:number;amount:number}
const roll=new T.Vector3(0,1,0)
const at=(x:number,y:number,z:number)=>new T.Vector3(x,y,z)

function missile(stage:Stage){
  const f=new Form()
  f.rod([0,0,-.49],[0,0,.14],.068,[0x383e3d,.36],16,.094)
  f.rod([0,0,.14],[0,0,.42],.094,steel,16,.009)
  f.rod([0,0,-.49],[0,0,-.74],.062,marker,12,.014)
  for(const d of [-1,1]){
    f.box([d*.09,0,-.36],[.134,.018,.19],trim)
    f.box([0,d*.09,-.36],[.018,.134,.19],trim)
  }
  const root=new T.Group()
  root.add(f.mesh(stage.palette.paint))
  return root
}

function gap(t:Target,p:T.Vector3){
  let nearest=Infinity
  const y=clamp(p.y,t.bottom,t.top)
  for(let i=0,j=t.points.length-1;i<t.points.length;j=i++){
    const a=t.points[i],b=t.points[j],u=b[0]-a[0],v=b[1]-a[1]
    const k=clamp(((p.x-a[0])*u+(p.z-a[1])*v)/Math.max(.0001,u*u+v*v),0,1)
    nearest=Math.min(nearest,(a[0]+u*k-p.x)**2+(a[1]+v*k-p.z)**2)
  }
  return Math.sqrt(nearest+(y-p.y)**2)
}
export async function weapons(stage:Stage,player:Pilot,audio:ReturnType<typeof stuntAudio>,note:(text:string)=>void){
  const {lot,scene}=stage
  const blast=effects(stage)
  const shell=missile(stage)
  const streak=new T.CylinderGeometry(1,1,1,6)
  const trail=new T.MeshBasicMaterial({color:new T.Color(6.3,2.88,.52)})
  const rays:{mesh:T.Mesh;life:number}[]=[]
  const rockets:Rocket[]=[]
  const waiting:Delayed[]=[]
  let score=new Score()
  const loadout=new Loadout()
  let recoil=0,turretDelay=0,heat=0,hot=false,struck=0,shotCount=0,bloom=0
  function select(weapon:Weapon){
    if(loadout.selected===weapon)return
    loadout.selected=weapon
    bloom=recoil=0
    stage.avatar.equip(weapon,loadout.reloadFraction)
    audio.play('ratchet',.43,1.21)
  }
  const silk=slipstream(stage)
  const latch=new T.Mesh(new T.OctahedronGeometry(.135),trail)
  latch.visible=false
  scene.add(latch)
  const power=(p:T.Vector3)=>clamp(28/(p.distanceTo(stage.camera.position)+8),.08,1)
  const pan=(p:T.Vector3)=>{
    const q=p.clone().sub(stage.camera.position).normalize()
    return .77*(-q.x*Math.cos(player.yaw)+q.z*Math.sin(player.yaw))
  }
  function after(t:Target,delay:number,amount:number){
    const prior=waiting.find(w=>w.key===t.key)
    if(prior){prior.seconds=Math.min(delay,prior.seconds);prior.amount=Math.max(prior.amount,amount)}
    else waiting.push({key:t.key,seconds:delay,amount})
  }
  function area(p:T.Vector3,source?:Target){
    const radius=source?.kind==='fuel'?26:source?.kind==='generator'?12:source?.kind==='car'?8.2:7.6
    if(source?.kind==='tank')return
    for(const t of lot.targets.values()){
      if(lot.resolve(t)!==t||t===source||t.kind==='rubble'||t.kind==='building'&&source?.kind!=='fuel')continue
      if((t.x-p.x)**2+(t.z-p.z)**2>(t.radius+radius)**2)continue
      const dist=gap(t,p)
      if(dist>radius)continue
      const hit=t.kind==='building'?.88:dist<radius*.89?1:.4
      after(t,.082+dist*.021,hit)
    }
  }
  let thud=0,clouds=0
  const demolish=await destruction(stage,{
    note,glass:blast.windowHit,
    collapse(t,f){
      const p=new T.Vector3().fromArray(f.point)
      const gain=power(p),side=pan(p)
      const children=lot.pieces(t)
      for(const child of children)if(lot.targets.has(child.key))after(child,.053,1.4)
      blast.breakApart(t,p)
      audio.play('blast',gain,t.kind==='fuel'?.8:t.kind==='tank'?1.17:.97+Math.random()*.16,0,side)
      if(t.kind==='building'||t.kind==='viaduct'||t.kind==='bridge')audio.play('rubble',gain*.79,.94,.218,side)
      if(t.kind==='tank')audio.play('water',gain*.93,.95,.141,side)
      if(t.kind==='car'||t.kind==='generator'||t.kind==='fuel')area(p,t)
      score.destroy(t.kind,player.airborne)
    },
    shear(t){
      if(!t.corners||clouds>12)return
      for(const v of t.corners)blast.shear(new T.Vector3().fromArray(v))
      clouds+=1.8
    },
    contact(event){
      const p=new T.Vector3().fromArray(event.at)
      const heavy=(event.mass??0)>92&&event.energy>7.6
      if(p.distanceToSquared(stage.camera.position)>(heavy?438:276)**2)return
      if(clouds<5||(heavy&&clouds<13)||(event.energy>19&&clouds<16)){
        blast.impact(p,event.energy,event.mass);clouds+=event.energy>10?2:.8
      }
      if(thud<=0){
        audio.play('rubble',power(p)*clamp(event.energy/10,.23,.95),.81+Math.random()*.32,0,pan(p))
        thud=.28
      }
    },
  })
  function hit(t:Target,p:T.Vector3,amount:number,indirect=false){
    t=lot.resolve(t)
    if(!lot.targets.has(t.key))return
    struck=.17
    const direction=p.clone().sub(player.p).normalize()
    demolish.shot(t,p,direction,amount,indirect?'blast':'direct')
    if(amount>=1&&!indirect){
      blast.burst(p,t.kind==='building'?.87:.58)
      audio.play('blast',.72*power(p),1.14,0,pan(p))
    }
  }
  function impact(h:Hit){
    if(h.target)hit(h.target,h.point,1)
    else {
      blast.burst(h.point,.75)
      audio.play('blast',power(h.point),1.18,0,pan(h.point))
    }
    area(h.point)
  }
  function tracer(a:T.Vector3,b:T.Vector3){
    const len=a.distanceTo(b)
    const line=new T.Mesh(streak,trail)
    line.position.lerpVectors(a,b,.5)
    line.scale.set(.012,len,.012)
    line.quaternion.setFromUnitVectors(roll,b.clone().sub(a).normalize())
    scene.add(line)
    rays.push({mesh:line,life:.043})
  }
  function bullet(start:T.Vector3,dir:T.Vector3,distance:number,power:number,gun?:Target){
    const point=lot.cast(start,dir,distance,gun?.key)
    tracer(start,point.point)
    if(!point.target&&point.distance>=distance-.001)return
    blast.ricochet(point.point,gun?1:power>.064?.76:.52)
    if(point.target){
      // Small arms can break glazing and wear a single support. A fuel
      // stop or a loose prop gives way faster than a whole concrete bay.
      const frame=point.target.kind==='building'||point.target.kind==='viaduct'||point.target.kind==='bridge'
      hit(point.target,point.point,frame&&!gun?power*.41:power)
    }
  }
  function casing(start:T.Vector3,dir:T.Vector3,offset:number,ground:number,colour:number){
    const flick=heading(player.yaw-Math.PI/2)
    blast.fx.shard(start.clone().addScaledVector(dir,-offset),flick.multiplyScalar(2.3).add(at(0,2.9,0)),
      .076,.028,.026,colour,ground,.76)
  }
  function volley(start:T.Vector3,dir:T.Vector3){
    const automatic=loadout.selected==='machine'
    const across=heading(player.yaw+Math.PI/2)
    const up=dir.clone().cross(across).normalize()
    const count=automatic?1:7
    const phase=shotCount*2.4
    for(let j=0;j<count;j++){
      const a=phase+j*Math.PI/3
      const radius=automatic?bloom*.009:j===0?0:.067+.008*Math.sin(j*3.73+phase)
      const aim=dir.clone().addScaledVector(across,Math.sin(a)*radius).addScaledVector(up,Math.cos(a)*radius).normalize()
      bullet(start,aim,automatic?212:48,automatic?.094:.081)
    }
    blast.fx.flash(start,automatic?37:93,automatic?.048:.082)
    blast.fx.puff(start,dir.clone().multiplyScalar(1.43),automatic?.36:.76,automatic?.08:.158,5)
    casing(start,dir,automatic?.63:.427,player.p.y,automatic?0xc6a05d:0xbc4429)
    recoil=automatic?.35:.83
    bloom=Math.min(1,bloom+.34)
    if(automatic)audio.play('turret',.362,1.25+Math.random()*.095)
    else{
      audio.play('turret',.7,.69)
      audio.play('ratchet',.43,.92,.224)
    }
    if(loadout.reload>0)audio.play('ratchet',.47,.82,.147)
  }
  function fire(aim:Hit,gun?:Target,driving=false){
    if(gun?turretDelay>0||hot:!loadout.pull())return
    const f=heading(player.yaw,player.pitch)
    let start:T.Vector3
    if(gun){
      start=at(gun.x,gun.bottom+1.3,gun.z).addScaledVector(f,1.43)
      const v=aim.point.clone().sub(start).normalize()
      bullet(start,v,277,.147,gun)
      blast.fx.puff(start,v.clone(),.67,.073,5)
      blast.fx.flash(start,46,.063)
      casing(start,f,1.3,gun.bottom,0xb28949)
      audio.play('turret',.45,.95+Math.random()*.09)
      turretDelay=.078;recoil=.48;heat=Math.min(1,heat+.044)
      if(heat>=1){hot=true;note('Barrels cooling')}
      score.move('turret')
    }else{
      if(driving)start=player.p.clone().add(at(0,2.19,0)).addScaledVector(f,.93)
      else if(player.mode==='suit'||player.mode==='chute'||player.mode==='hook'){
        start=player.p.clone().add(at(0,1.17,0)).addScaledVector(f,.68)
      }else{
        start=stage.avatar.muzzle()
        if(Math.abs(player.facing-player.yaw)>.315){
          start=player.p.clone().add(at(-.24*Math.cos(player.yaw),1.46,.24*Math.sin(player.yaw))).addScaledVector(f,.71)
        }
      }
      const delta=aim.point.clone().sub(start)
      if(delta.dot(f)<.1)delta.copy(f)
      const v=delta.normalize()
      if(loadout.selected!=='rocket'){
        volley(start,v)
        shotCount++
        return
      }
      const model=shell.clone()
      model.position.copy(start);model.lookAt(start.clone().add(v))
      scene.add(model)
      rockets.push({p:start,v,travel:0,trail:0,model})
      blast.fx.flash(start,94,.16)
      blast.fx.puff(start,at(0,.1,0),1.32,.16,5)
      for(let i=0;i<6;i++)blast.fx.puff(start,f.clone().multiplyScalar(-i),.91,.49+i*.074,4,.56)
      recoil=1
      audio.play('launch',.91,1.04)
      audio.play('ratchet',.53,.82,.57)
    }
    shotCount++
  }
  function step(dt:number,real:number,gun?:Target){
    if(loadout.step(dt)&&!gun)audio.play('ratchet',.53,1.17)
    stage.avatar.equip(loadout.selected,loadout.reloadFraction)
    turretDelay=Math.max(0,turretDelay-dt)
    bloom=Math.max(0,bloom-dt*1.9)
    recoil*=Math.exp(-dt*9)
    struck=Math.max(0,struck-dt)
    heat=Math.max(0,heat-dt*(hot?.582:.162))
    if(heat<.041)hot=false
    for(let i=waiting.length-1;i>=0;i--){
      const w=waiting[i]
      if((w.seconds-=dt)>0)continue
      waiting.splice(i,1)
      const t=lot.targets.get(w.key)
      if(t)hit(t,middle(t),w.amount,true)
    }
    for(let i=rockets.length-1;i>=0;i--){
      const r=rockets[i],d=dt*(61+Math.min(49,r.travel*1.74))
      const near=lot.cast(r.p,r.v,d+.015)
      if(near.target||near.distance<=d||r.travel>288){
        r.model.removeFromParent();rockets.splice(i,1)
        if(r.travel<=288)impact(near)
        continue
      }
      for(;r.trail<d;r.trail+=.73){
        blast.fx.puff(r.p.clone().addScaledVector(r.v,r.trail),at(.08,.42,0),.493+Math.random()*.441,.511+Math.random()*.48,4,.51)
      }
      r.trail-=d
      r.p.addScaledVector(r.v,d);r.travel+=d;r.model.position.copy(r.p)
      blast.fx.puff(r.p,at(0,0,0),.507,.089,5,.89)
    }
    for(let j=rays.length-1;j>=0;j--){
      const t=rays[j]
      if((t.life-=dt)<=0){t.mesh.removeFromParent();rays.splice(j,1)}
    }
    silk.update(dt,player)
    latch.visible=!!player.tether
    if(latch.visible)latch.position.copy(silk.end)
    thud-=dt;clouds=Math.max(0,clouds-dt*35)
    demolish.tick(dt)
    blast.tick(dt,real)
  }
  function reset(clearPoints=true){
    for(const r of rockets)r.model.removeFromParent()
    for(const r of rays)r.mesh.removeFromParent()
    waiting.length=rays.length=rockets.length=0
    loadout.reset()
    stage.avatar.equip(loadout.selected,0)
    recoil=bloom=turretDelay=heat=struck=shotCount=0;hot=false;silk.clear();latch.visible=false
    if(clearPoints){score=new Score();demolish.reset()}
    blast.reset()
  }
  function dispose(){
    reset(false);demolish.dispose();blast.dispose()
    silk.dispose();latch.removeFromParent()
    latch.geometry.dispose();trail.dispose();streak.dispose()
    for(const obj of shell.children)(obj as T.Mesh).geometry.dispose()
  }
  return {fire,step,reset,dispose,demolish,hit,loadout,select,get recoil(){return recoil},get shake(){return blast.shake},
    get rate(){return blast.rate},get score(){return score},get shots(){return shotCount},
    get hot(){return hot},get heat(){return heat},get struck(){return struck},
    get particles(){return blast.fx.count}}
}
