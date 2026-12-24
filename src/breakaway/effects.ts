import * as T from 'three'
import {ground,seeded} from '../terrain'
import {type Stage} from './stage'
import {clamp,middle,type Target} from './space'
import {spall} from './spall'
import {particles} from './particles'
import {cascade} from './water'

type Motion={root:T.Object3D;duration:number;advance:(age:number)=>void;dispose:()=>void}
type Event={age:number;run:Motion}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const dust=[0x787472,0x665950,0x424344,0x9b9084,0x55575a]
const steel=[0x30424b,0x737779,0x252829,0x426467,0x84533a]
const spray=[0x9ecbda,0x86b2be,0xd8f3f7,0xbee0e9]

// Focus the blast on the material that was struck. Rubble, tumbling props
// and billboards have separate lifetimes from collision and score events.
export function effects(stage:Stage){
  const {lot,scene}=stage
  const fx=particles(scene,stage.air.uniforms.sunVector.value)
  const glass=spall(scene,stage.air.uniforms.sunVector.value)
  const rand=seeded(129081)
  const ongoing:Event[]=[]
  const fire:{p:T.Vector3;life:number;age:number;next:number;size:number;parent?:object;base:number;fall:number}[]=[]
  let shake=0,slow=0
  function run(m:Motion){
    scene.add(m.root);ongoing.push({run:m,age:0})
  }
  function radial(r:number,y:number){
    const a=rand()*Math.PI*2
    return vec(r*Math.sin(a),y,r*Math.cos(a))
  }
  // Ballistic ribbons of smoke trace hot fragments thrown by a blast.
  // Emission is distance based so a low frame rate cannot leave holes.
  const jets:{p:T.Vector3;v:T.Vector3;floor:number;age:number;life:number;scale:number}[]=[]
  function fans(p:T.Vector3,k:number,count:number){
    if(p.distanceToSquared(stage.camera.position)>223**2)return
    const floor=lot.floor(p.x,p.z)
    for(let j=0;j<count&&jets.length<31;j++){
      const v=radial((6+rand()*21)*k,(5+rand()*21)*k)
      const a=p.clone().addScaledVector(v,.047)
      jets.push({p:a,v,floor,age:0,life:.46+rand()*.85,scale:k*(.34+rand()*.72)})
    }
  }
  function cinders(dt:number){
    for(let i=jets.length-1;i>=0;i--){
      const q=jets[i]
      q.age+=dt
      if(q.age>=q.life||q.p.y<=q.floor){jets.splice(i,1);continue}
      q.v.y-=dt*18;q.v.multiplyScalar(Math.exp(-dt*.51))
      const k=q.scale*(1-q.age/q.life)
      const stride=Math.max(.08,k*.49)
      const steps=Math.min(4,Math.ceil(dt*q.v.length()/stride))
      for(let j=0;j<steps;j++){
        q.p.addScaledVector(q.v,dt/steps)
        if(k<.087)continue
        const v=q.v.clone().multiplyScalar(.037)
        fx.puff(q.p,v,(1.12+rand()*.88)*k,.52+rand()*.51,3,.81)
        if(j===0){
          fx.puff(q.p,v.clone(),k*(.63+rand()),.234,0,.94)
          fx.shard(q.p,q.v.clone().multiplyScalar(.71).add(radial(3,rand()*3)),.036,.32,.04,0xffad47,q.floor,.24,1)
        }
      }
    }
  }
  function burst(p:T.Vector3,k=1){
    fans(p,k,Math.round(k*6))
    fx.flash(p,740*k*k,.49)
    fx.puff(p,vec(0,1,0),6.48*k,.213,5,1.14)
    for(let i=0;i<19;i++){
      const v=radial(k*(2+rand()*6),k*(2+rand()*7))
      const point=p.clone().addScaledVector(v,.082)
      fx.puff(point,v,(2.86+rand()*3.42)*k,.91+rand()*1.37,0,.953,rand()*.151)
    }
    const floor=lot.floor(p.x,p.z)
    for(let j=0;j<8;j++){
      const dir=radial((10+rand()*14)*k,rand()*18*k)
      for(let i=0;i<7;i++){
        const speed=dir.clone().multiplyScalar(.47+i*.105)
        const v=speed.clone().add(radial(rand()*3,(rand()-.5)*4))
        fx.shard(p,v,.015+rand()*.019,.2+rand()*.39,.019,rand()>.5?0xff9b26:0xffcc66,floor,.4+rand()*.792,1)
      }
      fx.puff(p,dir.clone().multiplyScalar(.57),2.14*k,1.64,3,.72,.111)
    }
    for(let i=0;i<14;i++)fx.puff(p,radial((12+rand()*4)*k,.35),1.64*k,.663,1,.45)
    shake=Math.max(shake,clamp(23*k/(p.distanceTo(stage.camera.position)+4),.14,1.3))
  }
  function windowHit(p:T.Vector3,broken:boolean){
    glass.emit(p,lot.floor(p.x,p.z),broken?.59:.246,broken?33:7)
  }
  function ricochet(p:T.Vector3,k=1){
    fx.flash(p,16*k,.086)
    fx.puff(p,vec(0,.46,0),.56*k,.138,5,.94)
    fx.puff(p,radial(.39,1.77),.92*k,.673,1,.67)
    for(let i=0;i<9;i++){
      fx.shard(p,radial(3+rand()*9,rand()*9),.016,.125,.014,0xffbc5e,p.y-3,.16+rand()*.221,1)
    }
  }
  function chips(p:T.Vector3,base:number,count:number,metal:boolean,scale=1){
    for(let i=0;i<count;i++){
      const r=(.024+rand()**3*.32)*scale
      const colors=metal?steel:dust
      fx.shard(p,radial(rand()*14*scale,(-.21+rand())*21*scale),
        r*(metal?1.33:1),r*.71,r*(metal?.25:.77),colors[i%colors.length],base,2.19+rand()*2.9)
    }
  }
  function splash(p:T.Vector3,y:number){
    run(cascade(p,y))
    for(let i=0;i<52;i++){
      const v=radial(4+rand()*13,-1+rand()*12)
      fx.puff(p.clone().addScaledVector(v,.124),v,1.76+rand()*3.9,1.15+rand()*1.37,2,.41,rand()*.38)
    }
    for(let i=0;i<680;i++){
      const v=radial(3+rand()**1.87*18,rand()*23-7)
      const s=.019+rand()**2*.073
      fx.shard(p.clone().addScaledVector(v,.189),v,s,s*(1.1+rand()*4),s*.91,spray[i%4],y,1.31+rand()*2.53,2)
    }
    for(let j=0;j<26;j++){
      const u=p.clone().add(radial(2+rand()*10,0))
      u.y=y+.11
      fx.puff(u,radial(2,1+rand()*5),1.81+rand()*2.87,1.4,2,.74,.81+rand()*.94)
    }
  }
  function shear(p:T.Vector3){
    if(p.distanceToSquared(stage.camera.position)>232**2)return
    glass.emit(p,ground(p.x,p.z),.9,64)
    for(let i=0;i<3;i++)fx.puff(p.clone().add(radial(rand()*1.6,rand()*1.7)),radial(4,rand()*4-2),2.72+rand()*4.6,1.32+rand()*1.49,i%3?4:1,.36,rand()*.23)
  }
  // A falling facade pushes air and powdered concrete out past its edges.
  // Start at the impact and send a low front across the road. Slower eddies
  // roll up behind it, catching sunlight long after the glass has landed.
  function plume(p:T.Vector3,base:number,mass:number,speed:number){
    const size=Math.cbrt(mass/.48)
    const force=clamp((speed-3)*.043+size*.022,.36,1.52)
    const spread=clamp(size*.56,2,15)
    const onStreet=p.y-base<5
    const far=p.distanceToSquared(stage.camera.position)>176**2
    const n=Math.round((far?6:10)+force*4)
    const seed=rand()*6.28
    for(let i=0;i<n;i++){
      const a=seed+(i+rand()*.72)*6.28/n,dx=Math.cos(a),dz=Math.sin(a)
      const r=spread*(.25+rand()*.76)
      const src=p.clone().add(vec(dx*r,rand()*2.4,dz*r))
      if(onStreet)src.y=base+.46+rand()*1.25
      const push=force*(onStreet?9+rand()*9:4+rand()*9)
      const rise=onStreet?1.36+rand()*2.6:rand()*4.8-2
      const span=(5.3+rand()*5.8)*force
      fx.puff(src,vec(dx*push,rise,dz*push),span,3.4+rand()*2.34,6,.72,rand()*.18)
      if(i%2)continue
      const v=vec(dx*push*.58,(2.6+rand()*6.2)*force,dz*push*.58)
      fx.puff(src,v,span*1.13,4.5+rand()*2.66,6,.64,.17+rand()*.53)
      if(!far&&force>.58)glass.emit(src,base,force*.89,24)
    }
  }
  function impact(p:T.Vector3,speed:number,mass=95){
    const scale=clamp(Math.cbrt(mass/170),.16,1)
    const k=clamp(speed/11,.36,1.62)*scale
    const base=ground(p.x,p.z)
    if((mass>92&&speed>7.6)||(mass>410&&speed>4.2))plume(p,base,mass,speed)
    if(p.distanceToSquared(stage.camera.position)>256**2)return
    const big=speed>10&&mass>52
    const pulse=big?Math.min(2.36,speed/9)*scale:k
    const count=big?12:3
    if(big||k>.66&&speed>8)fans(p,pulse*.73,big?4:2)
    for(let i=0;i<count;i++){
      const v=radial(pulse*(4+rand()*10),pulse*(1.5+rand()*4))
      const u=p.clone().addScaledVector(v,big?.25:.088)
      fx.puff(u,v,(2.2+rand()*4.8)*pulse,(big?2.9:1.15)+rand()*1.11,1,.49,rand()*.47)
      if(big&&i%2)fx.puff(u.clone(),radial(pulse*4,1.4+rand()*5),pulse*(3+rand()*4),2.8+rand()*1.7,4,.33,rand()*.8)
    }
    glass.emit(p,base,pulse,big?198:Math.ceil(34*scale))
    chips(p,base,Math.ceil(6*k),false,k*.84)
    shake=Math.max(shake,.21*k/(1+p.distanceTo(stage.camera.position)*.017))
  }
  function breakApart(t:Target,point:T.Vector3){
    const flat=ground(t.x,t.z)
    const unsupported=t.parent&&lot.broken.has(t.parent)
    const base=t.kind==='building'||unsupported?flat:t.kind==='fuel'?flat+.18:t.deck??t.bottom
    const hit=point.clone()
    const center=middle(t)
    const size=t.radius
    if(t.kind==='tank'){
      burst(hit,.67)
      splash(center,base)
      chips(center,base,63,true)
    }else if(t.kind==='mast'||t.kind==='light'||t.kind==='sign'||t.kind==='hydrant'){
      chips(hit,flat,18,t.kind!=='mast',.67)
      if(t.kind==='hydrant')for(let j=0;j<45;j++)fx.puff(hit,radial(1.85,4+rand()*8),.93+rand(),1.27,2,.82,j*.031)
    }else if(t.kind==='building'||t.kind==='bridge'||t.kind==='viaduct'||t.kind==='pylon'){
      burst(hit,.94)
      const high=t.top-hit.y
      chips(hit,flat,96,false)
      glass.emit(hit,flat,1.55,144)
      for(let i=0;i<Math.min(76,14+size*(t.kind==='building'?1.57:.54));i++){
        const a=t.points[i%t.points.length],b=t.points[(i+1)%t.points.length],f=rand()
        const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
        const c=vec(x,Math.max(hit.y,ground(x,z))+.36,z)
        const v=vec(x-t.x,0,z-t.z).normalize().multiplyScalar(rand()*8+2);v.y=1.3+rand()*4.14
        fx.puff(c,v,clamp(size*.26,2,4.3)+rand()*2.12,1.45+rand()*1.72,1,.56,.11+rand()*.78)
        if(i%4===0){
          c.y=hit.y+Math.min(high,5.6)*rand()
          chips(c,flat,6,false)
          fx.puff(c,radial(3.5,1.8),4.13,2.36,3,.49,rand()*.48)
          glass.emit(c,flat,.69,27)
        }
      }
      shake=Math.max(shake,.49)
    }else{
      center.y=t.kind==='fuel'?flat+2:center.y
      const scale=t.kind==='fuel'?1.56:t.kind==='car'?.89:.71
      burst(center,scale);chips(center,base,78,true,scale)
      if(t.kind==='fuel'){
        for(let i=0;i<19;i++)fx.puff(center,radial(4+rand()*5,9+rand()*16),7+rand()*6,3.09,0,1,.121+rand()*.34)
      }
      fire.push({p:center,life:8+rand()*8,age:0,next:0,size:scale,parent:t.parent,base:flat+.44,fall:0})
    }
    if(!stage.reduce.matches&&t.kind!=='freight'&&t.kind!=='generator')slow=Math.max(slow,.155)
  }
  function tick(dt:number,real:number){
    shake*=Math.exp(-dt*4.75);slow=Math.max(0,slow-real)
    for(let i=ongoing.length-1;i>=0;i--){
      const x=ongoing[i]
      x.age+=dt
      if(x.age>=x.run.duration){x.run.dispose();ongoing.splice(i,1)}
      else x.run.advance(x.age)
    }
    for(let i=fire.length-1;i>=0;i--){
      const f=fire[i]
      f.age+=dt;f.next-=dt
      if(f.age>f.life){fire.splice(i,1);continue}
      if(f.parent&&lot.broken.has(f.parent)){
        f.fall+=dt*18
        f.p.y=Math.max(f.base,f.p.y-f.fall*dt)
      }
      if(f.next>0||f.p.distanceToSquared(stage.camera.position)>165**2)continue
      const k=f.size*clamp((f.life-f.age)*.38,.09,1)
      f.next=.138
      fx.puff(f.p.clone().add(radial(rand()*1.5,.21)),radial(1.5,3.4),k*(2.25+rand()),1.42,0,.86)
      fx.puff(f.p,radial(2,6.48),k*(3.26+rand()*2.2),4.93,3,.86,.28)
    }
    cinders(dt);glass.tick(dt);fx.tick(dt,stage.camera)
  }
  function reset(){
    for(const {run}of ongoing)run.dispose()
    jets.length=fire.length=ongoing.length=0
    glass.clear();fx.reset();shake=slow=0
  }
  return {fx,windowHit,shear,impact,breakApart,burst,ricochet,tick,reset,
    get shake(){return shake},get rate(){return slow>0?.51:1},
    dispose(){reset();glass.dispose();fx.dispose()},
  }
}
