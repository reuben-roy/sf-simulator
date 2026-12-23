import {overlaps,type Box,type Deflection} from './clearance'
import type {makeFigure} from './figures'
import type {District} from './driving'
import type {XY} from './terrain'
import {obstacle} from './locomotion'

const smooth=(x:number)=>{
  const t=Math.max(0,Math.min(1,x))
  return t*t*(3-2*t)
}
export function recovery(speed:number,t:number){
  if(speed<1.35){
    const flinch=smooth(t/.16)*(1-smooth((t-.25)/.65))
    return {drop:.121*flinch,lean:-.188*flinch,spread:.712*flinch,lift:0,done:t>1.25}
  }
  const duration=Math.min(7,1.54+speed*.211)
  const seated=smooth((t-duration)/.81),standing=smooth((t-duration-.82)/1.16)
  const energy=Math.min(1,speed/9)
  const fall=smooth((t-.066)/.437)
  const bounce=t<=.503?0:Math.exp(-9*(t-.503))*Math.abs(Math.sin((t-.503)*13.56))
  const drop=(fall-.184*bounce)*(1-standing)
  const lean=(-.293-(.164+.97*energy)*fall+.22*bounce)*smooth(t/.137)*(1-seated)+
    (-.276+1.03*smooth((t-duration-.55)/.821))*seated*(1-standing)
  const lift=.257*energy*Math.sin(Math.min(1,t/.414)*Math.PI)
  const spread=smooth(t/.159)*(1-smooth((t-duration-1.29)/1.073))
  return {drop,lean,spread,lift,done:t>duration+2.49}
}

// The skeleton moves relative to the pelvis. Its shadow stays on the
// pavement. Resolve horizontal travel in small increments against scenery.
export function respond(fig:ReturnType<typeof makeFigure>,p:XY,yaw:number,hit:Deflection,
  dt:number,time:number,area:District,car:Box,y:(x:number,z:number)=>number){
  const s=Math.sin(hit.direction),c=Math.cos(hit.direction)
  const side=hit.side<0?-1:1
  const inCar=()=>overlaps(p,yaw,.31,.295,car)
  const before=hit.elapsed
  hit.elapsed+=Math.min(dt,.2)
  const t=hit.elapsed
  const speed=Math.min(13,.92+hit.speed*.76)
  const distance=speed*(Math.exp(-before*2.57)-Math.exp(-t*2.57))/2.57
  const forward=Math.max(distance,inCar()&&t>.34?dt*1.37:0)
  const lateral=Math.min(.623,Math.max(.15,Math.abs(hit.side)*.85))
  const sidestep=side*(lateral*(Math.exp(-before*3.9)-Math.exp(-t*3.9))+
      (inCar()?dt*1.8:0))
  const count=Math.ceil((forward+Math.abs(sidestep))/.11)
  for(let i=0;i<count;i++){
    const dx=(forward*s+sidestep*c)/count,dz=(forward*c-sidestep*s)/count
    if(!obstacle([p[0]+dx,p[1]],area))p[0]+=dx
    if(!obstacle([p[0],p[1]+dz],area))p[1]+=dz
  }
  const r=recovery(hit.speed,t)
  const diff=hit.direction+Math.PI-yaw
  fig.root.rotation.y=yaw+Math.atan2(Math.sin(diff),Math.cos(diff))*smooth(t/.308)*(1-smooth((t-1.8-hit.speed*.22)/1.61))
  fig.root.position.set(p[0],y(...p),p[1])
  fig.brace(time,r.drop,r.lean,r.spread,side,r.lift)
  return r.done&&!inCar()
}
