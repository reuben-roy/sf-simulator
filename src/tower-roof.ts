import type {Building} from './buildings'
import type {Batch,V} from './geometry'
import {contains,type XY} from './terrain'

type Mount=(shape:XY[],height:number,x:number,z:number)=>void
type Deck={
  x:number;z:number;dx:number;dz:number
  width:number;depth:number;height:number;seed:number
}
const dimensions=new WeakMap<Building,Deck|null>()

// Reject concave notches as well as overhanging corners. With the centre
// inside, the rectangle fits if no boundary segment meets it.
function fits(points:XY[],x:number,z:number,dx:number,dz:number,a:number,b:number){
  if(!contains(points,x,z))return false
  const [u,v]=points.at(-1)!
  let p=(u-x)*dx+(v-z)*dz,q=(v-z)*dx-(u-x)*dz
  for(const [px,pz] of points){
    const r=(px-x)*dx+(pz-z)*dz,s=(pz-z)*dx-(px-x)*dz
    if(Math.min(p,r)<a&&Math.max(p,r)>-a&&Math.min(q,s)<b&&Math.max(q,s)>-b&&
       Math.abs(p*s-q*r)<=a*Math.abs(s-q)+b*Math.abs(r-p))return false
    p=r;q=s
  }
  return true
}

// A stepped mechanical floor follows the survey orientation even across
// district rebuilds. Prefer the longest roof edge to the city's grid.
function measure(b:Building,points:XY[]):Deck|null{
  const [h,x,z]=b,seed=(Math.imul(x,918733)^Math.imul(z,203911))>>>0
  let dx=1,dz=0,best=0
  for(let i=0;i<points.length;i++){
    const [u,v]=points[i],next=points[(i+1)%points.length]
    const a=next[0]-u,c=next[1]-v,l=a*a+c*c
    if(l>best){best=l;dx=a/Math.sqrt(l);dz=c/Math.sqrt(l)}
  }
  let min=Infinity,max=-Infinity,front=Infinity,back=-Infinity
  for(const [u,v] of points){
    const p=(u-x)*dx+(v-z)*dz,q=(v-z)*dx-(u-x)*dz
    min=Math.min(min,p);max=Math.max(max,p)
    front=Math.min(front,q);back=Math.max(back,q)
  }
  const w=max-min,d=back-front
  const tall=h>64
  const width=Math.min(w*(.4+(seed%5)*.084),tall?36:23)
  const depth=Math.min(d*(.34+((seed>>>4)%5)*.078),tall?26:14)
  const height=tall?3.12+((seed>>>7)%5)*.77:2.26+((seed>>>7)%4)*.37
  for(const scale of [1,.72,.46]){
    const a=width*scale,c=depth*scale
    if(a<5.4||c<4.1)return null
    for(const side of [1,0,-1]){
      const p=(max+min)*.5+side*(w-a)*((seed&128)?.265:-.265)
      const q=(front+back)*.5+side*(d-c)*((seed&256)?.252:-.252)
      const mx=x+dx*p-dz*q,mz=z+dz*p+dx*q
      if(fits(points,mx,mz,dx,dz,a*.5+.53,c*.5+.53))
        return {x:mx,z:mz,dx,dz,width:a,depth:c,height,seed}
    }
  }
  return null
}

export function plantDeck(b:Building,points:XY[]){
  if(b[0]<27||b[0]<42&&(b[1]^b[2])%3===0)return null
  const cached=dimensions.get(b)
  if(cached!==undefined)return cached
  const plan=measure(b,points)
  dimensions.set(b,plan)
  return plan
}

// At a distance only the stepped silhouette and roof caps remain. The
// collision prisms and the cladding come from the exact same rectangles.
export function towerRoof(batch:Batch,b:Building,points:XY[],top:number,distance:number,place?:Mount){
  const deck=plantDeck(b,points)
  if(!deck)return false
  const {x,z,dx,dz,width:w,depth:d,height:h,seed}=deck
  const at=(u:number,v:number,y:number):V=>[x+dx*u-dz*v,top+y,z+dz*u+dx*v]
  const box=(u:number,v:number,y:number,a:number,c:number,rise:number,paint:number)=>
    batch.box(...at(u,v,y),a,rise,c,paint,dx,dz,false)
  const plate=(u:number,v:number,y:number,a:number,c:number,paint:number)=>
    batch.quad(at(u-a/2,v-c/2,y),at(u+a/2,v-c/2,y),at(u+a/2,v+c/2,y),at(u-a/2,v+c/2,y),paint)
  const near=distance<169,mid=distance<395
  const metal=[0x50616a,0x434b4e,0x5d6062,0x737471,0x564d47][seed%5]
  const rim=[0x96a5ab,0xc4beb4,0x9b998e,0xbeb8aa][seed>>>10&3]
  const topcoat=[0x909597,0xb5b4ae,0xaaa49c,0x737675][seed>>>15&3]
  const ink=0x2b3338
  function enclosure(u:number,v:number,y:number,a:number,c:number,rise:number,screen:number){
    if(place){
      const shape:XY[]=[]
      for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const [px,,pz]=at(u+i*a/2,v+j*c/2,y)
        shape.push([px,pz])
      }
      const [mx,,mz]=at(u,v,y)
      place(shape,y+rise,mx,mz)
    }
    if(mid)plate(u,v,y+.026,a+.85,c+.85,0x525557)
    box(u,v,y,a,c,mid?rise-.095:rise,screen)
    if(!mid){plate(u,v,y+rise+.034,a,c,topcoat);return}
    box(u,v,y+rise-.096,a+.18,c+.18,.096,rim)
    plate(u,v,y+rise+.021,a-.28,c-.28,topcoat)
    const fins=Math.ceil(a/(near?3.08:5.02))
    for(const side of [-1,1]){
      const face=v+side*(c*.5+.026)
      for(let i=0;i<=fins;i++)
        box(u+a*(i/fins-.5),face,y+.023,.134,.094,rise-.13,rim)
      if(!near)continue
      for(let j=.38;j<rise-.18;j+=.233){
        box(u,face,y+j,a-.14,.062,.059,0x888d8a)
        box(u+side*(a*.5+.022),v,y+j,.048,c,.043,0x787d7a)
      }
      box(u,v+side*c/2,y+.026,a+.09,.121,.256,ink)
    }
  }
  enclosure(0,0,0,w,d,h,metal)
  const step=b[0]>54&&w>9.8&&d>7.2&&seed%4!==1
  const side=(seed&16)?1:-1
  if(step){
    const a=w*(seed%3===0?.618:.39),c=d*.657
    const u=side*(w-a)*.353
    enclosure(u,0,h,a,c,Math.min(4.31,h*.838),seed&32?metal:0x818985)
  }
  if(!mid)return true
  const count=Math.min(5,Math.max(2,Math.floor((step?d:w)/4.3)))
  const r=Math.min((step?d:w)/count*.31,(step?w*.119:d*.248),1.53)
  for(let i=0;i<count;i++){
    const f=(i+.5)/count-.5
    const u=step?-side*w*.332:w*f,v=step?d*f:0
    if(!near){plate(u,v,h+.049,r*1.82,r*1.82,ink);continue}
    const base=at(u,v,h+.031)
    batch.rod(base,at(u,v,h+.147),r,0x666e70,14)
    batch.rod(at(u,v,h+.146),at(u,v,h+.161),r*.897,ink,14)
    for(let j=-3;j<=3;j++){
      const offset=r*.209*j
      box(u,v+offset,h+.164,Math.sqrt(r*r*.809-offset*offset)*2,.048,.022,0x717f82)
    }
    box(u,v,h+.178,.098,r*1.92,.034,rim)
  }
  return true
}
