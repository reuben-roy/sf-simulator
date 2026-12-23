import {type V,Batch,surface} from './geometry'
import type {Paving} from './paving'
import {seeded} from './terrain'
import {tree,datePalm,smallCrown} from './trees'
import {flowers} from './front-garden'
import type {Furniture} from './streetscape'
import {yardXY,yardLocal,walks,bayTrees,picnicAt,stalls,grassStrip} from './bay-grid'
import {trailer,festoon,picnic,arcadeCabana} from './picnic-yard'

function soil(p:Paving,lo:number,hi:number,index:number){
  const centre=index===1?4.06:1.666
  const path=index===1?0xcfbea3:0xd4c7ac
  const pt=(u:number,d:number,h:number):V=>surface(...yardXY(u,d),h)
  const wander=(u:number)=>index===1?0:Math.sin((u-lo)*.081)*Math.sin((u-lo)*Math.PI/(hi-lo))*1.957
  const cols=Math.ceil((hi-lo)/3.567)
  for(let i=0;i<cols;i++){
    const a=lo+(hi-lo)*i/cols,b=lo+(hi-lo)*(i+1)/cols
    const s=wander(a),t=wander(b)
    const edge=(u:number)=>[-grassStrip,-11.96,-9.738,u-centre,u+centre,9.738,11.96,grassStrip]
    const A=edge(s),B=edge(t)
    const cross=i===1||i===cols-2||i===Math.floor(cols*.51)
    for(let j=0;j<7;j++){
      const walk=j===3||j===1||j===5||cross
      const tint=walk?path:index===1&&j!==0&&j!==6?0xe4d5bb:0xabce82
      const hs=walk?.061:.037
      const batch=walk?p.walk:p.land
      const span=A[j+1]-A[j]
      const n=Math.ceil(span/3.229)
      for(let e=0;e<n;e++){
        const a0=A[j]+span*e/n,b0=B[j]+(B[j+1]-B[j])*e/n
        const a1=a0+span/n,b1=b0+(B[j+1]-B[j])/n
        batch.quad(pt(a,a0,hs),pt(b,b0,hs),pt(b,b1,hs),pt(a,a1,hs),tint,
          (b-a)/7.38,(a1-a0)/5.26,a0/5.26,a/7.38)
        if(walk&&!cross)for(const [ax,bx] of [[a0,b0],[a1,b1]]){
          if(ax>a0&&e!==n-1||ax===a0&&e!==0)continue
          p.trim.quad(pt(a,ax,hs+.013),pt(b,bx,hs+.013),pt(b,bx+.107,hs+.013),pt(a,ax+.107,hs+.013),0xb5a58f)
        }
      }
    }
  }
}

export function commons(m:Batch,p:Paving,list:Furniture[],x:number,z:number){
  if(z>244||z< -413||x<1990||x>3113)return
  const [u,d]=yardLocal(x,z)
  if(Math.abs(d)>296)return
  const board=new Batch()
  for(const [i,[a,b]] of walks.entries())if(a<u+291&&b>u-291)soil(p,a,b,i)
  const range=(t:number,v:number)=>Math.hypot(t-u,v-d)
  for(const [i,[a,b]] of bayTrees.entries()){
    const dist=range(a,b)
    if(dist>212)continue
    const [x,z]=yardXY(a,b)
    const r=seeded(a*29193+b*63471)
    const palm=a>8&&a<137&&Math.abs(b)>12&&i%2===0
    if(palm)datePalm(m,x,z,7.992+r()*1.967,dist<64)
    else tree(m,x,z,r,dist<58,undefined,5.16+r()*3.325,([4,0,0,2,5,0,0,3])[i%8])
    if(dist>95||Math.abs(b)<12)continue
    for(let k=-6;k<6;k++){
      const foot=surface(...yardXY(a+k*.443,b+Math.sign(b)*(.483+r()*.613)),.027)
      const high=r()*.794+.41
      smallCrown(m,foot,r,1.756,high,([0xd7eabd,0xe9e496,0xc2eaac])[i%3],dist<52)
      if(dist<42&&r()<.732){
        foot[1]+=high*.523
        flowers(m,foot,.849,[0xff9f32,0xe6cb6a,0xf6e6c4,0x976ab7][i%4],r,17)
      }
    }
  }
  for(const [a,b] of picnicAt)if(range(a,b)<157)picnic(m,board,list,a,b,range(a,b)<52)
  if(range(-74,0)>224)return
  for(const [a,b,kind] of stalls)trailer(m,board,list,a,b,kind,range(a,b)<58)
  arcadeCabana(m,board,range(-22,-4)<57)
  festoon(m,board,range(-74,0)<118)
  return board
}
