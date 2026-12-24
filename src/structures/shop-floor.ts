import type {Batch,V} from '../geometry'
import {ground,seeded} from '../terrain'
import {type Bounds,type Site,clamp,extent} from './model'

// The ground floor in a cleared bay follows the street grade. A horizontal
// slab across an entire corner can float above the downhill pavement.
export function shopFloor(m:Batch,site:Site,b:Bounds,slot:number){
  const [w,,d]=extent(b)
  const {base,yaw}=site,c=Math.cos(yaw),s=Math.sin(yaw)
  const level=(x:number,z:number)=>ground(base[0]+x*c+z*s,base[2]+z*c-x*s)-base[1]+.171
  const l=b.lo[0],t=b.lo[2],right=b.hi[0],back=b.hi[2]
  const y0=level(l,t),y1=level(right,t),y2=level(l,back),y3=level(right,back)
  if(Math.max(Math.abs(y0),Math.abs(y1),Math.abs(y2),Math.abs(y3))>1.8)return
  const at=(x:number,z:number,off=0):V=>{
    const u=x/w,v=z/d
    return [l+x,off+(y0+u*(y1-y0))*(1-v)+(y2+u*(y3-y2))*v,t+z]
  }
  const r=seeded(Math.round(l*812+t*191)+slot*523)
  const nx=clamp(Math.round(w/.42),1,14),nz=clamp(Math.round(d/.42),1,14)
  const a=w/nx,h=d/nz
  const diner=slot%12===9
  m.quad(at(0,d),at(w,d),at(w,0),at(0,0),0x423e39)
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=i*a,z=j*h
    const rim=i===0||j===0||i===nx-1||j===nz-1
    const tone=rim?0x706356:diner&&(i+j)%2===0?0x605e57:r()<.6?0xb2a28c:0xa79987
    const p=at(x,z+h-.013,.009),q=at(x+a-.013,z+h-.013,.009)
    const u=at(x+a-.013,z,.009),v=at(x,z,.009)
    if(r()<.12){
      const edge=at(x+a*(.24+.5*r()),z,.014)
      const torn=at(x+a-.013,z+h*(.32+.53*r()),.017)
      const split=at(x+a*.51,z+h*.53,.024)
      m.quad(p,q,split,v,tone)
      m.tri(split,edge,v,tone)
      m.tri(q,torn,split,0x897861)
      if(r()<.5)m.tri(edge,torn,at(x+a-.046,z+.013,.065),0xb09e81)
    }else m.quad(p,q,u,v,tone)
  }
  // Low splinters, glass and scraps of paper, confined to the floor.
  if(Math.min(w,d)<1.52)return
  for(let j=0;j<39;j++){
    const x=.33+r()*(w-.66),z=.33+r()*(d-.66),a=r()*Math.PI*2
    const c=Math.cos(a),s=Math.sin(a)
    const p=(u:number,v:number,y:number)=>at(x+u*c-v*s,z+u*s+v*c,y)
    if(j%7===0){
      const fold=.022+r()*.036
      m.quad(p(-.104,.061,.017),p(.023,.096,fold),p(.048,-.092,fold),p(-.088,-.091,.015),0xddc7a5)
      m.tri(p(.023,.096,fold),p(.092,-.041,.02),p(.048,-.092,fold),0x887c6f)
    }else{
      const half=.057+.23*r()**3,w=.016+r()*.067
      const u=p(-half,-w,.014),v=p(half,0,.015),k=p(-half*.23,.011,.028+r()*.055)
      m.tri(u,v,k,j%3?0x4b3830:0x96b3b5)
      m.tri(k,p(-half*.28,w,.015),u,j%3?0x917052:0xc6d2cf)
    }
  }
}
