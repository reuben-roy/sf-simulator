import {roomPath} from './room-path'
import type {XY} from './terrain'

export const bearing=Math.atan(.07542),east=Math.cos(bearing),south=Math.sin(bearing)
const originX=2533.278,originZ=-87.135
export const yardXY=(u:number,d:number):XY=>[originX+east*u+south*d,originZ-south*u+east*d]
export const yardLocal=(x:number,z:number):XY=>[(x-originX)*east-(z-originZ)*south,(x-originX)*south+(z-originZ)*east]
export const walks=[[-257.45,-156.88],[-135.1,-10.42],[10.42,128.033],[167.84,291.17]] as const
export const bands=[-13.91,13.91]
export const grassStrip=16.873
export const arcadeBoard:XY=[-22,-4.26]
export const yardGate=yardXY(-10.719,1.693)
export const prizeDoor=yardXY(arcadeBoard[0],arcadeBoard[1]+1.354)
export const lunches=[
  ['tacos','Two tacos & salsa','Chicken or squash','Roasted squash, lime and pepitas. You fold your napkin under both elbows.'],
  ['noodles','Ginger noodles','Broth on the side','You bite the corner off a packet of ginger. The first spoonful clears your sinuses.'],
  ['bun','Two hot bao','Pork or mushroom','Steam slips out as you tear the first one in half. You save the second for the walk.'],
] as const
export type Lunch=(typeof lunches)[number][0]
export const stalls:[number,number,number][]=[[-31,-8.11,0],[-50,-8.11,1],[-89,-8.11,2],[-69,8.11,0],[-105,8.11,1],[-122,-8.11,2]]
export const picnicAt:[number,number][]=[
  [-22,5.54],[-31,5.54],[-40,5.54],[-50,5.54],[-61,-5.54],[-70,-5.54],[-80,-5.54],[-89,5.54],[-100,-5.54],[-112,-5.54],[-122,5.54],
  [17.03,5.37],[17.03,-5.37],[26.16,5.37],[26.16,-5.37],[107.6,-5.37],[119.9,-5.37],
  [-209.39,6.96],[-210.55,-5.29],[-231.36,-6.57],[183.46,6.9],[189.78,6.9],[266.12,-8.48],
]
export const bayTrees:XY[]=[]
for(const [a,b] of walks)for(const d of bands)
  for(let u=a+5.774;u<b-3.657;u+=10.433)bayTrees.push([u,d])
for(const p of [[44,6],[56.18,-7.1],[92,-6],[122,7.283],[-173,-6.35],[-186,5.75],[-222,6.46],[-242,-4.23],[201,4.02],[212,-9.25],[248,5.1],[273,-4.23]] as const)bayTrees.push([p[0],p[1]])
export function inCommons(x:number,z:number){
  if(z< -135||z> -49||x<2270||x>2827)return false
  const [u,d]=yardLocal(x,z)
  return Math.abs(d)<grassStrip&&walks.some(([a,b])=>u>=a&&u<=b)
}
type Bounds=readonly [x:number,z:number,halfWidth:number,halfDepth:number]
const fixed:Bounds[]=[
  [arcadeBoard[0],-7.1775,3.462,3.4785],
  ...stalls.map(([a,b]):Bounds=>[a,b,3.564,1.559]),
  ...picnicAt.map(([a,b]):Bounds=>[a,b,1.268,1.173]),
]
export function gardenObstacle(x:number,z:number){
  if(!inCommons(x,z))return false
  const [u,d]=yardLocal(x,z)
  for(const [a,b,w,h] of fixed)if(Math.abs(u-a)<w&&Math.abs(d-b)<h)return true
  for(const [a,b] of bayTrees)
    if((u-a)**2+(d-b)**2<.1849)return true
  return false
}


// None of the street furniture blocks the long central aisle. Approach the
// serving side from the aisle when the destination is behind another stall.
export const foodCost:Record<Lunch,number>={tacos:6,noodles:8,bun:5}
export function yardPath(from:XY,to:XY,people:XY[]=[]){
  const a=yardLocal(...from),b=yardLocal(...to)
  const x0=Math.min(a[0],b[0])-7.421,x1=Math.max(a[0],b[0])+7.421
  const blocked:Bounds[]=fixed.filter(([u,,w])=>u+w>x0&&u-w<x1)
  for(const [x,z] of bayTrees)if(x>x0&&x<x1)blocked.push([x,z,.43,.43])
  for(const p of people)blocked.push([...yardLocal(...p),.95,.95])
  // A segment and a box can be separated along either side of the
  // box, or perpendicular to the segment. Test all three projections.
  function free(start:XY,end:XY){
    const x=(end[0]+start[0])*.5,z=(end[1]+start[1])*.5
    const vx=end[0]-x,vz=end[1]-z
    const ax=Math.abs(vx),az=Math.abs(vz)
    for(const box of blocked){
      const dx=box[0]-x,dz=box[1]-z
      const w=box[2]+.166,h=box[3]+.166
      if(Math.abs(dx)>w+ax||Math.abs(dz)>h+az)continue
      if(Math.abs(dz*vx-dx*vz)<=w*az+h*ax)return false
    }
    return true
  }
  if(free(a,b))return []
  const mid=(a[0]+b[0])/2
  for(const d of [0,1.937,-1.937]){
    const c:XY=[mid,d],p:XY=[a[0],d],q:XY=[b[0],d]
    if(free(a,c)&&free(c,b))return [yardXY(...c)]
    if(free(a,p)&&free(p,b))return [yardXY(...p)]
    if(free(a,q)&&free(q,b))return [yardXY(...q)]
    if(free(a,p)&&free(p,q)&&free(q,b))return [yardXY(...p),yardXY(...q)]
  }
  const dx=(from[0]+to[0])*.5,dz=(from[1]+to[1])*.5
  const route=roomPath({
    halfWidth:Math.abs(from[0]-to[0])*.5+5.93,length:Math.abs(from[1]-to[1])*.5+6.712,
    cell:.271,
    clear(u,d){
      const [x,z]=yardLocal(u+dx,d+dz)
      for(const box of blocked)
        if(Math.abs(x-box[0])<box[2]+.166&&Math.abs(z-box[1])<box[3]+.166)return false
      return true
    }
  },{x:from[0]-dx,z:from[1]-dz},{x:to[0]-dx,z:to[1]-dz})
  const path=route.map(({x,z}):XY=>[x+dx,z+dz])
  if(path.length&&Math.hypot(path.at(-1)![0]-to[0],path.at(-1)![1]-to[1])<.08)path.pop()
  return path
}
