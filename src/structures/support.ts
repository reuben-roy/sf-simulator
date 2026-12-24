import {type Site,type State,type V,type Blow,type XZ,local,world,clamp,materials,isFrame,isPost,emptyState,yawQ,turn} from './model'
import {buildLayout,bearing,type Layout,type Column} from './lattice'

const g=9.81
type Load={vertical:number;centre:XZ;reactions:Float64Array;survivors:number[];pivot:XZ;ratio:number;moment:number;resistance:number}
export type Failure={
  low:number;high:number;top:number;seats:XZ[];wear:number[]
  direction:V;point:V;arm:number;weight:number
}
export type Report={failure?:Failure;yielded:number;unstable:boolean;changed:boolean}

function distribute(columns:Column[],capacity:Float64Array,load:Float64Array,centre:XZ,total:number,stiffness:number){
  const n=columns.length,forces=new Float64Array(n)
  const active=new Set<number>()
  for(let i=0;i<n;i++){
    if(capacity[i]>0){
      active.add(i);forces[i]+=load[i]
      continue
    }
    // Spread the load from a lost post through its connected beams, one
    // hop at a time. Share at the first ring with intact vertical paths.
    const seen=new Set([i])
    let frontier=[i],sum=0
    while(frontier.length&&!sum){
      const next:number[]=[]
      for(const from of frontier)for(const to of columns[from].ties)
        if(!seen.has(to)){seen.add(to);next.push(to);sum+=capacity[to]}
      frontier=next
    }
    if(sum)for(const j of frontier)forces[j]+=load[i]*capacity[j]/sum
  }
  // A stiff diaphragm also redistributes pressure in proportion to
  // residual axial stiffness before any member exceeds its elastic range.
  let remaining=0
  for(const i of active)remaining+=capacity[i]
  for(const i of active)forces[i]+=(total*capacity[i]/remaining-forces[i])*stiffness
  return equilibrium(columns,capacity,forces,active,centre,total)
}

export function equilibrium(columns:Pick<Column,'x'|'z'>[],capacity:Float64Array,forces:Float64Array,active:Set<number>,centre:XZ,total:number){
  // Project the tributary loads onto force and moment equilibrium. Posts
  // only take compression. Drop unloaded bearings and solve the residual.
  const reactions=new Float64Array(columns.length)
  while(active.size){
    let mass=0,x=0,z=0,original=0
    for(const i of active){
      mass+=capacity[i];x+=columns[i].x*capacity[i];z+=columns[i].z*capacity[i];original+=forces[i]
    }
    x/=mass;z/=mass
    let xx=mass*1e-8,xz=0,zz=mass*1e-8,dx=(centre[0]-x)*total,dz=(centre[1]-z)*total
    for(const i of active){
      const u=columns[i].x-x,v=columns[i].z-z
      xx+=u*u*capacity[i];xz+=u*v*capacity[i];zz+=v*v*capacity[i]
      dx-=u*forces[i];dz-=v*forces[i]
    }
    const det=xx*zz-xz*xz
    const a=(dx*zz-dz*xz)/det,b=(dz*xx-dx*xz)/det
    let worst=0,discard=-1
    for(const i of active){
      const f=forces[i]+capacity[i]*((total-original)/mass+a*(columns[i].x-x)+b*(columns[i].z-z))
      reactions[i]=Math.max(0,f)
      if(f<worst){worst=f;discard=i}
    }
    if(discard<0||worst>-1e-7*total)break
    active.delete(discard)
  }
  return reactions
}

// Allocate the graph on first damage only. Each horizontal diaphragm carries
// tributary gravity into vertical members. The reactions become loads on the
// next floor. A surface hit severs local members, never a global hit counter.
export class Structure{
  readonly layout:Layout
  readonly material
  readonly density:number
  readonly loss:Float64Array
  readonly site:Site
  top:number
  private lean:number
  private stressed=new Set<number>()
  private dirty=true
  private last?:Blow
  constructor(site:Site,state=emptyState(site)){
    this.site=site
    this.layout=buildLayout(site)
    this.material=materials[site.material]
    this.density=this.material.density
    this.top=state.top
    this.lean=state.lean??0
    const n=this.layout.columns.length
    this.loss=new Float64Array(n*(this.layout.floors.length-1))
    for(const [k,v] of state.damage){
      this.loss[k]=v
      this.stressed.add(Math.floor(k/n))
    }
  }
  snapshot():State{
    const damage:[number,number][]=[]
    for(let k=0;k<this.loss.length;k++)if(this.loss[k])damage.push([k,this.loss[k]])
    return {top:this.top,damage,...(this.lean?{lean:this.lean}:{})}
  }
  // Remove a specific load path. Tests use this to compare mirrored layouts
  // without coupling the statics check to projectile tuning.
  weaken(level:number,col:number,amount:number){
    const k=level*this.layout.columns.length+col
    if(this.loss[k]===undefined||this.loss[k]>=1||amount<=0)return
    const value=this.loss[k]+amount
    this.loss[k]=value>.985?1:value
    this.dirty=true
    this.stressed.add(level)
  }
  strike(blow:Blow){
    if(!this.top||blow.power<=0)return
    const {site,layout:{columns,floors,pitch}}=this
    const [x,rawY,z]=local(site,blow.at)
    const direct=blow.mode==='direct',crush=blow.mode==='crush'
    // A breached vessel or pump discharges into the entire small frame.
    // A glancing strike on a support still goes through the local solver.
    if((site.kind==='tank'&&rawY>=(site.clearance??0)||site.kind==='fuel')&&blow.power>=.7){
      this.last=blow
      for(let i=0;i<columns.length;i++)this.weaken(0,i,1)
      return
    }
    const y=clamp(rawY,0,this.top-.001)
    const power=blow.power/this.material.absorb
    let best=Infinity
    const candidates:{i:number;level:number;distance:number}[]=[]
    const rise=floors[1]
    for(let k=0;k<floors.length-1&&floors[k]<this.top;k++){
      const dzY=Math.abs((floors[k]+floors[k+1])/2-y)
      if(dzY>rise*1.57&&!site.piers)continue
      for(let i=0;i<columns.length;i++){
        if(this.loss[k*columns.length+i]>=1)continue
        const c=columns[i]
        const dist=Math.hypot(x-c.x,z-c.z,site.piers?0:dzY*pitch/rise*1.23)
        candidates.push({i,level:k,distance:dist})
        best=Math.min(best,dist)
      }
    }
    this.last=blow
    if(!Number.isFinite(best))return
    // A second shot through a breach can reach the next bay. Beyond the
    // penetration limit an empty opening simply transmits the shot.
    if(direct&&best>pitch*3.3&&columns.length>1&&!site.piers)return
    const radius=Math.max(1.65,pitch)*(direct?(blow.power<.25?.55:1.64):1.18+Math.min(1.25,blow.power*.49))
    const weakProp=!isFrame(site)&&site.kind!=='tank'
    for(const {i,level,distance} of candidates){
      const falloff=Math.max(0,1-(distance-best)/radius)
      const depth=direct?Math.max(.48,1-Math.max(0,best/pitch-1)*.24):1
      const load=crush&&level===Math.floor(y/rise)?Math.max(.56,falloff):falloff
      this.weaken(level,i,power*(weakProp?2.05:1.66)*depth*load*load)
    }
  }
  private levelLoad(level:number,incoming:Float64Array):Load{
    const {site,layout:{columns,floors,pitch},material}=this
    const capacity=new Float64Array(columns.length),survivors:number[]=[],coords:XZ[]=[]
    const load=new Float64Array(columns.length)
    const volumePerMetre=site.size[0]*site.size[2]*this.density
    const slab=volumePerMetre*g*(floors[level+1]-floors[level])
    const original=volumePerMetre*g*(site.size[1]-floors[level])
    let vertical=0,x=0,z=0,resistance=0
    for(const [i,col] of columns.entries()){
      const lost=this.loss[level*columns.length+i]
      const share=slab*col.share*(1-.18*lost)+incoming[i]
      load[i]=share;vertical+=share;x+=col.x*share;z+=col.z*share
      if(lost>=1)continue
      const intact=1-lost
      const s=capacity[i]=original*col.share*material.capacity*intact**1.35
      resistance+=s*material.brace*pitch*.25*intact
      survivors.push(i);coords.push([col.x,col.z])
    }
    const centre:XZ=[x/vertical,z/vertical]
    const pivot=bearing(coords,centre)
    const moment=vertical*Math.hypot(x/vertical-pivot[0],z/vertical-pivot[1])
    const reactions=distribute(columns,capacity,load,pivot,vertical,Math.min(.92,material.brace*1.75))
    let ratio=0
    for(const i of survivors)ratio=Math.max(ratio,reactions[i]/capacity[i])
    return {vertical,centre,pivot,moment,resistance,reactions,survivors,ratio}
  }
  private breakAt(k:number,load:Load):Failure{
    const {layout:{columns,floors},site}=this
    const low=floors[k],top=this.top
    const dx=load.centre[0]-load.pivot[0],dz=load.centre[1]-load.pivot[1]
    const arm=Math.hypot(dx,dz)
    const direction:V=arm>.001?turn([dx/arm,0,dz/arm],yawQ(site.yaw)):[0,0,0]
    const point=world(site,[load.pivot[0],low,load.pivot[1]])
    const seats=load.survivors.map((i):XZ=>[columns[i].x,columns[i].z])
    const wear=load.survivors.map(i=>this.loss[k*columns.length+i])
    const post=isPost(site)
    const high=site.clearance??(post||!isFrame(site)?0:low+Math.min((top-low)*.28,(floors[k+1]-low)*.91))
    if(this.last&&site.kind!=='building'&&!arm){
      direction[0]=this.last.direction[0];direction[2]=this.last.direction[2]
    }
    this.top=low
    this.loss.fill(0,k*columns.length)
    for(const y of this.stressed)if(y>=k)this.stressed.delete(y)
    this.lean=0
    return {low,high,top,seats,wear,direction,point,arm,weight:load.vertical}
  }
  advance(dt:number):Report{
    const {layout:{columns,floors},material}=this
    const report:Report={changed:this.dirty,yielded:0,unstable:false}
    this.dirty=false
    if(!this.stressed.size||!this.top)return report
    const incoming=new Float64Array(columns.length)
    const low=Math.min(...this.stressed)
    for(let k=floors.length-2;k>=low;k--){
      if(floors[k]>=this.top)continue
      const load=this.levelLoad(k,incoming)
      if(!load.survivors.length||load.moment>load.resistance+.0001){
        // An unbalanced load has to exhaust the remaining rotational
        // restraint. Stronger ties can hold the same setback much longer.
        if(load.survivors.length){
          const slack=(load.moment-load.resistance)/load.vertical
          this.lean+=dt*(.35+slack)/material.ductility
          report.unstable=true
          if(this.lean<.52){incoming.set(load.reactions);continue}
        }
        report.failure=this.breakAt(k,load)
        report.changed=true;report.unstable=this.stressed.size>0
        return report
      }
      if(load.ratio>1.001){
        const original=this.site.size[0]*this.site.size[2]*this.density*g*(this.site.size[1]-floors[k])
        for(const i of load.survivors){
          const index=k*columns.length+i
          const capacity=original*columns[i].share*material.capacity*(1-this.loss[index])**1.35
          const excess=load.reactions[i]/capacity-1
          if(excess<=.001)continue
          const before=this.loss[index]
          this.weaken(k,i,dt*Math.min(7,Math.sqrt(excess)*1.46)/material.ductility)
          report.unstable=true
          if(before<1&&this.loss[index]===1)report.yielded++
        }
      }
      incoming.set(load.reactions)
    }
    report.changed||=this.dirty
    return report
  }
}
