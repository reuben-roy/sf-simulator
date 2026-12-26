import {surface,type V} from './geometry'
import {ground} from './terrain'
import type {Paving} from './paving'

type Strip=Pick<Paving['street'],'quad'|'triangle'>
type Corner=[point:V,u:number,v:number,height:number]

// A strip is shorter than one 32 m terrain cell, but can cross a sharp
// ridge on either axis. Check those crossings as well as the midpoint.
function bend(a:V,b:V,ha:number,hb:number){
  const dx=b[0]-a[0],dz=b[2]-a[2],start=a[1]-ha,rise=b[1]-hb-start
  const off=(u:number)=>Math.abs(ground(a[0]+dx*u,a[2]+dz*u)-(start+rise*u))>.085
  if(off(.5))return true
  const ix=Math.floor(a[0]/32),iz=Math.floor(a[2]/32)
  if(ix!==Math.floor(b[0]/32)&&off(((ix+Number(dx>0))*32-a[0])/dx))return true
  return iz!==Math.floor(b[2]/32)&&off(((iz+Number(dz>0))*32-a[2])/dz)
}

function splitLength([a,,,ha]:Corner,[b,,,hb]:Corner){
  return bend(a,b,ha,hb)?(a[0]-b[0])**2+(a[2]-b[2])**2:0
}

function midpoint([a,u,v,h]:Corner,[b,s,t,k]:Corner):Corner{
  const height=(h+k)*.5
  return [surface((a[0]+b[0])*.5,(a[2]+b[2])*.5,height),(u+s)*.5,(v+t)*.5,height]
}

// Split only edges which depart from the survey. Neighbours make the
// same decision along a shared edge, including the lip of the sidewalk.
function patch(street:Strip,tint:number,a:Corner,b:Corner,c:Corner,depth=0){
  if(depth<12){
    const ab=splitLength(a,b),bc=splitLength(b,c),ca=splitLength(c,a)
    if(ab||bc||ca){
      if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a]
      else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b]
      const m=midpoint(a,b)
      patch(street,tint,a,m,c,depth+1)
      patch(street,tint,m,b,c,depth+1)
      return
    }
  }
  street.triangle(a,b,c,tint)
}

export function gradedStrip(street:Strip,a:V,b:V,c:V,d:V,tint:number,du:number,dv:number,u:number,edge:number,far=edge){
  if(!bend(a,c,edge,far)&&!bend(a,b,edge,edge)&&!bend(b,c,edge,far)&&!bend(c,d,far,far)&&!bend(d,a,far,edge)){
    street.quad(a,b,c,d,tint,du,dv,0,u)
    return
  }
  const left:Corner=[a,u,0,edge],right:Corner=[c,u+du,dv,far]
  patch(street,tint,left,[b,u+du,0,edge],right)
  patch(street,tint,right,[d,u,dv,far],left)
}

export function curb(trim:Pick<Paving['trim'],'quad'>,a:V,b:V,base:number,top:number,tint:number){
  if(Math.max(Math.abs(a[0]-b[0]),Math.abs(a[2]-b[2]))>.01&&bend(a,b,base,base)){
    const m=surface((a[0]+b[0])*.5,(a[2]+b[2])*.5,base)
    curb(trim,a,m,base,top,tint)
    curb(trim,m,b,base,top,tint)
    return
  }
  trim.quad(a,b,[b[0],b[1]+top-base,b[2]],[a[0],a[1]+top-base,a[2]],tint)
}
