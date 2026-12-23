import {bodies,parkedModel,type Body} from './lineup'
import type {Boundary,Hit} from './bumpers'
import type {VehicleState} from './driving'
import type {XY} from './terrain'
import {clamp} from './suspension'
import type {CarState} from './handling'

export const mass:Record<Body,number>={
  sedan:1190,hatch:1205,fit:1110,hybrid:1440,cuv:1650,wagon:1580,electric:1990,
  minivan:2020,van:2380,camper:2630,truck:4320,pickup:2220,taxi:1750,suv:2480
}
export function adjustVelocity(v:VehicleState,q:CarState,heading:number,x:number,z:number){
  const s=Math.sin(heading),c=Math.cos(heading)
  v.speed=x*s+z*c
  q.side=x*c-z*s
}

function struck(k:Boundary){
  return k.slot?mass[parkedModel(k.slot)]*1.75:k.reason==='Traffic'?k.length>4?10800:k.length>2.5?2240:1530:0
}

export type Impact={
  strength:number;speed:number;scrape:number;side:number
  local:XY;where:XY;normal:XY;kind:string;id:number
}
export const freshImpact=():Impact=>({strength:0,speed:0,scrape:0,side:0,local:[0,0],where:[0,0],normal:[0,0],kind:'',id:0})

// Inelastic rigid body collision in the horizontal plane. The effective
// mass includes angular inertia about both centres. A tangent impulse
// consumes only the energy a sliding contact can lose to friction.
export function resolveContact(v:VehicleState,q:CarState,h:Hit){
  const {normal:[nx,nz],contact:[rx,rz],depth,target:b}=h
  if(b.yielded)return
  const {width,length}=bodies[q.body]
  const m=mass[q.body]
  const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
  const dx=v.p[0]+rx-b.p[0],dz=v.p[1]+rz-b.p[1]
  const x=v.p[0]+rx,z=v.p[1]+rz
  const person=b.reason==='Pedestrian'
  const omega=q.omega
  const vx=v.speed*s+q.side*c,vz=v.speed*c-q.side*s
  const bvx=b.motion?.vx??(b.speed||0)*Math.sin(b.angle)
  const bvz=b.motion?.vz??(b.speed||0)*Math.cos(b.angle)
  const spin=b.motion?.omega||0
  const relX=vx+omega*rz-bvx-spin*dz,relZ=vz-omega*rx-bvz+spin*dx
  const opening=relX*nx+relZ*nz
  const rubbing=relX*nz-relZ*nx
  // A yielding body carries impulse away rather than correcting the car's
  // position against an infinitely massive wall. Use only the component
  // the driver imparted so a walker cannot charge a stationary driver.
  const sign=b.reason==='Signpost'
  if((sign||person)&&!v.guided){
    const approach=-(vx+omega*rz)*nx-(vz-omega*rx)*nz
    const glance=Math.min(Math.abs(rubbing)*.28,Math.max(0,approach*1.35))
    const load=sign?.38:.08
    const pressing=approach>-.01&&Math.abs(q.gas)>.27
    if(approach>load||pressing){
      const speed=clamp(Math.hypot(Math.max(0,approach),glance),pressing?load:.01,49)
      const side=rx*c-rz*s,fore=rx*s+rz*c
      const other=person?77:28
      const arm=rz*nx-rx*nz
      const inverse=1/(m*(length*length+width*width)*.121)
      const impulse=(sign?Math.max(0,approach)+2.6:Math.max(0,approach))/(1/m+1/other+arm*arm*inverse)
      const jx=nx*impulse,jz=nz*impulse
      const direction=Math.atan2(-nx+.32*vx/(speed+.4),-nz+.32*vz/(speed+.4))
      const motion=b.yielded={speed,side,direction,elapsed:0}
      b.onYield?.(motion)
      adjustVelocity(v,q,v.yaw,vx+jx/m,vz+jz/m)
      q.omega=clamp(q.omega+arm*impulse*inverse,-5.28,5.28)
      // At walking pace a light brush makes a person take a step back.
      // It never retriggers as they reverse direction or clear the car.
      if(sign||speed>=.65){
        q.contacts.push({p:[...b.p],kind:sign?'sign':'person',speed,direction})
        const strength=clamp(.044+speed*(sign?.017:.009),0,sign?.456:.282)
        q.impact={id:q.impact.id+1,speed,strength,scrape:0,local:[side,fore],
          where:[x,z],normal:[nx,nz],kind:b.reason,side:clamp(2*side/width,-1,1)}
        q.shake=Math.max(q.shake,strength)
        q.spring.pitchRate+=clamp((jx*s+jz*c)/m*.132,-.49,.49)
        q.spring.rollRate+=clamp((jx*c-jz*s)/m*.18,-.58,.58)
        if(sign&&speed>3){
          const panel=(fore>0?0:2)+(side>0?0:1)
          q.dents[panel]=clamp(q.dents[panel]+(speed-3)*.017,0,1)
        }
      }
      return
    }
    if(!sign)return
  }
  const secondary=struck(b)
  const nonlinear=(length*length+width*width)*.121
  const inverse=1/(nonlinear*m)
  const otherI=secondary?1/(.489*secondary*(b.length*b.length+b.width*b.width)):0
  const closing=Math.min(49,Math.max(0,-opening))
  const im=1/m+(secondary?1/secondary:0)
  const arm=rz*nx-rx*nz
  const armB=dz*nx-dx*nz
  const normalMass=1/(im+arm*arm*inverse+armB*armB*otherI)
  const restitution=person?0:clamp((closing-.84)*.043,0,b.line?.197:.236)
  const j=closing*(1+restitution)*normalMass
  const ta=rz*nz+rx*nx,tb=dz*nz+dx*nx
  const tangentMass=1/(im+ta*ta*inverse+tb*tb*otherI)
  const friction=b.line?.26:.31
  const afterSlip=rubbing+j*(ta*arm*inverse+tb*armB*otherI)
  const jt=clamp(-afterSlip*tangentMass,-friction*j,friction*j)
  const jx=j*nx+jt*nz,jz=j*nz-jt*nx
  if(j>0){
    adjustVelocity(v,q,v.yaw,vx+jx/m,vz+jz/m)
    q.omega=clamp(omega+inverse*(arm*j+ta*jt),-5.28,5.28)
    if(secondary){
      const r=b.motion??{vx:bvx,vz:bvz,omega:spin,mass:secondary}
      r.vx-=jx/secondary
      r.vz-=jz/secondary
      r.omega=clamp(r.omega-otherI*(armB*j+tb*jt),-4.47,4.47)
      if(closing>1.2){
        const cb=Math.cos(b.angle),sb=Math.sin(b.angle)
        r.local=[dx*cb-dz*sb,dx*sb+dz*cb]
        r.received=(r.received||0)+1
        r.energy=Math.min(1,closing*.077)
      }
      if(b.slot)b.slot.motion=r
      b.motion=r
    }
    const localSide=rx*c-rz*s,localFore=rx*s+rz*c
    const strength=clamp((j/m-.55)/12,0,1)
    if(!person&&closing>1.12&&(q.cool<=0||closing>q.impact.speed*1.28)){
      q.cool=.147
      const local:XY=[localSide,localFore]
      q.impact={id:q.impact.id+1,speed:closing,strength,scrape:Math.abs(rubbing),local,
        where:[x,z],normal:[nx,nz],kind:b.reason,side:clamp(localSide/width*2,-1,1)}
      q.shake=Math.max(q.shake,strength)
      const hitNose=localFore>0?0:2
      const left=clamp(localSide/width*1.32+.5,0,1)
      const amount=strength*clamp((Math.abs(localFore)/length-.18)*3.6,0,1)
      q.dents[hitNose]=clamp(q.dents[hitNose]+amount*left*1.4,0,1)
      q.dents[hitNose+1]=clamp(q.dents[hitNose+1]+amount*(1-left)*1.4,0,1)
      if(localFore>length*.28&&strength>.485)q.windshield=Math.max(q.windshield,(strength-.43)/.57)
      if(strength>.25)q.cut=Math.min(.28,.11+.16*strength)
      q.spring.pitchRate+=clamp((jx*s+jz*c)/m*.071,-1.1,1.1)
      q.spring.rollRate+=clamp((jx*c-jz*s)/m*.11,-1.34,1.34)
    }
    if(!person)q.scuff=Math.max(q.scuff,Math.min(1,Math.abs(rubbing)*.089,closing*.87))
    if(closing>.45||person){
      v.hit=b.reason
      v.blocked=person?.48:.41
    }
  }
  // Position correction never changes kinetic energy.
  const correction=clamp(depth+.00064,0,.154)
  v.p[0]+=nx*correction
  v.p[1]+=nz*correction
}
