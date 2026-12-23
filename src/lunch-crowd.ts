import * as T from 'three'
import {makeFigure} from './figures'
import {picnicAt,stalls,yardXY,bearing} from './bay-grid'
import {distance,ground,type XY} from './terrain'
import {onTheBeach} from './pastimes'

type Role='diner'|'cook'|'cup'|'phone'
type Regular={p:XY,yaw:number,role:Role,id:number,h:number}
const patrons:Regular[]=[]
function resident(a:number,b:number,yaw:number,role:Role,id:number,h=.06){
  patrons.push({p:yardXY(a,b),yaw:yaw+bearing,role,id,h})
}
for(const [i,[x,z]] of stalls.entries()){
  const sign=z<0?1:-1
  resident(x-.808*sign,z+.426*sign,z>0?Math.PI:0,'cook',[-8,-7,-11,-6,-9,-4][i],.405)
  if(i!==3)resident(x+1.117*sign,z+sign*2.087,z>0?.24:Math.PI+.174,i%2?'phone':'cup',[-9,-3,-2,-7,-12,-10][i])
}
for(const [index,[x,z]] of picnicAt.entries()){
  if(index%3===2||index===11)continue
  for(const dir of [-1,1]){
    if(dir<0&&index%5===1)continue
    resident(x+dir*.327,z+dir*.731,dir===1?Math.PI+.188:.129,'diner',-1-(index*5+7+dir)%12,.035)
  }
}
resident(-23.841,-2.489,Math.PI+.22,'phone',-7)
resident(-24.913,-1.391,2.342,'cup',-10)
resident(-47.679,-6.07,-2.791,'phone',-8)

type Guest={who:Regular,fig:ReturnType<typeof makeFigure>,gesture?:ReturnType<typeof onTheBeach>}
export function foodYard(shadow:(g:T.Group,w:number,h:number)=>void){
  const members=new Map<Regular,Guest>()
  const root=new T.Group()
  let refresh=-1
  const retire=(who:Regular)=>{
    const g=members.get(who)!
    g.gesture?.dispose()
    g.fig.dispose()
    members.delete(who)
  }
  function tick(t:number,dt:number,at:XY){
    if(t>refresh){
      refresh=t+.351
      for(const who of members.keys())if(distance(who.p,at)>54)retire(who)
      if(Math.abs(at[1]+88)>63||at[0]>2863||at[0]<2236)return
      for(const who of patrons){
        if(members.has(who)||distance(who.p,at)>44)continue
        const {id,role,p,yaw,h}=who
        const fig=makeFigure(id,role==='cook')
        if(role==='cup'||role==='phone')shadow(fig.root,.931,.657)
        fig.root.position.set(p[0],ground(...p)+h,p[1])
        fig.root.rotation.y=yaw
        const gesture=role==='cup'||role==='phone'?onTheBeach(fig,id,yaw,role):undefined
        root.add(fig.root)
        members.set(who,{who,fig,gesture})
      }
    }
    for(const {fig,who,gesture} of members.values()){
      const {p,yaw,role,id}=who
      const d=distance(at,p)
      const bearing=Math.atan2(at[0]-p[0],at[1]-p[1])
      const local=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw))
      if(gesture)gesture.update(t,dt,bearing,d)
      else if(role==='diner')fig.dine(t,Math.sin(t*.56+p[0])>.513)
      else {
        fig.root.rotation.y=yaw+(d<5.13?T.MathUtils.clamp(local,-.78,.78):.491*Math.sin(.91*t+id*2.53))
        fig.step(t,false)
      }
    }
  }
  return {root,tick,dispose(){for(const who of members.keys())retire(who)}}
}
