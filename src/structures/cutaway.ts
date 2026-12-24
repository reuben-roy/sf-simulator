import type {Batch} from '../geometry'
import {seeded} from '../seeded'
import {shopFittings} from './shop-remains'
import {shopFloor} from './shop-floor'
import {officeCeiling,officeFittings} from './office-remains'
import type {FixtureLight} from './exposure'
import {type Bounds,type Site,type V,center,extent,clamp} from './model'

type Face=(u:number,y:number,inset?:number)=>V
const score=(x:number,z:number,h:number)=>Math.round(x*417+z*983+h*593)
type Random=()=>number
const plaster=[0xb2a798,0xa69883,0x999994,0xa3a097,0x948879]
const rubble=[0x6e6459,0x81776b,0x49423b,0xaca08b,0x958678,0x645a51]
const pick=(palette:number[],r:Random)=>palette[Math.floor(r()*palette.length)]

// A fractured lip follows a surviving edge. Both the length and the
// recession of each chip vary, without crossing the open centre of a bay.
function lip(m:Batch,r:Random,at:(u:number,t:number,s:number)=>V,span:number,wood:boolean,detail:boolean){
  const count=clamp(Math.round(span*(detail?3:1.4)),4,24)
  const thickness=wood?.09:.18
  let a=0,p=at(0,.07,.04)
  for(let j=1;j<=count;j++){
    const b=j===count?span:(j-.35+r()*.68)*span/count
    const depth=.055+r()**2*(wood?.39:.24)
    const q=at(b,depth,.012+r()*.12)
    const f=at(a,-.023,-.015),g=at(b,-.023,-.015)
    const tint=wood?(r()>.5?0x805735:0xb3875e):pick(rubble,r)
    m.tri(f,p,g,tint);m.tri(g,p,q,r()>.5?tint:0x675947)
    m.quad(p,q,at(b,depth,thickness+.08),at(a,.07,thickness),wood?0x4f3524:0x514a42)
    if(detail&&r()>.66){
      const x=(a+b)*.5,z=.08
      const k=at(x,depth+.035+r()*.19,z)
      m.rod(at(x,-.07,z),k,wood?.041:.015,wood?0x75614b:0x48392e,4)
      m.rod(k,at(x+.29*(r()-.5),depth+.17+r()*.25,z+.21*r()),wood?.032:.014,wood?0xae8250:0x6d4937,3,wood?.004:.012)
    }
    a=b;p=q
  }
}

// Sheathing tears away from the frame in pieces. The wire and pipe
// brackets live on this wall even when the ceiling is gone.
function lining(m:Batch,r:Random,face:Face,span:number,base:number,cap:number,wood:boolean,detail:boolean,occupied:boolean){
  const h=cap-base,edge=span*.5
  const frame=wood?0x936f4f:0x757775
  const strip=(a:number,b:number,low:number,high:number,d:number,color:number)=>{
    m.quad(face(a,low,d),face(b,low,d),face(b,high,d),face(a,high,d),color)
  }
  strip(-edge,edge,base,cap,0,wood?0x503b29:0x393431)
  const bays=clamp(Math.round(span/.77),2,11)
  const paint=pick(plaster,r)
  const focus=(r()-.5)*span*.77,height=base+h*(.34+.4*r())
  const radius=span*(.215+.246*r()),depth=h*(.22+r()*.314)
  const tilt=r()-.5
  // A single ragged opening runs across several sheets of plaster. The
  // underlying blockwork and studs remain visible across panel boundaries.
  if(detail&&h>1.6){
    if(!wood){
      const low=Math.max(base+.06,height-depth-.18)
      const high=Math.min(cap-.04,height+depth+.25)
      const count=clamp(Math.round((high-low)/.208),2,14)
      const width=clamp(span*.142,.42,.66)
      const row=(high-low)/count
      for(let j=0;j<count;j++){
        const y=low+j*row
        for(let pos=focus-radius-(j%2)*width*.5;pos<focus+radius;pos+=width){
          if(pos+width< -edge||pos>=edge||r()<.15)continue
          strip(Math.max(-edge,pos),Math.min(edge,pos+width-.017),y,y+row-.014,
            .009,r()<.37?0x6f5c50:0x61554b)
        }
      }
    }
    for(let i=1;i<bays;i++){
      const x=span*i/bays-edge
      const kink=clamp((radius-Math.abs(x-focus))*.13,0,.2)*(r()-.47)
      const joint=face(x+kink,height,.038)
      m.rod(face(x,base,.04),joint,.032,frame,4)
      m.rod(joint,face(x,cap,.04),.029,frame,4)
    }
    if(!wood){
      const conduit=height-h*.13
      m.rod(face(-edge,conduit,.061),face(edge,conduit-.09,.06),.021,0x9a7854,4)
    }
  }
  const n=detail?clamp(Math.ceil(span*5.5),9,35):bays
  function seam(u:number){
    const along=(u-focus)/radius
    const split=clamp((1-along*along)*1.22,0,1)
    const center=height+tilt*(u-focus)*.41
    const low=clamp(center-(depth+.38*(r()-.5))*split,base+.02,cap-.02)
    const high=clamp(center+(depth+.42*(r()-.5))*split,base+.02,cap-.02)
    return [low,high]
  }
  let a=-edge,previous=seam(a)
  for(let i=1;i<=n;i++){
    const b=span*(i===n?n:i+(r()-.5)*.68)/n-edge
    const next=seam(b)
    for(const j of [0,1]){
      const start=j?cap:base
      const p=face(a,previous[j],.091),q=face(b,next[j],.091)
      const near=face(a,start,.091),far=face(b,start,.091)
      const damaged=previous[0]!==previous[1]||next[0]!==next[1]
      const tint=damaged&&detail?(r()<.52?0x7d6d5a:0x8b7767):paint
      m.put(near,paint);m.put(far,paint);m.put(q,tint)
      m.put(q,tint);m.put(p,tint);m.put(near,paint)
      if(damaged&&detail){
        const flake=face(a,clamp(previous[j]+(j?1:-1)*.079*r(),base,cap),.094+r()*.049)
        m.tri(p,q,flake,0xc9b298)
        if(r()>.82){
          const dx=(j?1:-1)*.11
          const k=face(a,clamp(previous[j]+dx,base,cap),.101)
          m.tri(p,k,face(b,clamp(previous[j]+dx*1.71,base,cap),.13),0x756659)
        }
      }
    }
    previous=next;a=b
  }
  if(!detail||h<1.8)return
  strip(-edge,edge,base,base+.096,.114,0x393531)
  const hang=cap-(.18+.19*r()),tone=wood?0x855a3e:0x86847b
  const connection=span*(r()-.5)*.39,joint=face(connection,hang,.143)
  m.rod(face(-edge,hang,.143),joint,.049,tone,5)
  m.rod(joint,face(edge,hang-.04-r()*.35,.169),.043,0x5a524b,5)
  if(!occupied&&!wood&&h>2.3&&span>2.4&&r()>.62){
    const x=(r()-.5)*span*.59,v=base+h*.48
    const body=face(x,v,.133)
    const end=face(x+1,v,.133)
    m.box(body[0],v,body[2],.53,.77,.107,0x6b6c63,end[0]-body[0],end[2]-body[2])
    strip(x-.236,x+.236,v+.036,v+.745,.191,0x918f83)
    for(let i=0;i<5;i++)strip(x-.173,x+.173,v+.094+.039*i,v+.115+.039*i,.198,0x34302d)
    strip(x-.12,x+.12,v+.56,v+.68,.201,0x9c4827)
    m.rod(face(x,v+.77,.13),joint,.031,0x918d80,4)
  }
  const sag=.12+.65*r(),drop=r()>.5
  let last=joint
  for(let i=1;i<=5;i++){
    const t=i/5
    const next=face(connection*(1-t)+span*.31*t,hang-.083*t-sag*(drop?t*t:4*t*(1-t)),.144+.2*Math.sin(t*Math.PI))
    m.rod(last,next,.017,0x201d19,3);last=next
  }
}

// Shallow chips sit mostly at the perimeter of the exposed floor.
// A few larger pieces catch light above the shadow beneath the sill.
function scree(m:Batch,r:Random,face:Face,span:number,base:number,wood:boolean,detail:boolean){
  for(let i=0;i<(detail?19:6);i++){
    const u=(r()-.5)*span*.97,d=.06+r()**2*.82
    const w=Math.min(span*.12,.035+.32*r()**2),h=w*(.25+r()*.69)
    const k=face(u,base+h+.02,d),c=wood?0x946f4e:pick(rubble,r)
    const a=face(u-w,base,d-.04),b=face(u-w*.58,base+.017,d+w*.72)
    const e=face(u+w*.7,base,d+w*.51),f=face(u+w,base,d-.11)
    m.tri(a,b,k,c);m.tri(b,e,k,c);m.tri(e,f,k,0x706257);m.tri(f,a,k,c)
  }
}

// Topmost faces of the remaining solids form a continuous floor, including
// the narrow webs of slab that can separate two holes.
export function brokenDeck(m:Batch,site:Site,b:Bounds,detail:boolean){
  const [x,,z]=center(b),[w,h,d]=extent(b),top=b.hi[1]
  const r=seeded(score(x,z,top)),wood=site.material==='timber'
  const depth=Math.min(h,wood?.18:.265)
  m.box(x,top-depth,z,w,depth,d,wood?0x74573e:0x776e66)
  if(!detail||Math.min(w,d)<.53)return
  const count=clamp(Math.ceil(w*d/21),1,18)
  for(let i=0;i<count;i++){
    const a=x+(r()-.5)*(w-.5),c=z+(r()-.5)*(d-.5),angle=r()*Math.PI
    m.box(a,top-.008,c,.11+.26*r(),.034+r()*.064,.14+r()*.18,pick(rubble,r),Math.cos(angle),Math.sin(angle))
    if(r()>.38)continue
    const elbow:V=[a,top+.12+r()*.33,c]
    const shade=wood?0x5c402f:0x47392f
    m.rod([a,top-.06,c],elbow,wood?.054:.021,shade,4)
    m.rod(elbow,[a+.31*r()-.15,elbow[1]+.17*r(),c-.15],.018,shade,4,.011)
  }
}

type Fronts={displays?:{slot:number}[];office?:boolean}
export function openBay(m:Batch,site:Site,b:Bounds,solids:Bounds[],top:number,detail:boolean,fronts:Fronts={},lamps:FixtureLight[]=[]){
  const {displays}=fronts
  const [x,,z]=center(b),[w,h,d]=extent(b)
  const base=b.lo[1],cap=b.hi[1],wood=site.material==='timber'
  const seed=score(x+site.base[0],z+site.base[2],base)
  const blocked=(u:number,y:number,v:number)=>solids.some(({lo,hi})=>
    u>=lo[0]&&u<=hi[0]&&y>=lo[1]&&y<=hi[1]&&v>=lo[2]&&v<=hi[2])
  const floor=blocked(x,base-.02,z),ceiling=blocked(x,cap+.02,z)
  const shop=displays?.[0]??displays?.[1]
  const office=detail&&!shop&&fronts.office&&Math.min(w,d)>2.3&&h>2.2
  const first=m.count
  if(detail&&shop&&base===0)shopFloor(m,site,b,shop.slot)
  if(floor)m.box(x,base-.16,z,w,.16,d,wood?0x786049:0x787269)
  if(ceiling){
    m.box(x,cap-.092,z,w,.092,d,wood?0x503a27:0x524b44)
    if(!office)for(const i of [-1,0,1])m.box(x+i*w*.33,cap-.184,z,.108,.106,d,wood?0x65432c:0x464543)
  }
  const y=(base+cap)*.5
  for(const axis of [0,1]){
    const half=(axis?d:w)*.5,span=axis?w:d
    for(const sign of [-1,1]){
      const r=seeded(seed+axis*11093+sign*7573)
      const at:Face=(u,v,inset=0)=>axis?[x+u,v,z+(half-inset)*sign]:[x+(half-inset)*sign,v,z+u]
      const point=at(0,y,-.025)
      if(blocked(...point)){
        const display=displays?.[axis]
        lining(m,r,at,span,base,cap,wood,detail,!!display||!!office)
        if(detail&&display&&span>2.4&&h>2.2)
          shopFittings(m,at,span,base,cap,display.slot,floor||base===0,ceiling,lamps,first)
        else if(office)officeFittings(m,at,span,base,cap,seed+axis*107+sign,floor||base===0,axis)
        if(floor||(base===0&&shop))scree(m,r,at,span,base,wood,detail)
        if(!ceiling&&cap===top)
          lip(m,r,(u,t,s)=>at(u-span/2,cap-s,t),span,wood,detail)
        continue
      }
      // Nothing spans two contiguous holes, including broken sill rods,
      // floor litter and the broken ends of window mullions.
      const outside=Math.abs(point[axis?2:0])>=site.size[axis?2:0]*.5
      if(ceiling&&!blocked(...at(0,cap+.02,-.026)))lip(m,r,(u,t,s)=>at(u-span/2,cap-t,s),span,wood,detail)
      if(floor&&!blocked(...at(0,base-.02,-.026))){
        lip(m,r,(u,t,s)=>at(u-span/2,base+t,s),span,wood,detail)
        if(outside)scree(m,r,at,span,base,wood,detail)
      }
      if(!outside)continue
      for(const side of [-1,1]){
        const edge=span*.5*side
        if(!blocked(...at(edge+.03*side,y,.15)))continue
        lip(m,r,(u,t,s)=>at(edge-t*side,base+u,s),h,wood,detail)
        const end=at(edge-side*(.18+r()*.42),y+(r()-.5)*h*.52,.16+r()*.32)
        const start=at(edge+side*.045,r()>.5?base+.18:cap-.18,.04)
        m.rod(start,end,wood?.087:.057,wood?0x67452c:0x484740,4)
        if(!wood&&detail)m.rod([start[0],start[1]+.067,start[2]],[end[0],end[1]+.073,end[2]],.021,0x9d998a,4)
      }
    }
  }
  if(office&&ceiling)officeCeiling(m,b,lamps,seed,first)
}
