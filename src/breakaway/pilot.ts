import {Vector3 as Vec} from 'three'
import {Space,angle,clamp,heading,middle,smooth,type Hit} from './space'

export type Motion='foot'|'fall'|'chute'|'suit'|'hook'
export type Axes={forward:number;right:number;sprint:boolean}
export const neutral:Axes={forward:0,right:0,sprint:false}
export type Tether={point:Vec;key?:object;age:number;distance:number}
export class Pilot{
  p=new Vec()
  v=new Vec()
  mode:Motion='foot'
  tether?:Tether
  yaw=0
  pitch=0
  facing=0
  bank=0
  incline=0
  pace=0
  phase=0
  glide=0
  drop=0
  airtime=0
  hooks=0
  chutes=0
  flights=0
  landing=0
  moving=0
  private grace=0
  private suitSpeed=0
  constructor(public space:Space){}
  reset(p:Vec,yaw:number,pitch:number,air=false){
    this.p.copy(p);this.v.set(0,0,0)
    this.yaw=this.facing=yaw;this.pitch=pitch
    this.mode=air?'fall':'foot';this.tether=undefined
    this.pace=this.incline=this.bank=this.landing=this.airtime=this.grace=this.suitSpeed=this.moving=0
  }
  get airborne(){return this.mode!=='foot'}
  // The chute and the wingsuit can be exchanged in flight as often as
  // desired. Neither consumes an item or writes to a resident's inventory.
  canopy(){
    this.tether=undefined
    if(this.mode==='foot'){
      this.mode='fall';this.v.y=8.6;this.grace=.12
    }else if(this.mode==='chute'){
      this.mode='fall';this.v.y=Math.min(-2,this.v.y)
    }else{
      this.mode='chute';this.chutes++
      this.v.y=clamp(this.v.y*.24,-2.3,5.5)
      this.grace=.1
    }
  }
  wings(){
    this.tether=undefined
    if(this.mode==='suit'){this.mode='fall';return}
    const launch=this.mode==='foot'||this.mode==='hook'
    this.mode='suit'
    this.suitSpeed=clamp(this.v.length()+4,launch?26:18,48)
    if(launch){
      this.v.copy(heading(this.yaw)).multiplyScalar(this.suitSpeed*.6)
      this.v.y=12
    }
    this.grace=launch?.45:.1;this.flights++
    this.facing=this.yaw
  }
  cut(lift=false){
    this.tether=undefined;this.mode='fall'
    if(lift){
      const f=heading(this.yaw)
      this.v.x=this.v.x*.34+f.x*10
      this.v.z=this.v.z*.34+f.z*10
      this.v.y=clamp(11+this.v.y*.45,10,24)
      this.grace=.22
    }
  }
  grapple(aim:Hit){
    if(this.tether){this.cut();return 'cut'}
    const origin=this.p.clone();origin.y+=1.57
    let picked=aim
    // A small cone catches rooftop lips when aiming against the sky. It
    // must have a clear line to the same building, even from behind cover.
    if(!aim.target&&aim.distance>155){
      let best=.916
      const forward=heading(this.yaw,this.pitch)
      for(const t of this.space.targets.values()){
        const goal=middle(t)
        goal.y=t.top-.2
        const line=goal.clone().sub(origin),length=line.length()
        if(length>160||length<5)continue
        const dot=line.normalize().dot(forward)
        if(dot<=best)continue
        const hit=this.space.cast(origin,line,length+.6,undefined,false)
        if(hit.target===t){picked=hit;best=dot}
      }
    }
    const point=picked.point.clone(),t=picked.target
    if(!t&&picked.distance>=155||point.distanceTo(origin)>164||point.distanceTo(origin)<1.65)return 'miss'
    if(t&&t.top-point.y<14&&point.y<=t.top)point.y=t.top+.04
    const line=point.clone().sub(origin),d=line.length()
    const direct=this.space.cast(origin,line.normalize(),d)
    // When releasing a mount the cable can clear its short pedestal.
    if(direct.target&&direct.target!==t&&direct.distance<d-.7&&
        !(direct.target.kind==='turret'&&direct.target.top<origin.y+.1&&point.y>origin.y)){
      if(direct.distance<1.6)return 'miss'
      picked=direct;point.copy(direct.point)
    }
    this.tether={point,key:picked.target?.key,age:0,distance:point.distanceTo(origin)}
    this.mode='hook';this.hooks++
    this.v.y=Math.max(this.v.y,5)
    this.grace=.22
    return 'hook'
  }
  tick(seconds:number,input:Axes){
    const n=Math.max(1,Math.ceil(Math.min(.12,seconds)*220)),dt=Math.min(.12,seconds)/n
    for(let i=0;i<n;i++)this.step(dt,input)
  }
  private step(dt:number,{forward,right,sprint}:Axes){
    const p=this.p,v=this.v,mode=this.mode
    const sin=Math.sin(this.yaw),cos=Math.cos(this.yaw)
    const ix=sin*forward-cos*right,iz=cos*forward+sin*right
    this.grace=Math.max(0,this.grace-dt)
    this.landing*=Math.exp(-dt*7)
    let desired=this.yaw,roll=0,angleOfAttack=0
    if(mode==='hook'&&this.tether){
      const t=this.tether
      t.age+=dt
      const u=t.point.x-p.x,w=t.point.z-p.z,y=t.point.y-p.y-.76,dist=Math.hypot(u,y,w)
      if(dist<2.08||t.age>t.distance/30+.62||t.key&&this.space.broken.has(t.key)){
        this.cut(true)
      }else{
        const speed=Math.min(52,20+dist*1.78,14+t.age*103)/dist
        v.x=smooth(v.x,u*speed-right*cos*7,20,dt)
        v.z=smooth(v.z,w*speed+right*sin*7,20,dt)
        v.y=smooth(v.y,y*speed+(t.age<.21?11:2.4),19,dt)
        desired=Math.atan2(u,w);angleOfAttack=.42;roll=-right*.32
      }
    }else if(mode==='suit'){
      const turning=angle(this.yaw-this.facing)
      const slope=clamp(this.pitch*.83-forward*.17,-1.14,.66)
      const dive=Math.max(0,-slope),flare=Math.max(0,slope)
      const speed=this.suitSpeed=clamp(this.suitSpeed+dt*(5+22*dive-26*flare-.0068*this.suitSpeed**2),13,54)
      const lift=flare*clamp((speed-14)*2,0,32)
      const course=this.yaw-right*.33
      const h=speed*Math.cos(slope)
      v.x=smooth(v.x,h*Math.sin(course),4.65,dt)
      v.z=smooth(v.z,h*Math.cos(course),4.65,dt)
      const vy=lift-2.3-.033*speed+speed*Math.sin(Math.min(slope,0))-Math.max(0,19-speed)*1.04
      v.y=smooth(v.y,vy,this.grace>.12?1.35:5,dt)
      desired=course
      roll=clamp(-turning*1.84+right*.55,-1.04,1.04)
      angleOfAttack=1.39-Math.atan2(v.y,Math.max(.1,h))
      this.glide+=dt*Math.hypot(v.x,v.z)
    }else if(mode==='chute'){
      const speed=6.1+forward*5.9
      v.x=smooth(v.x,speed*sin-right*cos*6.2,3.2,dt)
      v.z=smooth(v.z,speed*cos+right*sin*6.2,3.2,dt)
      v.y=smooth(v.y,-2.47-Math.max(0,forward)*1.86,4.8,dt)
      roll=clamp(-angle(this.yaw-this.facing)*.8+right*.27,-.36,.36)
      angleOfAttack=-.15
    }else if(mode==='foot'){
      const speed=(sprint?10.8:6.45)/Math.max(1,Math.hypot(ix,iz))
      v.x=smooth(v.x,ix*speed,17,dt);v.z=smooth(v.z,iz*speed,17,dt);v.y=0
      if(Math.hypot(ix,iz)>.05)desired=Math.atan2(ix,iz)
      this.phase+=Math.hypot(v.x,v.z)*dt*1.94
    }else{
      v.x=smooth(v.x,ix*10,2.1,dt);v.z=smooth(v.z,iz*10,2.1,dt)
      v.y=Math.max(-48,v.y-24*dt)
      angleOfAttack=clamp(-v.y*.018,-.16,.71)
    }
    this.facing+=angle(desired-this.facing)*(1-Math.exp(-dt*(mode==='foot'?14:6.5)))
    this.incline=smooth(this.incline,angleOfAttack,8,dt)
    this.bank=smooth(this.bank,roll,6.1,dt)
    this.moving=smooth(this.moving,mode==='foot'?clamp(v.length()*.275,0,1):0,10,dt)
    const old=p.y
    p.addScaledVector(v,dt)
    this.space.slide(p,v,.28,mode==='suit'?1.13:1.74)
    const floor=this.space.height(p.x,p.z,Math.max(old,p.y)+(mode==='foot'?.38:.085))
    this.drop=Math.max(0,p.y-floor)
    if(p.y<=floor+.019||mode==='foot'&&p.y-floor<.45){
      p.y=floor
      if(mode!=='foot'&&mode!=='hook'&&v.y<=0&&this.grace===0){
        this.landing=clamp(-v.y/14,0,1)
        this.mode='foot';this.airtime=0
        v.x*=.61;v.z*=.61
      }
      v.y=Math.max(0,v.y)
    }else if(mode==='foot')this.mode='fall'
    if(this.airborne)this.airtime+=dt
    this.pace=v.length()
  }
}
