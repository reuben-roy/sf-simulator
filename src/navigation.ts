import {angleBetween,blend,direction,forward,lane,type Link} from './lanes'
import {type XY,streets,nearest,distance} from './terrain'
import {bound} from './driving'
import {closures} from './structures/detours'

type Node={edge:Link; parent?:Node; cost:number; score:number}
type Access={edge:Link; t:number; penalty:number}
export type Turn={metre:number; street:string; angle:number}
type Segment={edge:Link;from:number;to:number}
export type Trip={
  line:XY[]
  marks:number[]
  turns:Turn[]
  length:number
  finish:XY
  lastWalk:number
  street:string
  position:number
  progress:number
}

// Cost is measured on directed lanes, including the approach to an
// intersection. A cheap route on the opposite side of an impassable block
// must not be able to win just because its final vertex is close.
function access(point:XY,yaw?:number){
  const faces:Access[]=[]
  let best=Infinity
  for(const road of streets()){
    if(road.len<4)continue
    if(Math.abs(road.a[0]-point[0])>road.len+best+16||Math.abs(road.a[1]-point[1])>road.len+best+16)continue
    const d=nearest(...point,[road])
    if(d.dist>best+19)continue
    for(const sign of [1,-1]){
      const edge=direction(road,sign)
      if(edge.width<0)continue
      const t=bound(sign>0?d.t:road.len-d.t,0,road.len)
      const delta=yaw===undefined?0:Math.abs(angleBetween(yaw,edge.yaw))
      const roadCost=distance(lane(edge,t),point)
      const penalty=roadCost+delta*2.55
      if(penalty>best+19)continue
      best=Math.min(best,penalty)
      faces.push({edge,t,penalty})
    }
  }
  return faces.filter(f=>f.penalty<=best+18).sort((a,b)=>a.penalty-b.penalty)
}

function solve(start:Access,goals:Access[],destination:XY,skip:Set<Link>){
  const queue:Node[]=[],cost=new Map<Link,number>()
  const targets=new Map(goals.map(v=>[v.edge,v]))
  let final:Node|undefined,best=Infinity,finish:Access|undefined
  function relax(edge:Link,d:number,parent?:Node){
    if((cost.get(edge)??Infinity)<=d)return
    const goal=targets.get(edge)
    const begin=!parent?start.t:0
    if(goal&&goal.t>=begin&&!closures?.blocks(edge,begin,goal.t)){
      const total=d+goal.t-begin+goal.penalty*13
      if(total<best){
        best=total
        final={edge,parent,cost:d,score:total}
        finish=goal
      }
    }
    if(closures?.blocks(edge,begin))return
    cost.set(edge,d)
    const score=d+edge.road.len-begin+distance(edge.to,destination)
    if(score>=best)return
    let i=queue.length
    while(i){
      const p=(i-1)>>1
      if(queue[p].score<=score)break
      queue[i]=queue[p]
      i=p
    }
    queue[i]={edge,parent,cost:d,score}
  }
  relax(start.edge,0)
  while(queue.length){
    const cur=queue[0]
    if(cur.score>=best)break
    const last=queue.pop()!
    if(queue.length){
      let i=0
      while(2*i+1<queue.length){
        let n=2*i+1
        if(queue[n+1]?.score<queue[n].score)n++
        if(queue[n].score>=last.score)break
        queue[i]=queue[n]
        i=n
      }
      queue[i]=last
    }
    const e=cur.edge
    if(cur.cost!==cost.get(e))continue
    const length=e.road.len-(cur.parent?0:start.t)
    for(const q of e.end){
      if(q.road===e.road||q.width<0||skip.has(q))continue
      const change=Math.abs(angleBetween(q.yaw,e.yaw))
      if(change>2.48)continue
      const penalty=change*9+(q.road.name===e.road.name?0:17)+(q.width<1?95:0)
      const d=cur.cost+length*(e.road.major?1:1.065)+penalty
      relax(q,d,cur)
    }
  }
  if(!final||!finish)return
  const list:Segment[]=[]
  for(let v:Node|undefined=final;v;v=v.parent)list.push({edge:v.edge,from:v.parent?0:start.t,to:v===final?finish.t:v.edge.road.len})
  list.reverse()
  return list
}
function corners(legs:Segment[],origin:XY,goal:XY):Trip {
  const line=[origin],marks=[0],turns:Turn[]=[]
  let length=0
  function push(p:XY){
    const d=distance(line[line.length-1],p)
    if(d<.035)return
    length+=d
    line.push(p);marks.push(length)
  }
  let prev=legs[0]
  const first=prev.edge
  const leadIn=Math.min(8,(prev.to-prev.from)*.27)
  if(leadIn>2&&distance(origin,lane(first,prev.from))>.66){
    for(let j=1;j<=7;j++){
      const t=j/7
      const point=lane(first,prev.from+leadIn*t)
      const start=lane(first,prev.from)
      const weight=1-t*t*(3-2*t)
      push([point[0]+(origin[0]-start[0])*weight,point[1]+(origin[1]-start[1])*weight])
    }
  }
  for(const leg of legs.slice(1)){
    const a=prev.edge,b=leg.edge
    const angle=angleBetween(b.yaw,a.yaw)
    const width=bound(7.4+Math.sign(angle)*1.9,5.5,9.3)
    const before=Math.min(width,(prev.to-prev.from)*.45)
    const after=Math.min(width,(leg.to-leg.from)*.45)
    const p=lane(a,prev.to-before),q=lane(b,leg.from+after)
    const u=lane(a,prev.to),v=lane(b,leg.from)
    // The two tangents meet at the intersection of offset lane centerlines.
    // Ease shallow changes in street width with two controls instead.
    const reach=Math.min(3.8,(a.width+b.width)*.5*Math.tan(Math.abs(angle)*.5))*Math.sign(angle)
    const cp=lane(a,prev.to+reach),cq=lane(b,leg.from-reach)
    const c=blend(cp,cq,.5)
    const start=blend(p,Math.abs(angle)>.4?c:u,.663)
    const end=blend(q,Math.abs(angle)>.4?c:v,.663)
    push(p)
    if(Math.abs(angle)>.48)turns.push({metre:length,street:b.road.name,angle})
    const samples=Math.abs(angle)>.07?18:4
    for(let j=1;j<=samples;j++){
      const t=j/samples
      const left=blend(p,start,t),mid=blend(start,end,t),right=blend(end,q,t)
      push(blend(blend(left,mid,t),blend(mid,right,t),t))
    }
    prev=leg
  }
  const finish=lane(prev.edge,prev.to)
  push(finish)
  if(line.length===1){line.push(finish);marks.push(distance(origin,finish));length=marks[1]}
  return {line,marks,turns,length,street:prev.edge.road.name,finish,lastWalk:distance(finish,goal),position:0,progress:0}
}
export function directions(origin:XY,destination:XY,yaw?:number,avoid:Link[]=[]){
  const starts=access(origin,yaw)
  const goals=access(destination)
  if(!starts.length||!goals.length)return
  const obstacles=new Set(avoid)
  const close=goals.filter(g=>g.penalty<=goals[0].penalty+4)
  for(const start of starts.slice(0,12)){
    if(start.penalty>starts[0].penalty+12)continue
    const path=solve(start,close,destination,obstacles)??(goals.length>close.length?solve(start,goals,destination,obstacles):undefined)
    if(path)return corners(path,origin,destination)
  }
}
export function track(trip:Trip,p:XY){
  let best=Infinity,at=trip.position,metres=0
  const {line,marks}=trip
  for(let i=Math.max(0,trip.position-12);i<Math.min(line.length-1,trip.position+32);i++){
    const a=line[i],b=line[i+1],len=marks[i+1]-marks[i]
    const t=bound(((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/(len*len||1),0,1)
    const d=distance(p,blend(a,b,t))
    if(d<best){best=d;at=i;metres=marks[i]+t*len}
  }
  trip.position=at;trip.progress=metres
  return best
}

export function ahead(trip:Trip,offset:number){
  const s=Math.max(0,Math.min(trip.length,trip.progress+offset))
  const {line,marks}=trip
  let i=trip.position
  while(i<line.length-2&&marks[i+1]<s)i++
  while(i>0&&marks[i]>s)i--
  const p=line[i],q=line[i+1]
  return {p:blend(p,q,(s-marks[i])/(marks[i+1]-marks[i]||1)),yaw:forward(p,q)}
}
export function miles(metres:number){
  return metres>156?(metres/1609.34).toFixed(1)+' mi':Math.round(metres*3.28084/5)*5+' ft'
}
export function cue(trip:Trip){
  const turn=trip.turns.find(t=>t.metre>trip.progress-3.2)
  if(turn){
    const distance=Math.max(0,turn.metre-trip.progress)
    return {arrow:turn.angle>0?'↰':'↱',instruction:(turn.angle>0?'Left':'Right')+(distance<9?' now':' in '+miles(distance)),street:turn.street}
  }
  const delta=trip.length-trip.progress
  return {arrow:delta<14?'P':'↑',instruction:delta<14?'Park here':'Continue '+miles(delta),street:trip.street}
}
