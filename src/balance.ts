import type {VehicleState,District} from './driving'
import {clamp,surfaceAt,underfoot} from './suspension'

export const wheelBase=1.108

// Heading grows to the left in street space. A positive rotation around
// the bike's forward axis sends its *top* to the right.
export function bank(current:number,lateral:number,dt:number){
  const desired=clamp(-Math.atan(lateral/9.81)*.766,-.325,.325)
  const recovery=current*desired<0||Math.abs(desired)<Math.abs(current)
  return current+(desired-current)*(1-Math.exp(-dt*(recovery?13:8.2)))
}

export function bikeMount(v:VehicleState,area:District){
  const [x,z]=v.p,c=Math.cos(v.yaw),s=Math.sin(v.yaw)
  const near=underfoot(area,v.p,3)
  const contact=(forward:number,left:number)=>surfaceAt(x+s*forward+c*left,z+c*forward-s*left,near,.342).h
  const front=.34+.2*Math.cos(v.steer)
  const lateral=.2*Math.sin(v.steer)
  const up=contact(front,lateral),down=contact(-.568,0)
  // Balance about the two tire patches. A steep cross-street slopes
  // beneath the bicycle without rolling it over toward the gutter.
  const grade=(up-down-lateral*Math.sin(v.roll))/(front+.568)
  const pitch=-Math.atan(grade)
  return {height:down+.568*grade+.003,pitch,roll:v.roll}
}
