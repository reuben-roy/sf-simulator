import {collides} from './buildings'
import {onLand,type XY} from './terrain'
import {landmarkBounds} from './landmarks'
import {plazaObstacle} from './plaza'
import {civicObstacle} from './civic'
import {portObstacle} from './embarcadero'
import {byRails} from './cove'
import {inFountain} from './concourse'
import {duneBarrier} from './shore'
import {inCourt} from './kiln-court'
import {gardenObstacle} from './bay-grid'
import {withinGarden} from './hill-parcels'
import {parkedModel,bodies,type Body} from './lineup'
import {clamp} from './suspension'
import type {Parked} from './lanes'
import type {District} from './driving'
import type {Box,CollisionResponse} from './clearance'

export type Boundary=Box&{slot?:Parked;round?:number;line?:boolean}
export type Hit={
  normal:XY
  contact:XY
  depth:number
  target:Boundary
}
export function carBox(p:XY,angle:number,id:Body):Box{
  const size=bodies[id]
  return {p,angle,width:size.width*.5-.022,length:size.length*.5-.055,reason:'Car'}
}

export function obstacles(area:District,[x,z]:XY,within=12,sight=within){
  const found:Boundary[]=[]
  const near=(q:XY,r:number)=>(q[0]-x)**2+(q[1]-z)**2<(r+within)**2
  for(const c of area.houses){
    if((x-c.x)**2+(z-c.z)**2>(within+c.r)**2)continue
    const pts=c.points
    for(let i=0,j=pts.length-1;i<pts.length;j=i++){
      const [ax,az]=pts[j],[bx,bz]=pts[i]
      if(Math.max(ax,bx)<x-within||Math.min(ax,bx)>x+within||Math.max(az,bz)<z-within||Math.min(az,bz)>z+within)continue
      const dx=bx-ax,dz=bz-az
      const length=.5*Math.hypot(dx,dz)
      if(length>.003)found.push({p:[(ax+bx)/2,(az+bz)/2],angle:Math.atan2(dx,dz),width:0,length,reason:'Building',line:true})
    }
  }
  for(const o of landmarkBounds)if(near(o.p,o.length+o.width))found.push(o)
  for(const slot of area.parked){
    if(!near(slot.p,3.8))continue
    const spec=bodies[parkedModel(slot)]
    found.push({p:slot.p,angle:slot.angle,width:spec.width*.5-.022,length:spec.length*.5-.045,slot,motion:slot.motion,reason:'Parked vehicle'})
  }
  if(area.trunks)for(const t of area.trunks)if(near(t,.38))found.push({p:t,angle:0,width:.165,length:.165,round:.165,reason:'Tree'})
  if(area.posts)for(const b of area.posts)if(near(b.p,b.length+.2))found.push(b)
  if(area.dynamic)for(const o of area.dynamic)if(near(o.p,o.length+2+(o.reason==='Pedestrian'?sight-within:0)))found.push(o)
  return found
}

// Rounded rectangular hulls. The first four separating axes handle flat
// contacts. A fifth axis resolves the arc at a pair of nearby corners.
export function touch(a:Box,b:Boundary):Hit|undefined{
  if(a.yielded||b.yielded)return
  const px=a.p[0]-b.p[0],pz=a.p[1]-b.p[1]
  const reach=a.length+b.length+a.width+b.width
  if(Math.abs(px)>reach||Math.abs(pz)>reach)return
  const s=Math.sin(a.angle),c=Math.cos(a.angle),u=Math.sin(b.angle),v=Math.cos(b.angle)
  const r1=Math.min(.238,a.width*.32)
  const r2=b.round??(b.line?0:Math.min(.19,b.width*.56))
  const aw=a.width-r1,al=a.length-r1,bw=b.width-r2,bl=b.length-r2
  const r=r1+r2
  let depth=Infinity,nx=0,nz=0
  function axis(x:number,z:number){
    const sep=px*x+pz*z
    const a0=aw*Math.abs(x*c-z*s)+al*Math.abs(x*s+z*c)
    const b0=bw*Math.abs(x*v-z*u)+bl*Math.abs(x*u+z*v)
    const d=a0+b0+r-Math.abs(sep)
    if(d<=0)return false
    if(d<depth){
      const sign=sep>=0?1:-1
      depth=d;nx=x*sign;nz=z*sign
    }
    return true
  }
  if(!axis(c,-s)||!axis(s,c)||!axis(v,-u)||!axis(u,v))return
  const awx=clamp(-px*c+pz*s,-aw,aw),alz=clamp(-px*s-pz*c,-al,al)
  const qx=px+c*awx+s*alz,qz=pz-s*awx+c*alz
  const bwx=clamp(qx*v-qz*u,-bw,bw),blz=clamp(qx*u+qz*v,-bl,bl)
  const x=qx-v*bwx-u*blz,z=qz+u*bwx-v*blz
  const d=x*x+z*z
  if(d>.000001){
    const inv=1/Math.sqrt(d)
    if(!axis(x*inv,z*inv))return
  }
  // Clip the supported faces on the tangent. Head-on contacts should
  // push through the middle even if both bumpers are exactly parallel.
  function span(C:number,S:number,w:number,l:number,dir:number){
    const side=nx*C-nz*S,fore=nx*S+nz*C
    const x=Math.abs(side)<.026?0:Math.sign(side)*w*dir
    const z=Math.abs(fore)<.026?0:Math.sign(fore)*l*dir
    return [x*fore-z*side,(Math.abs(side)<.026?w:0)+(Math.abs(fore)<.026?l:0)]
  }
  const [a0,da]=span(c,s,aw,al,-1),[b0,db]=span(v,u,bw,bl,1)
  const b1=b0-(px*nz-pz*nx)
  const t=(Math.max(a0-da,b1-db)+Math.min(a0+da,b1+db))*.5
  const reachA=aw*Math.abs(nx*c-nz*s)+al*Math.abs(nx*s+nz*c)+r1
  return {normal:[nx,nz],contact:[t*nz-reachA*nx,-t*nx-reachA*nz],depth,target:b}
}
function barrier(x:number,z:number){
  if(!onLand(x,z))return 'Waterfront'
  if(plazaObstacle(x,z)||inFountain(x,z)||byRails(x,z)||inCourt(x,z)||gardenObstacle(x,z)||withinGarden(x,z)||duneBarrier(x,z)||portObstacle(x,z)||civicObstacle(x,z))return 'Landmark'
  return ''
}
function boundary(a:Box){
  const [x,z]=a.p,s=Math.sin(a.angle),c=Math.cos(a.angle)
  for(const d of [a.length,-a.length,0])for(const k of [0,a.width,-a.width]){
    if(!d&&!k)continue
    const dx=d*s+k*c,dz=d*c-k*s
    const bx=x+dx,bz=z+dz
    const reason=barrier(bx,bz)
    if(!reason)continue
    let nx=0,nz=0
    for(let i=0;i<12;i++){
      const ang=i*Math.PI/6,u=Math.cos(ang),v=Math.sin(ang)
      if(!barrier(bx+.34*u,bz+.34*v)){nx+=u;nz+=v}
    }
    const len=Math.hypot(nx,nz)
    if(len<.01){
      const reach=Math.hypot(dx,dz)
      nx=-dx/reach;nz=-dz/reach
    }else{nx/=len;nz/=len}
    return {normal:[nx,nz] as XY,contact:[dx,dz] as XY,depth:.035,target:{reason,p:[bx,bz] as XY,angle:0,width:0,length:0}}
  }
}

export function deepest(shape:Box,local:Boundary[],checkEdge=true):Hit|undefined{
  let hit:Hit|undefined
  for(const b of local){
    const q=touch(shape,b)
    if(q&&(!hit||q.depth>hit.depth))hit=q
  }
  return hit??(checkEdge?boundary(shape):undefined)
}

export function relaxation(m:CollisionResponse,dt:number,drag:number){
  const dragFactor=Math.max(0,1-dt*drag)
  m.vx*=dragFactor;m.vz*=dragFactor;m.omega*=Math.max(0,1-dt*5.1)
  if(Math.hypot(m.vx,m.vz)<.046){m.vx=0;m.vz=0}
  if(Math.abs(m.omega)<.018)m.omega=0
}


// Cars jolted by an impact coast in the direction of the impulse. They
// cannot be pushed through a row of cars, a curbside tree or a passerby.
export function driftAfterContact(local:Boundary[],dt:number){
  for(const car of local){
    const m=car.motion
    if(!m||(!m.vx&&!m.vz&&!m.omega))continue
    const dx=m.vx*dt,dz=m.vz*dt
    const box:Box={...car,p:[car.p[0]+dx,car.p[1]+dz],angle:car.angle+m.omega*dt}
    let blocked=false
    for(const b of local)if(b!==car){
      const h=touch(box,b)
      if(!h)continue
      const [nx,nz]=h.normal
      const velocity=m.vx*nx+m.vz*nz
      if(velocity<0){
        m.vx-=nx*velocity*1.11;m.vz-=nz*velocity*1.11
        m.omega*=.49
        blocked=true
      }
    }
    if(!blocked){
      if(boundary(box)){
        m.vx=0;m.vz=0;m.omega=0
        continue
      }
      car.p[0]=box.p[0];car.p[1]=box.p[1]
      car.angle=box.angle
      m.travel=(m.travel??0)+dx*Math.sin(car.angle)+dz*Math.cos(car.angle)
      if(car.slot)car.slot.angle=box.angle
    }
    const speed=Math.hypot(m.vx,m.vz)
    const drag=(car.slot?4.88:5.17)/Math.max(.01,speed)+(car.slot?.86:.51)
    relaxation(m,dt,drag)
  }
}

export function readmit(p:XY,yaw:number,body:Body,area:District){
  if(barrier(...p)||collides(area.houses,...p))return false
  const shape=carBox(p,yaw,body)
  const hit=deepest(shape,obstacles(area,p,6))
  return !hit||hit.depth<.025
}
