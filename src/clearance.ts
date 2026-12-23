import type {XY} from './terrain'

export type CollisionResponse={vx:number;vz:number;omega:number;mass:number;received?:number;local?:XY;energy?:number;travel?:number}
// Set on first contact, before another physics substep sees this object.
export type Deflection={direction:number;speed:number;side:number;elapsed:number}
export type Box = {yielded?:Deflection;onYield?:(impact:Deflection)=>void;p:XY;angle:number;width:number;length:number;reason:string;motion?:CollisionResponse;speed?:number}
// Project both chassis onto the two axes of each box. A cyclist or
// pedestrian can be represented with the same test and much smaller extents.
export function overlaps(p:XY,angle:number,len:number,w:number,b:Box){
  if(b.yielded)return false
  const dx=b.p[0]-p[0],dz=b.p[1]-p[1]
  const h=b.length,r=b.width
  if(dx*dx+dz*dz>(len+h)**2+(w+r)**2+2)return false
  const sx=Math.sin(angle),sz=Math.cos(angle)
  const c=Math.cos(b.angle),s=Math.sin(b.angle)
  const dot=Math.abs(s*sx+c*sz),cross=Math.abs(s*sz-c*sx)
  return Math.abs(dx*sx+dz*sz)<len+h*dot+r*cross&&
    Math.abs(dx*sz-dz*sx)<w+r*dot+h*cross&&
    Math.abs(dx*s+dz*c)<h+len*dot+w*cross&&
    Math.abs(dx*c-dz*s)<r+w*dot+len*cross
}
