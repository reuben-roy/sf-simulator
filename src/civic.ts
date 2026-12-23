import {Batch,surface,type V} from './geometry'
import {cityCenter} from './zebra'
import {ground,seeded} from './terrain'
import type {Paving} from './paving'
import {tree} from './trees'
import type {Furniture} from './streetscape'

const {at,local,c,s}=cityCenter
const stone=0x9c9284,iron=0x303936
const sides=[-1,1]
const colonnade=[87,95,103,111,119,127,144,152,160,168,178,186,194,202]
const foliage=[86,94,102,110,118,126,134,142,150,158,166,174,182,190,198,206]
const seating=[91,107,123,148,164,182,198]
export const standards=[[-14,52],[14,52],[-25.6,83.5],[25.6,83.5],[-19.5,119],[19.5,119],[-19.5,158],[19.5,158]]
const pt=(u:number,v:number,y:number):V=>surface(...at(u,v),y)
function near(x:number,z:number){
  return x>=90&&x<=301&&z>=-1146&&z<=-942
}
export function civicGround(x:number,z:number){
  if(!near(x,z))return
  const [u,v]=local(x,z)
  if(Math.abs(u)<70&&((v>38.1&&v<61.74)||(v>80.659&&v<209.485)))return .066
}
export function civicObstacle(x:number,z:number){
  if(!near(x,z))return false
  const [u,v]=local(x,z),a=Math.abs(u)
  if(a>32)return false
  if(standards.some(([i,j])=>(i-u)**2+(j-v)**2<.384))return true
  if(v<82||v>207)return false
  if(Math.abs(a-8.994)<.581&&colonnade.some(d=>Math.abs(d-v)<.587))return true
  if(Math.abs(a-11.173)<.596&&seating.some(d=>Math.abs(d-v)<1.66))return true
  return [13.754,19.513,25.79].some(z=>Math.abs(a-z)<.465)&&foliage.some(d=>Math.abs(d-v)<.473)
}

function plazaTiles(m:Batch,p:Paving['walk']){
  const rand=seeded(80263)
  const apron=[0xbeb7a7,0xb6b1a4,0xc5beb0,0xc6bdad,0xc7c1b4,0xbdb7ae]
  const stone=[0xd7c2a1,0xe7d7bf,0xe1cdae,0xe8d3b3,0xe7d0ac]
  const field=[0xb2aca0,0xa49785,0xafa69a,0x978f80]
  const sample=(pool:number[])=>pool[Math.floor(rand()*pool.length)]
  for(const [start,finish]of [[38.11,61.745],[80.643,209.45]]){
    for(let k=-30;k<30;k++){
      const a=k*2.324,b=a+2.324
      const middle=Math.abs(a+1.16)<7.28
      const step=middle?1.844:3.213
      for(let d=start;d<finish;d+=step){
        const e=Math.min(finish,d+step)
        const tiles=middle&&start>70?stone:(Math.abs(a+1.16)>12.59&&start>70?field:apron)
        const h=.036
        p.quad(pt(a,d,h),pt(b,d,h),pt(b,e,h),pt(a,e,h),sample(tiles),(b-a)/7,(e-d)/3.5,d/3.5,a/7)
      }
    }
    if(start>70)for(const side of sides){
      for(const u of [7,7.8,10.64,11.38,27.21]){
        const w=u===7||u===11.38?.14:.075
        for(let n=0;n<64;n++){
          const d=start+n*(finish-start)/64,e=start+(n+1)*(finish-start)/64
          const a=side*u,b=side*(u+w)
          m.quad(pt(a,d,.048),pt(b,d,.048),pt(b,e,.048),pt(a,e,.048),0x756755)
        }
      }
    }
  }
  for(let i=0;i<7;i++){
    const a=43.746-i*.261
    for(let k=-5;k<=5;k++){
      const [x,z]=at(k*2.166,a)
      m.box(x,ground(cityCenter.cx,cityCenter.cz)+.677+i*.234,z,2.158,.588,.562,apron[(i+Math.abs(k))%6],c,-s)
    }
  }
}

function pedestal(m:Batch,u:number,v:number){
  const [x,h,z]=pt(u,v,.042)
  const p=(y:number):V=>[x,h+y,z]
  const post=(w:number,y:number,l:number,tint:number)=>m.box(...p(y),w,l,w,tint,c,-s)
  post(.688,-.2,.47,iron)
  post(.619,.265,2.614,stone)
  post(.652,2.167,.081,0x4d4e48)
  post(.639,2.869,.064,iron)
  post(.676,2.927,.2,0x706b5d)
  post(.714,3.124,.098,iron)
  for(const sign of sides){
    m.box(...pt(u+sign*.381,v,2.78),.17,.18,.331,iron,c,-s)
    m.rod(pt(u+sign*.331,v,2.367),pt(u+sign*.526,v,2.837),.034,iron,5)
  }
  m.rod(p(3.222),p(3.398),.239,0x626158,10,.163)
  for(let i=0;i<10;i++){
    const a=(i-5)*Math.PI*.1,b=a+Math.PI*.1
    m.rod(p(3.751+Math.sin(a)*.398),p(3.751+Math.sin(b)*.398),.403*Math.cos(a),0xf5f0d8,14,.403*Math.cos(b))
  }
  m.rod(p(3.728),p(3.776),.412,0x44463f,16)
  m.lights.push(p(3.76))
}

function bench(m:Batch,furniture:Furniture[],side:number,v:number){
  const u=side*11.173
  const wood=[0x996641,0x82583a,0xa3734c,0x995a34]
  for(const d of [-1.202,0,1.202]){
    m.box(...pt(u,v+d,-.053),.486,.56,.117,0x2f3632,c,-s)
    m.rod(pt(u+.166*side,v+d,.18),pt(u+.411*side,v+d,.918),.044,iron,6)
    if(d){
      m.rod(pt(u-.192*side,v+d,.476),pt(u-.211*side,v+d,.728),.028,iron,6)
      m.rod(pt(u-.211*side,v+d,.728),pt(u+.372*side,v+d,.728),.029,iron,6)
    }
  }
  for(let i=0;i<6;i++)m.box(...pt(u+side*(i-2.5)*.097,v,.489),.084,.069,2.774,wood[i%4],c,-s)
  for(let i=0;i<4;i++)m.box(...pt(u+side*(.261+i*.027),v,.621+i*.096),.072,.084,2.774,wood[(i+2)%4],c,-s)
  furniture.push({p:at(u,v),type:'seat',name:'Rest under the trees'})
}

export function civicPlaza(m:Batch,p:Paving['walk'],furniture:Furniture[],x:number,z:number){
  if((x-192)**2+(z+1050)**2>333**2)return
  plazaTiles(m,p)
  const rand=seeded(19151228)
  for(const side of sides){
    for(const v of colonnade)pedestal(m,side*8.994,v)
    for(const v of seating)bench(m,furniture,side,v)
    for(const a of [13.754,19.513,25.79]){
      const u=a*side
      for(const v of foliage){
        const [tx,tz]=at(u,v)
        m.box(...pt(u,v,-.103),1.496,.177,1.662,0x383731,c,-s)
        for(let j=0;j<8;j++){
          const i=u+(j-3.5)*.183
          m.box(...pt(i,v,.073),.028,.029,1.652,0x646259,c,-s)
        }
        tree(m,tx,tz,rand,Math.hypot(x-tx,z-tz)<45,undefined,6.32+rand()*1.899,a>20?4:0)
      }
    }
  }
  for(const [u,v]of standards){
    const p=(y:number)=>pt(u,v,y)
    m.rod(p(-.08),p(.657),.408,0x8c877a,12,.386)
    m.rod(p(.656),p(.926),.396,0xbcb0a0,14,.224)
    m.rod(p(.913),p(1.146),.268,iron,10,.171)
    m.rod(p(1.121),p(16.281),.087,0xe8dfce,10,.048)
    m.bush(...p(16.341),.096,.129,.096,0xc79841)
    m.rod(p(16.11),pt(u+.243,v,1.571),.011,0x827458,4)
  }
}
