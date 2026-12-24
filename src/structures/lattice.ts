import {type Site,type XZ,type Bounds,type State,clamp,isPost,isFrame} from './model'

// The same grid is used for visible cuts, collision gaps and load paths.
// Discard cells outside concave footprints. A cell's share of each floor's
// weight follows its occupied area, rather than the enclosing rectangle.
export type Column={x:number;z:number;share:number;cell:Bounds;ties:number[]}
export type Layout={columns:Column[];floors:number[];pitch:number;nx:number;nz:number}
function inside(x:number,z:number,poly:XZ[]){
  let hit=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [x1,z1]=poly[j],[x2,z2]=poly[i]
    if((z1>z)!==(z2>z)&&x<(x2-x1)*(z-z1)/(z2-z1)+x1)hit=!hit
  }
  return hit
}
export function buildLayout(site:Site):Layout{
  const [w,h,d]=site.size
  const deck=site.clearance
  const prop=!isFrame(site)&&!site.piers
  const small=prop||isPost(site)
  const nx=small?1:clamp(Math.ceil(w/6),3,7)
  const nz=small?1:clamp(Math.ceil(d/6),3,7)
  const dx=w/nx,dz=d/nz
  const pitch=site.piers?Math.min(w,d)*.42:Math.sqrt(dx*dz)
  const n=small||deck||site.piers?1:clamp(Math.round(h/4.6),1,26)
  const floors=Array.from({length:n+1},(_,i)=>i*h/n)
  const columns:Column[]=[]
  function column(x:number,z:number,a:number,b:number,spanX:number,spanZ:number,share:number){
    columns.push({x,z,share,ties:[],cell:{lo:[a,0,b],hi:[a+spanX,h/n,b+spanZ]}})
  }
  if(site.piers){
    for(const [x,z] of site.piers)column(x,z,x-.38,z-.38,.76,.76,1)
  }else for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const a=-w/2+dx*i,b=-d/2+dz*j
    const poly=site.outline
    if(!poly||small){
      column(a+dx*.5,b+dz*.5,a,b,dx,dz,1)
      continue
    }
    let cx=0,cz=0,count=0
    for(let u=.5;u<4;u++)for(let v=.5;v<4;v++){
      const x=a+dx*u/4,z=b+dz*v/4
      if(!inside(x,z,poly))continue
      cx+=x;cz+=z;count++
    }
    if(count)column(cx/count,cz/count,a,b,dx,dz,count/16)
  }
  if(!columns.length)column(0,0,-w/2,-d/2,w,d,1)
  const sum=columns.reduce((v,c)=>v+c.share,0)
  for(const col of columns)col.share/=sum
  for(const [i,a] of columns.entries()){
    // The slab links neighbouring posts. Custom decks bridge between
    // their actual bearings, independently of the facade grid.
    let next=-1,nearest=Infinity
    for(const [j,b] of columns.entries()){
      if(i===j)continue
      const distance=Math.hypot((a.x-b.x)/dx,(a.z-b.z)/dz)
      if(distance<nearest){nearest=distance;next=j}
      if(distance<=1.53||site.piers)a.ties.push(j)
    }
    if(!a.ties.length&&next>=0){
      a.ties.push(next)
      if(!columns[next].ties.includes(i))columns[next].ties.push(i)
    }
  }
  return {columns,floors,pitch,nx,nz}
}
export function damageCells(site:Site,state:State,layout=buildLayout(site)){
  const {columns,floors}=layout
  const cells:{bounds:Bounds;loss:number;key:number}[]=[]
  for(const [key,loss] of state.damage){
    const index=Math.floor(key/columns.length),cell=columns[key%columns.length]?.cell
    if(!cell||floors[index]>=state.top||loss<.15)continue
    const {lo,hi}=cell
    const bounds:Bounds={lo:[lo[0],floors[index],lo[2]],hi:[hi[0],Math.min(state.top,floors[index+1]),hi[2]]}
    cells.push({bounds,loss,key})
  }
  return cells
}

const cross2=(a:XZ,b:XZ,c:XZ)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
export function hull(points:XZ[]){
  if(points.length<3)return [...points]
  const ordered=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1])
  function chain(p:XZ[]){
    const half:XZ[]=[]
    for(const v of p){
      while(half.length>1&&cross2(half[half.length-2],half[half.length-1],v)<=1e-7)half.pop()
      half.push(v)
    }
    half.pop()
    return half
  }
  return [...chain(ordered),...chain(ordered.reverse())]
}
// The nearest compressive reaction centre. Its offset from the load line
// is the overturning arm. A line or a single remaining post is valid.
export function bearing(supports:XZ[],load:XZ):XZ{
  const ring=hull(supports)
  if(!ring.length)return load
  let nearest=Infinity,pivot=ring[0],inside=ring.length>=3
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[j],b=ring[i],u=b[0]-a[0],v=b[1]-a[1]
    if(cross2(a,b,load)<-1e-6)inside=false
    const t=clamp(((load[0]-a[0])*u+(load[1]-a[1])*v)/Math.max(1e-8,u*u+v*v),0,1)
    const x=a[0]+u*t,z=a[1]+v*t,dist=(load[0]-x)**2+(load[1]-z)**2
    if(dist<nearest){nearest=dist;pivot=[x,z]}
  }
  return inside?load:pivot
}
