export type FloorPoint={x:number;z:number}
type Floor={halfWidth:number;length:number;cell?:number;clear:(x:number,z:number,r?:number)=>boolean}
const length=(p:FloorPoint,q:FloorPoint)=>Math.hypot(p.x-q.x,p.z-q.z)

export function accessible(k:Floor,p:FloorPoint,q:FloorPoint){
  const n=Math.max(1,Math.ceil(length(p,q)/(k.cell?k.cell*.313:.047)))
  for(let i=1;i<=n;i++){
    const t=i/n
    if(!k.clear(p.x+(q.x-p.x)*t,p.z+(q.z-p.z)*t))return false
  }
  return true
}

// An indoor tap follows the same collision tests as walking. Trim the grid
// route only when every point along the shortcut clears the furniture.
export function roomPath(k:Floor,from:FloorPoint,to:FloorPoint):FloorPoint[]{
  if(accessible(k,from,to))return [to]
  const cell=k.cell??.136
  const w=Math.ceil(2*k.halfWidth/cell)+1,d=Math.ceil(2*k.length/cell)+1
  const cells=w*d
  const originX=Math.round((from.x+k.halfWidth)/cell)
  const originZ=Math.round((from.z+k.length)/cell)
  const point=(i:number)=>({x:from.x+(i%w-originX)*cell,z:from.z+(Math.floor(i/w)-originZ)*cell})
  const prev=new Int32Array(cells).fill(-2)
  const queue=new Uint32Array(cells)
  const start=originZ*w+originX
  let best=start,gap=Infinity
  prev[start]=-1;queue[0]=start
  for(let i=0,end=1;i<end;i++){
    const here=queue[i],p=point(here),dist=length(p,to)
    if(dist<gap){best=here;gap=dist}
    if(gap<cell*.7072)break
    for(const delta of [-1,1,-w,w]){
      const j=here+delta
      if(j<0||j>=cells||prev[j]!==-2)continue
      if(Math.abs(j%w-here%w)>1)continue
      const n=point(j)
      if(!k.clear(n.x,n.z)){prev[j]=-3;continue}
      if(!accessible(k,p,n))continue
      prev[j]=here
      queue[end++]=j
    }
  }
  const reverse:FloorPoint[]=[]
  if(accessible(k,point(best),to))reverse.push(to)
  for(let i=best;i>=0;i=prev[i])reverse.push(point(i))
  const path=[]
  let p=from
  for(let i=reverse.length-2;i>=0;i--){
    if(i>0&&accessible(k,p,reverse[i-1]))continue
    path.push(p=reverse[i])
  }
  return path
}
