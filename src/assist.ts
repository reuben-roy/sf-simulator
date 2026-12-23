import {bank,wheelBase} from './balance'
import {ahead, type Trip} from './navigation'
import {angleBetween} from './lanes'
import {bound,legalRoadPosition,type District,type VehicleState} from './driving'
import {overlaps,type Box} from './clearance'
import {distance} from './terrain'

export function reservePath(v:VehicleState,trip:Trip,observer:Box){
  const result:Box[]=[]
  for(let i=.25;i<=Math.min(36,13+v.speed*2.05);i+=1.45){
    const path=ahead(trip,i)
    result.push({...observer,p:path.p,angle:path.yaw})
  }
  return result
}

export function followLane(v:VehicleState,trip:Trip,area:District,dt:number,wet:boolean){
  const remaining=trip.length-trip.progress
  const bike=v.mode==='bike'
  const stop=wet?4.35:5.97
  // Read the bend ahead as well as the imminent curve. This prevents
  // accelerating through the middle of a turn after its instruction clears.
  let cap=bike?8.3:15.13
  let next=0
  for(const s of [0,2.5,5,9,14,21,31,44]){
    if(s>remaining)break
    const tangent=ahead(trip,s)
    const change=angleBetween(ahead(trip,s+4).yaw,tangent.yaw)
    if(!s)next=change
    const radius=4/Math.max(.001,Math.abs(change))
    cap=Math.min(cap,Math.sqrt((wet?2.33:3.18)*radius+2*stop*s))
  }
  cap=Math.min(cap,Math.sqrt(Math.max(0,2*stop*remaining)))
  for(const t of trip.turns){
    const d=t.metre-trip.progress
    if(d< -16)continue
    if(d>53)break
    cap=Math.min(cap,Math.sqrt((bike?3.4:5.6)**2+2*stop*Math.max(d,0)))
  }
  if(area.dynamic) {
    const look=v.speed*v.speed/(2*stop)+7
    for(const object of area.dynamic){
      if(distance(object.p,v.p)>look+9)continue
      for(let d=.53;d<=look&&d<=remaining;d+=1.26){
        const {p,yaw}=ahead(trip,d)
        if(overlaps(p,yaw,bike?.92:2.33,bike?.33:.943,object)){
          cap=Math.min(cap,Math.sqrt(2*stop*Math.max(0,d-1.73)))
          break
        }
      }
    }
  }
  const speed=Math.max(0,v.speed+bound(cap-v.speed,-dt*(stop+1),dt*(bike?2.11:3.58)))
  const step=Math.min(remaining,(Math.max(0,v.speed)+speed)*dt*.5)
  const steer=Math.atan((bike?wheelBase:2.72)*next/4)
  const delta=1-Math.exp(-7*dt)
  v.steer+=(steer-v.steer)*delta
  v.pitch+=(.0035*bound((speed-v.speed)/Math.max(.001,dt),-8,5)-v.pitch)*delta
  const lateral=speed*speed*next/4
  if(bike)v.roll=bank(v.roll,lateral,dt)
  else v.roll+=(bound(lateral*-.005,-.22,.22)-v.roll)*delta
  let done=0
  while(done<step){
    const length=Math.min(.31,step-done)
    const {p,yaw}=ahead(trip,length)
    const collision=legalRoadPosition(p,yaw,v.mode,area)
    if(collision){v.speed=0;v.hit=collision;return false}
    v.p=p;v.yaw=yaw
    v.metres+=length;v.spin+=length
    trip.progress+=length
    while(trip.position<trip.line.length-2&&trip.marks[trip.position+1]<trip.progress)trip.position++
    done+=length
  }
  const reached=trip.length-trip.progress<.029
  v.speed=reached?0:speed
  v.hit=reached||speed>.01?'':'Yielding'
  return reached
}
