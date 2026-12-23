import type {Batch} from './geometry'
import { surface } from './geometry'
import {gauge,hasTracks,stations,trackCenter,trackPoint} from './rail'
import { along,type Road } from './terrain'

export function trackwork(r:Road,m:Batch,lo:number,hi:number,near:boolean){
  if(!hasTracks(r))return
  const point=(t:number,d:number,h:number)=>surface(...along(r,t,d),h)
  const n=near?1.45:4.1
  for(let i=lo;i<hi;i+=n){
    const end=Math.min(i+n,hi)
    for(const side of [-1,1]){
      const center=side*trackCenter
      const strip=(at:number,span:number,h:number,col:number)=>{
        const u=center+at-span/2,v=u+span
        m.quad(point(i,u,h),point(end,u,h),point(end,v,h),point(i,v,h),col)
      }
      strip(0,.28,.083,0x524f48)
      strip(0,.088,.087,0x211f1b)
      for(const s of [-1,1]){
        const rail=s*gauge/2
        strip(rail,.258,.084,0x3d3b36)
        strip(rail,.143,.086,0x282828)
        strip(rail+s*.038,.071,.091,0xb7b4a6)
        if(near){
          strip(s*.064,.027,.091,0x9b8d77)
          strip(rail+s*.019,.017,.093,0xe1ddce)
          strip(rail-s*.054,.022,.091,0x6b6662)
        }
      }
      if(near&&Math.floor(i/n)%3===0) {
        const t=(end+i)*.5
        for(const s of [-1,1])m.rod(point(t,center+s*.274,.079),point(t,center+s*.274,.088),.117,0x524b45,16)
      }
    }
  }
  for(const s of stations){
    if(s.x<Math.min(r.a[0],r.b[0])||s.x>Math.max(r.a[0],r.b[0]))continue
    for(const dir of [-1,1]){
      const base=(h:number)=>surface(...trackPoint(s.x-4.74*dir,dir*5.95),h)
      m.rod(base(.15),base(3.29),.042,0x47614d,9)
      m.rod(base(1.4),base(1.99),.047,0xe6b933,9)
      m.rod(base(2.49),base(2.84),.226,0x81241d,8)
      m.rod(base(2.85),base(2.9),.227,0xffdf92,8)
    }
  }
}
