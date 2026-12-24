import {yardXY, yardLocal,bearing,inCommons} from './bay-grid'
import * as T from 'three'
import {type Box,overlaps} from './clearance'
import {type District,offset} from './driving'
import {respond} from './stumble'
import type {Incidents} from './structures/city'
import {bypass} from './structures/response-paths'
import {makeFigure} from './figures'
import {obstacle} from './locomotion'
import {axis,inPlaza,promenade} from './concourse'
import {cityCenter,port} from './zebra'
import {portGround} from './embarcadero'
import {civicGround} from './civic'
import {start,onTrail} from './panhandle'
import {along,distance,ground,nearest,seeded,type XY} from './terrain'

type Walker=Box&{
  actor:ReturnType<typeof makeFigure>
  speed:number
  stride:number
  walking:boolean
  left:number
  facing:number
  delay:number
  state:number
  inspectAt?:number
  alert?:number
  bypass?:{path:XY[];resume:number}
}
const turn=(from:number,to:number)=>Math.atan2(Math.sin(to-from),Math.cos(to-from))

export function neighborhoodLife(id:number,shadow:(group:T.Group,w:number,l:number)=>void,figure=makeFigure,city?:Incidents){
  const root=new T.Group(),people:Walker[]=[]
  const random=seeded(5163*id+398923)
  let number=0,check=-1,detours=0
  function retire(o:Walker) {
    o.actor.dispose()
    people.splice(people.indexOf(o),1)
  }
  function create(p:XY,yaw:number,d:number,trail=false){
    const actor=figure(-1-(number*5+id)%12)
    const pace=trail&&random()>.65?2.86:random()*.49+1.10
    shadow(actor.root,.806,.53)
    root.add(actor.root)
    people.push({p,angle:yaw,facing:yaw,width:.285,length:.242,reason:'Pedestrian',actor,speed:pace,stride:random()*12,walking:true,left:d,delay:0,state:0})
    number++
  }
  // A divided boulevard often has two centrelines. A point offset from
  // the first one can be in moving traffic on the other carriageway.
  function roadway(p:XY,area:District){
    const snap=nearest(...p,area.roads)
    return snap.dist<snap.road.width+.38
  }
  function populate(at:XY,area:District,near:boolean,dark:boolean){
    const plaza=Math.hypot(at[0]-994,at[1]+2145)<1830
    const max=dark?9:plaza?29:18
    if(people.length>=max)return
    const tooClose=near?13.8:51
    const open=(p:XY)=>distance(p,at)>tooClose&&distance(p,at)<108&&!obstacle(p,area)&&!people.some(o=>distance(o.p,p)<2.2)
    // Carry the public promenades all the way through the square. Populate
    // them before the sidewalks so people use the part of town in view.
    if(civicGround(...at)!==undefined||Math.hypot(at[0]-196,at[1]+1050)<96){
      let count=0
      for(const v of [117,96,173,197])for(const u of [-5.11,2.53,-2.08,5.06]){
        const p=cityCenter.at(u+random()*1.47-.67,v+random()*10)
        if(count>=(dark?4:15)||people.length>=max||!open(p)||roadway(p,area))continue
        create(p,cityCenter.yaw+(u<0?Math.PI:0),55+random()*57)
        count++
      }
    }
    if(Math.hypot(at[0]-port.cx,at[1]-port.cz)<162){
      for(const u of [32,-33,-47,4,59,-66,77])for(const v of [27,35.1,79.3,115.6]){
        if(people.length>=Math.round(max*.54))break
        const p=port.at(u+random()*12,v+random()*2-.91)
        if(portGround(...p)===undefined||!open(p)||roadway(p,area))continue
        create(p,port.yaw+Math.PI*(random()>.5?.5:-.5),38+random()*59)
      }
    }
    if(inPlaza(...at)){
      for(const u of [-16,-6,-3,3,6,16])for(const v of [22,56,78,124]){
        const p=promenade(u+random()*1.82,v+random()*9)
        if(open(p)&&people.length<max)create(p,axis+(u<0?Math.PI:0),60+random()*61,true)
      }
    }
    if(onTrail(...at)){
      const yaw=start[2],x=at[0]-start[0],z=at[1]-start[1]
      const t=x*Math.sin(yaw)+z*Math.cos(yaw)
      for(const k of [-51,-23,19,31,46,55,76,98]){
        const sign=random()>.51?1:-1
        const q=offset([start[0],start[1]],yaw,t+k+random()*4,sign*(.96+random()*.41))
        if(onTrail(...q)&&open(q)&&people.length<max&&!people.some(o=>distance(q,o.p)<7))
          create(q,yaw+(sign<0?Math.PI:0),65+random()*88,true)
      }
    }
    if(at[0]>2210&&at[0]<2881&&Math.abs(at[1]+88)<107){
      const [center]=yardLocal(...at)
      for(const k of [-19,12,-29,33,-42,52,-62,77,-87]){
        const dir=random()>.51?1:-1
        const p=yardXY(center+k+random()*4,dir*(.819+random()*.687))
        if(inCommons(...p)&&open(p)&&!roadway(p,area)&&people.length<max)
          create(p,bearing+dir*Math.PI*.5,29+random()*37)
      }
    }
    const roads=area.roads.map(r=>nearest(...at,[r])).filter(v=>v.road.len>31&&v.dist<109)
      .sort((a,b)=>a.dist-b.dist)
    for(const snap of roads){
      const r=snap.road
      for(let k=0;k<(plaza?14:9);k++){
        if(people.length>=max)return
        const t=k<3?snap.t+random()*35-14:10+random()*(r.len-20)
        const side=k%2===0?1:-1
        if(t<10||t>r.len-10)continue
        const sign=random()>.5?1:-1
        const s=r.width+(side===sign?1.98:2.68)
        const p=along(r,t,side*s)
        if(!open(p)||roadway(p,area))continue
        const yaw=Math.atan2(sign*r.dx,sign*r.dz)
        create(p,yaw,Math.max(1,sign===1?r.len-t-8:t-8))
        if(plaza&&random()>.54){
          const other=offset(p,yaw,-.47,.78)
          if(open(other)&&!roadway(other,area)&&people.length<max)create(other,yaw,sign===1?r.len-t-8:t-8)
        }
      }
    }
  }
  function tick(dt:number,time:number,at:XY,area:District,avoid:Box[],dark:boolean){
    if(time>=check){
      populate(at,area,check<0,dark)
      check=time+.98
    }
    for(let i=people.length-1;i>=0;i--){
      const o=people[i],d=distance(o.p,at)
      if(d>125){retire(o);continue}
      if(o.yielded){
        o.walking=false
        const done=respond(o.actor,o.p,o.facing,o.yielded,dt,time,area,avoid[0],
          (x,z)=>ground(x,z)+(inCommons(x,z)?.068:onTrail(x,z)?-.038:inPlaza(x,z)?-.019:civicGround(x,z)??portGround(x,z)??.181))
        if(done){o.yielded=undefined;o.delay=.48;o.left=Math.max(4,o.left)}
        continue
      }
      if(city&&!o.bypass&&o.delay<=0&&time>=(o.inspectAt??0)){
        o.inspectAt=time+.53+(i%7)*.057
        const path=bypass(o.p,o.angle,city.walls,area)
        if(path){
          detours++
          o.delay=.53;o.alert=.53
          if(path.length)o.bypass={path,resume:o.angle}
          else {o.angle+=Math.PI;o.left=19+random()*14}
        }
      }
      if(o.bypass){
        const {path,resume}=o.bypass
        if(distance(o.p,path[0])<.135)path.shift()
        if(path.length)o.angle=Math.atan2(path[0][0]-o.p[0],path[0][1]-o.p[1])
        else {o.angle=resume;o.bypass=undefined}
      }
      const delta=dt*o.speed
      o.delay-=dt
      const to=offset(o.p,o.angle,delta,0)
      const wait=avoid.some(q=>overlaps(to,o.angle,.66,.27,q))
      const blocked=obstacle(to,area)||roadway(to,area)
      if((blocked||o.left<.03&&!o.bypass)&&o.delay<=0){
        o.angle=(o.bypass?.resume??o.angle)+Math.PI
        o.bypass=undefined
        o.left=20+random()*67
        o.delay=.62+random()*.89
        o.state++
        if(d>48&&o.state>=2){retire(o);continue}
      }
      o.walking=o.delay<=0&&!blocked&&!wait
      if(o.walking){
        o.p=to
        o.left-=delta
        o.stride+=delta*(o.speed>2?2.23:4.12)
      }
      o.facing+=turn(o.facing,o.angle)*(1-Math.exp(-dt*6.21))
      const {actor}=o
      actor.root.position.set(o.p[0],ground(...o.p)+(inCommons(...o.p)?.068:onTrail(...o.p)?-.038:inPlaza(...o.p)?-.019:civicGround(...o.p)??portGround(...o.p)??.181),o.p[1])
      actor.root.rotation.y=o.facing
      if(o.alert&&o.alert>0){
        const recoil=Math.sin(Math.PI*o.alert/.53)
        actor.brace(time,recoil*.083,-recoil*.12,recoil*.51,.15,0)
        o.alert-=dt
      }else actor.step(o.walking?o.stride:time,o.walking,o.speed>2)
    }
  }
  return {root,tick,people,get detours(){return detours},reset(){for(const o of [...people])retire(o);check=-1;detours=0}}
}
