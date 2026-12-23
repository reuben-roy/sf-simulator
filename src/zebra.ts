import type {Box} from './clearance'
import {project,type XY} from './terrain'
import type {Batch} from './geometry'
import {surface} from './geometry'

export function precinct(lon:number,lat:number,yaw:number){
  const [cx,cz]=project([lon,lat]),c=Math.cos(yaw),s=Math.sin(yaw)
  const local=(x:number,z:number):XY=>[c*(x-cx)-s*(z-cz),s*(x-cx)+c*(z-cz)]
  const at=(u:number,d:number):XY=>[cx+u*c+s*d,cz-u*s+d*c]
  return {local,at,yaw,cx,cz,c,s}
}
export const port=precinct(-122.393413,37.795541,.638-Math.PI/2)
export const cityCenter=precinct(-122.419215,37.77927,.16+Math.PI/2)
function crossing(block:typeof port,u:number,d:number,len:number){
  const p=block.at(u,d)
  const shape:Box={p,angle:block.yaw,length:len,width:3.29,reason:'Crosswalk'}
  const relative=(x:number,z:number)=>block.local(x,z)
  return {u,d,shape,block,relative}
}
const stripes=[
  crossing(port,5.52,100.038,7.35),crossing(port,2.03,51.631,7.35),
  crossing(cityCenter,-1.378,71.281,5.2)
]

// Give the crosswalk priority on the approach from either sidewalk.
// Traffic already committed to the crossing clears it before the next car.
function inStripe(x:number,z:number,wide:number,extra:number){
  for(const q of stripes){
    const {p,length}=q.shape
    if(Math.abs(x-p[0])>21||Math.abs(z-p[1])>21)continue
    const [a,b]=q.relative(x,z)
    if(Math.abs(a-q.u)<wide&&Math.abs(b-q.d)<length+extra)return q
  }
}
export function crossingPriority(x:number,z:number){
  const hit=inStripe(x,z,4.31,4.43)
  return hit?[hit.shape]:[]
}
export function inCrossing(p:XY){
  return !!inStripe(...p,5.91,1.12)
}
export function paintCrosswalks(m:Batch,x:number,z:number){
  for(const {u,d,shape,block}of stripes){
    const {p,length:l}=shape
    if(Math.abs(x-p[0])>300||Math.abs(z-p[1])>300)continue
    function stripe(a:number,b:number,w:number,h:number,y:number,col:number){
      const f=(i:number,j:number)=>surface(...block.at(u+a+i*w,d+b+j*h),y)
      m.quad(f(-.5,-.5),f(.5,-.5),f(.5,.5),f(-.5,.5),col)
    }
    const count=Math.round(l*2)
    for(let i=0;i<count;i++)stripe(0,(i+.5)*2*l/count-l,5.441,.429,.093,0xe2e0cf)
    for(const k of [-1,1]){
      stripe(2.95*k,0,.159,l*2,.094,0xefeadd)
      stripe(4.11*k,l*k*.5,.35,l,.094,0xe2dfd0)
      stripe(0,k*(l+.912),5.72,1.053,.201,0xd7a446)
      for(let i=-9;i<=9;i++)stripe(i*.297,k*(l+.912),.039,.934,.208,0xf3c879)
    }
  }
}
