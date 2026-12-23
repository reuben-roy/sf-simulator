import {Batch,surface,type V} from './geometry'
import {ground,seeded,type XY} from './terrain'

const rope=0xb79b72
const planks=[0xb09879,0x9d8a73,0x807260,0x857460,0xbeb19a,0x816b56]
const blade=[0xb89e65,0xc4b380,0x84804b,0x859459,0x898244,0xa1a466,0xafa870]
const tau=Math.PI*2
type Rand=()=>number
type Fence={x:number;z:number;dx:number;dz:number;count:number;slats?:boolean}

const beachFence:Fence[]=[
  {x:-7986.13,z:1017.28,dx:-1.31,dz:-1.906,count:8,slats:true},
  {x:-7984.6,z:1024.73,dx:-.415,dz:1.83,count:10},
  {x:-7986.13,z:1017.28,dx:2.14,dz:.138,count:12},
  {x:-7984.6,z:1024.73,dx:2.074,dz:.173,count:11,slats:true},
  {x:-8005,z:995,dx:-.375,dz:-2.106,count:9},
]
const fieldFence:Fence[]=[
  {x:-3220.91,z:-3944.18,dx:1.968,dz:.029,count:15},
  {x:-3233.41,z:-3943.27,dx:-1.933,dz:.144,count:32},
  {x:-3184.62,z:-3940.47,dx:1.92,dz:.11,count:13},
]

function fenceLine(a:Fence,i:number):XY{
  return [a.x+a.dx*i+.269*Math.sin(i*.489),a.z+a.dz*i+.33*Math.sin(i*.588)]
}

export function duneBarrier(x:number,z:number){
  const west=x<-7954&&x>-8020&&z>970&&z<1052
  const east=z<-3934&&z>-3948&&x>-3306&&x<-3151
  if(!west&&!east)return false
  for(const a of west?beachFence:fieldFence){
    const pos=Math.max(0,Math.min(a.count-1,Math.floor(((x-a.x)*a.dx+(z-a.z)*a.dz)/(a.dx*a.dx+a.dz*a.dz))))
    const [u,v]=fenceLine(a,pos)
    const [e,f]=fenceLine(a,pos+1)
    const d=Math.max(0,Math.min(1,((x-u)*(e-u)+(z-v)*(f-v))/((e-u)**2+(f-v)**2)))
    if((x-u-d*(e-u))**2+(z-v-d*(f-v))**2<.1)return true
  }
  return false
}

function grass(m:Batch,x:number,z:number,size:number,r:Rand,close:boolean){
  const y=ground(x,z)-.111
  const n=close?28:15
  for(let i=0;i<n;i++){
    const a=i*2.39+r()*.3,dx=Math.cos(a),dz=Math.sin(a)
    const base=r()*.145,bend=(r()*.24+.071)*size
    const h=(.21+r()*.33-base*.31)*size,w=(r()*.014+.015)*size
    const pigment=blade[Math.floor(r()*blade.length)]
    const point=(t:number,s:number):V=>{
      const d=base+bend*t*t
      return [x+dx*d+s*dz*w-.147*t*t*size,y+t*h+.081*Math.sin(t*3.18)*size,z+dz*d-s*dx*w]
    }
    const b=point(0,-1),c=point(0,1),a1=point(.56,.465),a2=point(.56,-.465),top=point(1,0)
    m.quad(b,c,a1,a2,i%3?0x807748:0x696832)
    m.tri(a2,a1,top,pigment)
    if(close&&i%11===0){
      const stalk=point(1.35,0)
      stalk[1]+=.216
      m.rod(a2,stalk,.0046,0xa79350,3)
      m.rod(stalk,[stalk[0]-.043,stalk[1]+.139,stalk[2]+.02*dz],.0146,i?0xdeca8a:0xb6915c,4,.0032)
    }
  }
}

function fence(m:Batch,span:Fence,r:Rand){
  for(let i=0;i<=span.count;i++){
    const [x,z]=fenceLine(span,i)
    const [u,v]=fenceLine(span,i+1)
    const len=Math.hypot(x-u,z-v),a=(u-x)/len,b=(v-z)/len
    const h=ground(x,z)-.139
    const top=.961+r()*.096
    const near=(x+7981)**2+(z-1021)**2<228
    const cedar=()=>planks[Math.floor(r()*planks.length)]
    m.box(x,h,z,.145,top,.135,cedar(),a,b)
    m.box(x,h+top-.017,z,.15,.024,.14,0xd8b889,a,b)
    for(const side of [-1,1]){
      for(let n=0;n<3;n++){
        const f=(r()-.5)*.12
        m.box(x+a*f-side*b*.068,h+.024,z+b*f+side*a*.068,.005+.008*r(),.5+r()*.424,.0017,cedar(),a,b,false)
      }
      if(i%4===0)m.box(x-side*b*.071,h+top-.223,z+side*a*.071,.114,.042,.009,i===0?0xf3b052:0xf3dfbc,a,b,false)
    }
    if(i===span.count)break
    const p=(t:number,height:number,sag=0,back=.08):V=>surface(
      x+(u-x)*t+b*back,z+(v-z)*t-a*back,height-sag*t*(1-t)*4,
    )
    for(const q of [.293,.732]){
      const sag=span.slats?.03:r()*.071+.051
      for(let n=0;n<7;n++)
        m.rod(p(n/7,q,sag),p((n+1)/7,q,sag),span.slats?.0071:.0163,span.slats?0x656052:rope,near?7:4)
      m.rod(p(0,q,0,.06),p(0,q,0,.107),.031,0x625c51,6)
    }
    if(span.slats)for(let j=1;j<=14;j++){
      if(r()<.079)continue
      const t=j/15,h=.645+r()*.207
      const w=.024+r()*.016,k=(r()-.5)*.045
      const l=p(t-w,-.144,0,.028),rr=p(t+w,-.144,0,.028)
      const u=p(t+k-w,h,0,.037),v=p(t+k+w,h-.019*r(),0,.037)
      m.quad(l,rr,v,u,cedar())
      m.quad(l,u,[u[0]+.018*b,u[1],u[2]-.018*a],[l[0]+.018*b,l[1],l[2]-.018*a],0x735f48)
    }
    for(let j=0;j<(near?12:5);j++){
      const [tx,,tz]=p(r(),0,0,(r()-.5)*2.55)
      grass(m,tx,tz,.49+.84*r(),r,near)
    }
  }
}

function log(m:Batch,x:number,z:number,a:number,length:number,r:Rand){
  const u=Math.cos(a),v=Math.sin(a)
  const end=.48+.4*r(),width=.084+r()*.133
  const point=(t:number,f:number,thick:number):V=>{
    const d=(t-.5)*length,dx=width*(1-t+t*end)*thick*Math.cos(f)
    return surface(x+u*d-v*dx,z+v*d+u*dx,-.074+.11*Math.sin(2.8*t)+width*(1-t+t*end)*thick*Math.sin(f))
  }
  const ring=Array.from({length:16},(_,i)=>[i*tau/16,.861+r()*.239,planks[Math.floor(r()*6)]])
  for(let i=0;i<ring.length;i++){
    const [a,h,c]=ring[i],[b,k]=ring[(i+1)%ring.length]
    const p=(t:number)=>point(t,a,h),q=(t:number)=>point(t,b,k)
    for(let j=0;j<5;j++)m.quad(p(j/5),p((j+1)/5),q((j+1)/5),q(j/5),c)
    for(const t of [0,1]){
      m.tri(p(t),q(t),point(t,0,0),0x8f7250)
      m.tri(p(t),point(t+(t?.063:-.071)*r(),(a+b)/2,.613),q(t),c)
    }
    if(i===5||i===1){
      const t=.51+r()*.27
      const branch=point(t+.171,a,2.53)
      m.rod(point(t,a,.39),branch,width*.39,c,7,width*.225)
      m.rod(branch,point(t+.28,a+.398,3.25),width*.23,0x97806d,7,.015)
    }
  }
}

function picnic(m:Batch,x:number,z:number,angle:number,tint:number,r:Rand){
  const u=Math.cos(angle),v=Math.sin(angle)
  const p=(s:number,t:number,h=0):V=>surface(x+u*s-t*v,z+s*v+t*u,-.063+h+.011*Math.sin(6*s+t*.9)*Math.cos(t*7))
  for(let i=0;i<14;i++)for(let j=0;j<11;j++){
    const a=(i-7)*.163,b=(j-5.5)*.143
    const c=i===1||i===12?0xf6e8d6:i%4===2&&j%3===1?0xd6b089:tint
    m.quad(p(a,b),p(a+.163,b),p(a+.163,b+.143),p(a,b+.143),c)
  }
  for(const s of [-1,1])for(let i=0;i<38;i++){
    const t=(i-19)*.041
    m.rod(p(1.14*s,t),p((1.2+.06*r())*s,t+r()*.014),.009,0xe8d9bf,3)
  }
  m.box(...p(.795,.449),.477,.342,.306,0x356272,u,v)
  m.box(...p(.795,.449,.342),.498,.059,.333,0xd4cfb9,u,v)
  m.box(...p(.795,.449,.397),.132,.026,.029,0x312e29,u,v)
  m.rod(p(.454,.39),p(.454,.39,.269),.054,0xa84222,13,.045)
  m.rod(p(.454,.39,.265),p(.454,.39,.315),.046,0xa6a9a4,13,.04)
  m.rod(p(.454,.39,.315),p(.454,.39,.324),.04,0xbdbebd,13,.002)
  for(let i=0;i<3;i++){
    m.box(...p(-.797,.433,.109*i),.531,.114,.413,i===0?0x7b4a3b:i===1?0xd9bd8c:0xe7e1cc,u,v)
    m.rod(p(-1.04,.47,.111*i+.053),p(-.54,.47,.111*i+.053),.099,i===2?0xecdfca:0xac816d,10)
  }
}

export function shoreDetails(m:Batch,x:number,z:number){
  const ocean=(x+7981)**2+(z-1021)**2<260**2
  const field=(x+3212)**2+(z+3930)**2<290**2
  if(!ocean&&!field)return
  const r=seeded(46982)
  for(const f of ocean?beachFence:fieldFence)fence(m,f,r)
  if(ocean){
    for(let i=0;i<280;i++){
      const x=-7973+(r()-.5)*29,z=1021+(r()-.5)*186
      if(Math.abs(z-1021)>.98+3.11*r())grass(m,x,z,.93+r()*.68,r,false)
    }
    for(const [x,z,angle,len] of [
      [-7989.4,1015.86,-.431,3.42],[-7995,1014.1,.968,1.62],[-8004,1004,.283,4.33],[-8014,1021,.934,2.17],
      [-7987.2,1027.26,.838,2.95],[-8047,1057,1.98,4.15],[-7986.74,1023.97,-.528,1.53],
    ])log(m,x,z,angle,len,r)
    picnic(m,-7995.87,1016.41,.31,0xad4938,r)
    picnic(m,-8006.8,1037.07,.067,0x3b617a,r)
    picnic(m,-7992.1,1032.174,.63,0x8c9868,r)
    // Wrack line on the upper beach. Individual ribbons and pebbles just
    // break the surface. A scattered trail of fragments reaches the fence.
    for(let i=0;i<1360;i++){
      const z=1021+(r()-.5)*(i<460?31:176)
      const x=i<460?-7979-24*r():-8053+4.57*Math.sin(z*.23)+12*(r()-.5)
      const a=r()*tau,d=.026+r()*.029
      const p=(t:number,b:number,o:number):V=>surface(x+Math.cos(a)*t+b*.024,z+Math.sin(a)*t+b*.029,-.068+o)
      if(i%7){
        const c=[0x6a5a4a,0xe9d5af,0x85715d,0x736456,0x9d9076][i%5]
        const top=p(d*.34,.5,d*.517)
        const b=p(0,0,0),u=p(d,0,0),v=p(d,1,0),w=p(0,1,0)
        m.tri(b,top,u,c);m.tri(u,top,v,c);m.tri(v,top,w,c);m.tri(w,top,b,c)
      }else{
        const len=.091+r()*.31
        for(let j=0;j<7;j++){
          const q=(n:number,k:number)=>p(len*n/7,k+.619*Math.sin(n*.993),.023*Math.sin(n*.784))
          m.quad(q(j,0),q(j+1,0),q(j+1,1),q(j,1),j%2?0x655532:0x797039)
        }
      }
    }
  }else{
    picnic(m,-3226.69,-3929.84,.431,0xad6952,r)
    picnic(m,-3210.43,-3940.29,.621,0x456275,r)
    picnic(m,-3240.81,-3933.51,-.734,0xc69446,r)
  }
}

// A street can be visible from the sand while its closest point lies
// behind a protected dune. Use the foot of the promenade and both ends
// of the actual fence runs to find an unobstructed approach.
export function beachAccess([x,z]:XY){
  const ocean=x< -7940&&x> -8180&&z>884&&z<1150
  const field=x> -3430&&x< -3070&&z< -3930&&z> -4100
  if(!ocean&&!field)return
  const entry:XY=ocean?[-7956,1022]:[-3225,-3931]
  const tips:XY[]=[]
  for(const a of ocean?beachFence:fieldFence){
    for(const i of [0,a.count]){
      const [x,z]=fenceLine(a,i)
      const len=Math.hypot(a.dx,a.dz)
      const t=(i?1:-1)*1.37/len
      // At a bowed section, a line to the very tip may graze the
      // slats. Give walkers either side of the opening as well.
      for(const b of [0,-1.72/len,1.72/len])
        tips.push([x+t*a.dx-b*a.dz,z+t*a.dz+b*a.dx])
    }
  }
  return {entry,tips}
}
