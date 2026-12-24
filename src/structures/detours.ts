import {direction,lane,type Link} from '../lanes'
import type {Collider} from '../buildings'
import {streets,type Road,type XY,nearest} from '../terrain'

// Distances along a directed lane. A car already beyond a pile can still
// leave. A car on the far side can approach a doorway up to the blockage.
type Cut={begin:number;end:number}
export class Closures{
  lanes=new Map<Link,Cut[]>()
  roads=new Set<Road>()
  add(wall:Collider,edge:Link){
    const origin=lane(edge,0)
    const dx=edge.road.dx*edge.dir,dz=edge.road.dz*edge.dir
    const project=([x,z]:XY):XY=>[(x-origin[0])*dx+(z-origin[1])*dz,(z-origin[1])*dx-(x-origin[0])*dz]
    let begin=Infinity,end=-Infinity
    const include=(t:number)=>{begin=Math.min(begin,t);end=Math.max(end,t)}
    const width=1.08
    let a=project(wall.points.at(-1)!)
    for(const point of wall.points){
      const b=project(point)
      if(Math.abs(b[1])<width)include(b[0])
      for(const side of [-width,width]){
        if((a[1]<side)!==(b[1]<side))include(a[0]+(b[0]-a[0])*(side-a[1])/(b[1]-a[1]))
      }
      a=b
    }
    if(end<-.5||begin>edge.road.len+.5)return
    const cuts=this.lanes.get(edge)??[]
    cuts.push({begin:Math.max(0,begin-.7),end:Math.min(edge.road.len,end+.7)})
    this.lanes.set(edge,cuts)
    this.roads.add(edge.road)
  }
  addArea(walls:Collider[],x:number,z:number,radius:number){
    if(!walls.length)return
    for(const road of streets()){
      if(Math.abs(x-road.a[0])>radius+road.len||Math.abs(z-road.a[1])>radius+road.len||
        nearest(x,z,[road]).dist>radius)continue
      const a=direction(road,1),b=direction(road,-1)
      for(const wall of walls){
        if(nearest(wall.x,wall.z,[road]).dist>wall.r+5)continue
        this.add(wall,a);this.add(wall,b)
      }
    }
  }
  blocks(edge:Link,from=0,to=edge.road.len){
    return this.lanes.get(edge)?.some(c=>c.begin<=to&&c.end>=from)??false
  }
  ahead(edge:Link,at:number){
    let gap=Infinity
    for(const c of this.lanes.get(edge)??[])if(c.end>=at)gap=Math.min(gap,c.begin-at)
    return gap
  }
}
export let closures:Closures|undefined
export function routeAround(value?:Closures){closures=value}
