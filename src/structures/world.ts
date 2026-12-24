import {type Body,type Collision,type Physics,type Cuboid,rigidWorld} from './rigid'
import {type V,type Pose,type Site,type State,type Command,type ScenePatch,type Blow,type Snapshot,type Frame,type Block,type Debris,type Bounds,whole,yawQ,scale,world,materials,center,volume,extent,turn,plus,minus,length,norm,cross,clamp,isFrame,isPost,isPole,stride} from './model'
import {Structure,type Failure} from './support'
import {pavement,standing,cuboid,collisionSize,ledges} from './shapes'
import {split,crush,type Part} from './split'
import {fold,foldContact,sideLoad} from './fold'
import {breach,inherit} from './breach'
import {capacities,hitPosts,pressure,wearPosts} from './bearings'
import {atContact,supportedBy,atRest,type Rest} from './pile'
import {damageCells} from './lattice'

type Active=Block&Rest&{body:Body;age:number}
type Region={
  site:Site
  state?:State
  graph?:Structure
  solid?:Body
  ledge?:Body
  capacity?:number[]
  last?:Blow
  motion:Set<Active>
  rubble:Debris[]
  pile?:Body
  strikes:number
  present:boolean
}
const step=1/60
const zero:V=[0,0,0]
const boxFor=(p:Debris)=>({p:p.p,q:p.q,size:collisionSize(p.bounds)})
const shape=(p:Block):Block=>({id:p.id,site:p.site,generation:p.generation,bounds:p.bounds,mass:p.mass,...inherit(p.bounds,p)})
const frame=():Frame=>({motion:new Float32Array(),spawned:[],retired:[],cuts:[],changes:[],contacts:[],awake:0,stepping:0,elapsed:0,heap:0})

export class Simulation{
  private regions=new Map<string,Region>()
  private hot=new Set<Region>()
  private live=new Map<number,Active>()
  private bearingChecks=new Set<Region>()
  private wake=new Set<Debris>()
  private impulses=new Map<Debris,{at:V;delta:V}>()
  private terrain?:Body
  private next=1
  private budget=118
  private accumulator=0
  private output=frame()
  private moved:Debris[]=[]
  private viewer:V=zero
  private iteration=0
  constructor(private engine:Physics){}
  private region(site:Site){
    const known=this.regions.get(site.id)
    if(known)return known
    const entry:Region={site,motion:new Set(),rubble:[],strikes:0,present:true}
    this.regions.set(site.id,entry)
    return entry
  }
  private collider(r:Region){
    this.engine.remove(r.solid)
    const boxes=standing(r.site,r.state).map(b=>cuboid(r.site,b))
    r.solid=this.engine.compound({site:r.site.id},boxes)
  }
  private merge(r:Region){
    this.engine.remove(r.pile)
    r.pile=this.engine.compound({site:r.site.id,settled:true},r.rubble.map(p=>({...boxFor(p),round:isPole(r.site)})))
  }
  private publish(r:Region){
    const prior=this.output.changes.find(p=>p.id===r.site.id)
    if(prior)prior.state=r.state!
    else this.output.changes.push({id:r.site.id,state:r.state!})
  }
  private disturb(p:Debris){
    // Save the pending wake now. A player can leave between the support
    // change and the worker receiving enough frame time to release it.
    if(this.wake.has(p))return
    this.wake.add(p)
    const impulse=this.impulses.get(p)
    this.moved.push({...p,sleeping:false,v:impulse?scale(impulse.delta,1/p.mass):p.v})
  }
  private unseat(shapes:Cuboid[]){
    if(!shapes.length)return
    const piles:Debris[]=[]
    for(const r of this.regions.values())for(const p of r.rubble)if(!this.wake.has(p))piles.push(p)
    if(piles.length)for(const p of supportedBy(shapes,piles))this.disturb(p)
  }
  private release(){
    const changed=new Set<Region>()
    let slots=Math.max(0,Math.min(18,this.budget-this.live.size))
    for(const p of this.wake){
      if(!slots)break
      this.wake.delete(p)
      const r=this.regions.get(p.site)!
      const index=r.rubble.indexOf(p)
      if(index<0)continue
      r.rubble.splice(index,1);changed.add(r)
      const a=this.spawn(r,p.bounds,p,p.generation,p.id,p.mass,p)
      const impulse=this.impulses.get(p)
      if(impulse){
        this.engine.impulse(a.body,impulse.at,impulse.delta)
        this.impulses.delete(p)
      }
      slots--
    }
    for(const r of changed)this.merge(r)
  }
  private setPosts(r:Region){
    this.engine.remove(r.ledge)
    const s=r.state!.bearings
    if(!s){
      r.ledge=undefined;r.capacity=undefined;this.bearingChecks.delete(r)
      return
    }
    r.ledge=this.engine.compound({site:r.site.id,seat:true},ledges(r.site,r.state!))
    r.capacity=capacities(r.site,s)
    this.bearingChecks.add(r)
  }
  private loadPosts(r:Region,delta:number[]){
    const s=r.state!.bearings!
    if(!delta.some(d=>d>0)&&s.loss)return false
    const {next,gone}=wearPosts(s,delta)
    r.state={...r.state!,bearings:next}
    this.publish(r)
    if(gone.length){
      const lost=ledges(r.site,{...r.state,bearings:{...s,points:gone}})
      this.setPosts(r)
      this.unseat(lost)
      for(const part of r.motion){this.engine.wake(part.body);part.quiet=0;part.anchor=undefined;part.wedged=undefined}
      for(const b of lost.slice(0,4)){
        this.output.contacts.push({at:b.p,site:r.site.id,energy:5.3,mass:12})
      }
    }
    if(next)this.bearingChecks.add(r)
    return true
  }
  private checkPosts(){
    for(const r of this.bearingChecks){
      const seats=r.state!.bearings!
      const loads=[...r.rubble,...[...r.motion].map(a=>({...a,...this.engine.pose(a.body)}))]
      const strain=pressure(r.site,seats,r.capacity!,loads,this.live.size?step*5:step)
      if(!this.loadPosts(r,strain)&&!r.motion.size)this.bearingChecks.delete(r)
    }
  }
  private load(r:Region,data:Snapshot){
    r.state=data.state
    if(r.state.bearings)this.setPosts(r)
    if(data.state.top>0&&data.state.damage.length){
      r.graph=new Structure(r.site,data.state)
      this.hot.add(r)
    }
    for(const p of data.pieces){
      this.next=Math.max(this.next,p.id+1)
      if(p.sleeping&&(p.compacted||!sideLoad(r.site,p.bounds,p)))r.rubble.push(p)
      else this.spawn(r,p.bounds,p,p.generation,p.id,p.mass,p)
    }
    this.merge(r)
  }
  private scene({solids,tiles,viewer,restore=[],nextId=1}:ScenePatch){
    this.next=Math.max(this.next,nextId)
    if(viewer)this.viewer=viewer
    for(const r of this.regions.values())r.present=false
    const records=new Map(restore.map(data=>[data.site.id,data]))
    for(const s of solids){
      const r=this.region(s)
      r.present=true
      if(!r.state&&records.has(s.id))this.load(r,records.get(s.id)!)
      if(!r.solid&&r.state?.top!==0)this.collider(r)
    }
    for(const r of this.regions.values()){
      if(r.present||r.motion.size||this.hot.has(r)||this.bearingChecks.has(r)||r.rubble.some(p=>this.wake.has(p)))continue
      this.engine.remove(r.solid);this.engine.remove(r.pile);this.engine.remove(r.ledge)
      this.regions.delete(r.site.id)
    }
    // All active regions, including remote cascades, keep their floor
    // tiles until the last body has reached a resting pose.
    this.engine.remove(this.terrain)
    this.terrain=this.engine.compound({site:'',ground:true},tiles.map(pavement))
  }
  private strike(r:Region,hit:Blow){
    if(r.state?.bearings){
      const {bottom}=r.state.bearings
      if(hit.at[1]>=r.site.base[1]+bottom-.01){
        this.loadPosts(r,hitPosts(r.site,r.state.bearings,hit))
        return
      }
    }
    if(r.state?.top===0)return
    r.last=hit
    const graph=r.graph??=new Structure(r.site,r.state)
    graph.strike(hit)
    this.hot.add(r)
  }
  apply(command:Command){
    if(command.type==='reset'){this.reset();return}
    if(command.type==='scene'){this.scene(command.scene);return}
    if(command.type==='kick'){
      const {id,blow}=command
      let part=this.live.get(id)
      if(!part)for(const r of this.regions.values()){
        const p=r.rubble.find(a=>a.id===id)
        if(!p)continue
        r.rubble=r.rubble.filter(a=>a.id!==id);this.merge(r)
        this.wake.delete(p);this.impulses.delete(p);this.unseat([boxFor(p)])
        part=this.spawn(r,p.bounds,p,p.generation,p.id,p.mass,p)
        break
      }
      if(part){
        const r=this.regions.get(part.site)!
        if(r.ledge&&blow.power>.38)this.loadPosts(r,hitPosts(r.site,r.state!.bearings!,{...blow,power:blow.power*.78}))
        const amount=blow.power*clamp(36/Math.sqrt(part.mass),.2,12)
        this.engine.impulse(part.body,blow.at,scale(plus(blow.direction,[0,.35,0]),amount*part.mass))
        const slots=Math.max(2,Math.min(this.budget-this.live.size+1,9,76-r.rubble.length-r.motion.size+1))
        const parts=breach(r.site,part,this.engine.pose(part.body),blow,slots)
        if(parts.length){
          this.replace(r,part,parts)
          this.output.contacts.push({at:blow.at,energy:5+blow.power*4,mass:Math.min(42,part.mass),site:part.site})
        }else if(part.scars?.length)this.output.spawned.push(shape(part))
      }
      return
    }
    this.strike(this.region(command.site),command.blow)
  }
  private spawn(r:Region,bounds:Bounds,pose:Pose,generation:number,id=this.next++,weight?:number,parent?:Pick<Block,'scars'|'compacted'>){
    const {site}=r,mat=materials[site.material]
    const mass=Math.max(.015,weight??volume(bounds)*mat.density)
    const body=this.engine.box({site:site.id,piece:id},{p:pose.p,q:pose.q,size:collisionSize(bounds),round:isPole(site)},
      {mass,v:pose.v,w:pose.w,friction:mat.friction,bounce:mat.bounce})
    const part:Active={id,body,bounds,site:site.id,generation,mass,age:0,quiet:0,...inherit(bounds,parent)}
    r.motion.add(part);this.live.set(part.id,part)
    if(r.ledge)this.bearingChecks.add(r)
    this.output.spawned.push(shape(part))
    return part
  }
  private detach(r:Region,f:Failure){
    const {site,last}=r
    const bounds=whole(site,f.high,f.top)
    const p=world(site,center(bounds)),q=yawQ(site.yaw)
    const fragment=extent(bounds)
    const h=fragment[1],mass=materials[site.material].density*volume(bounds)
    let v:V=[0,0,0],w:V=[0,0,0]
    this.engine.remove(r.ledge);r.ledge=undefined;this.bearingChecks.delete(r)
    if(f.seats.length&&f.high>f.low){
      const width=clamp(r.graph!.layout.pitch*.16,.18,1.12)
      r.state!.bearings={top:f.high,bottom:f.low,points:f.seats,width,loss:f.wear}
      this.setPosts(r)
    }
    if(f.arm>.001){
      // Integrate the unbalanced gravity moment over the last interval of
      // buckling. From here on the bearings and contacts govern rotation.
      const span=Math.abs(f.direction[0])*fragment[0]+Math.abs(f.direction[2])*fragment[2]
      const inertia=(h*h+span*span)/12+f.arm*f.arm+h*h*.25
      const speed=Math.min(.42,Math.sqrt(2*9.81*f.arm*.045/inertia))
      w=scale(cross([0,1,0],f.direction),speed)
      v=cross(w,minus(p,f.point))
    }else if(last&&(!isFrame(site)||isPost(site))){
      const u=norm(last.direction)
      const boost=site.kind==='fuel'?5:site.kind==='tank'?2.5:isPost(site)?1.9:4.2
      v=plus(scale(u,boost),[0,boost*.74,0])
      w=scale(cross([0,1,0],u),Math.min(3.5,boost*3.2/h))
    }
    const piece=this.spawn(r,bounds,{p,q,v,w},0)
    if(last?.mode==='impact'&&isFrame(site)&&!isPost(site)){
      this.engine.impulse(piece.body,last.at,scale(last.direction,Math.min(mass*3.6,mass*last.power*.8)))
    }
    this.output.cuts.push({site:site.id,cut:f.low,point:f.point,direction:f.direction})
    if(site.kind==='pylon')for(const next of this.regions.values()){
      const {links,size,base}=next.site
      if(!links?.includes(site.id)||next.state?.top===0)continue
      const graph=next.graph??=new Structure(next.site,next.state)
      const gap=Math.hypot(base[0]-site.base[0],base[2]-site.base[2])
      // Short hangers transfer the full loss. More remote spans can
      // redistribute load through the opposing cable and the deck.
      links.forEach((anchor,i)=>{if(anchor===site.id)graph.weaken(0,i,clamp(size[2]*2/gap,0,1))})
      this.hot.add(next)
    }
  }
  private check(r:Region,dt:number){
    const graph=r.graph!
    const {changed,unstable,failure,yielded}=graph.advance(dt)
    if(changed||failure){
      const prior=r.state
      r.state=graph.snapshot()
      if(!failure&&prior?.bearings)r.state.bearings=prior.bearings
      if(!prior||failure||yielded||prior.damage.length!==r.state.damage.length||
        r.state.damage.some(([k,v],i)=>v===1&&prior.damage[i]?.[1]!==1))this.collider(r)
      // Fragments on this roof can belong to a neighbouring site. Removing
      // their support must also invalidate the sleeping compound there.
      if(failure){
        const removed=[cuboid(r.site,whole(r.site,failure.low,failure.top))]
        if(prior?.bearings)removed.push(...ledges(r.site,prior))
        this.unseat(removed)
        this.detach(r,failure)
      }else if(yielded||r.state.damage.length!==(prior?.damage.length??0)){
        const old=new Map(prior?.damage)
        const holes=damageCells(r.site,r.state,graph.layout).filter(c=>c.loss>=1&&old.get(c.key)!==1)
        if(holes.length)this.unseat(holes.map(c=>cuboid(r.site,c.bounds)))
      }
      this.publish(r)
    }
    if(!unstable){this.hot.delete(r);r.graph=undefined}
  }
  private leave(a:Active,r:Region){
    this.live.delete(a.id);r.motion.delete(a)
    this.engine.remove(a.body)
  }
  private replace(r:Region,a:Active,parts:Part[]){
    this.leave(a,r);this.output.retired.push(a.id)
    for(const child of parts)this.spawn(r,child.bounds,child.pose,a.generation+1,undefined,a.mass*volume(child.bounds)/volume(a.bounds),a)
  }
  private fracture(a:Active,c:Collision){
    const r=this.regions.get(a.site)!
    const mat=materials[r.site.material]
    // A fast splinter cannot deliver the same work to a tower as the
    // ground does. Reduce available energy by the contact mass ratio.
    const falling=c.a===a.body?-c.normal[1]:c.normal[1]
    // Compression can pass through a pile of many lighter fragments.
    // Count the downward speed of the frame, never an incoming chip's.
    const landing=falling>.71?Math.min(c.speed,c.a===a.body?c.closingA:c.closingB):0
    const speed=Math.max(landing,Math.sqrt(c.speed*c.impulse/a.mass))
    const fractureSpeed=mat.split*(a.generation===0?.69:1+a.generation*.23)
    if(a.age<.069||speed<mat.split*.66)return
    const pose=this.engine.pose(a.body)
    const remote=this.distant(pose.p)
    const space=Math.min(this.budget-this.live.size+1,64-r.rubble.length-r.motion.size+1)
    const slots=Math.min(space,remote?4:16)
    const lift=turn([0,1,0],pose.q)
    const height=extent(a.bounds)[1]
    if(speed>=fractureSpeed&&r.site.kind==='building'&&!a.generation&&height>4.5&&lift[1]>.86&&Math.abs(c.normal[1])>.76&&slots>=3){
      // Axial impact: the lowest storeys lose their hollow wall bays.
      // The broken floors carry the same combined mass in less volume.
      // The next intact section falls onto them under its own weight.
      const {lo,hi}=a.bounds
      const depth=Math.min(height,clamp(height*.28,7,23))
      const cut=height-depth<4?height:depth
      const solid=cut*clamp(.18+mat.density*.27,.21,.42)
      const slab:Bounds={lo:[...lo],hi:[hi[0],lo[1]+solid,hi[2]]}
      const slabPose={...pose,p:plus(pose.p,scale(lift,(solid-height)/2))}
      const pieces=crush(r.site,slab,slabPose,c.point,speed,Math.max(2,slots-Number(cut<height)))
      this.leave(a,r);this.output.retired.push(a.id)
      const fraction=cut/height
      for(const child of pieces)this.spawn(r,child.bounds,child.pose,1,undefined,a.mass*fraction*child.share,{compacted:true})
      if(cut<height){
        const upper:Bounds={lo:[lo[0],lo[1]+cut,lo[2]],hi:[...hi]}
        this.spawn(r,upper,{...pose,p:plus(pose.p,scale(lift,cut/2)),v:[pose.v[0],Math.min(0,pose.v[1]),pose.v[2]]},0,undefined,a.mass*(1-fraction),a)
      }
      return
    }
    const packed=a.mass/(volume(a.bounds)*mat.density)
    if(r.site.kind==='building'&&packed<2.29&&volume(a.bounds)>19&&(!a.compacted||speed>mat.split)){
      const normal=c.a===a.body?c.normal:scale(c.normal,-1)
      const other=c.a===a.body?c.b:c.a
      const bays=foldContact(r.site,a.bounds,pose,c.point,normal,speed,Math.min(space,remote?6:40),packed,!other.tag.ground)
      if(bays.length){
        this.leave(a,r);this.output.retired.push(a.id)
        for(const b of bays)this.spawn(r,b.bounds,b.pose,a.generation+1,undefined,a.mass*b.share,b.compacted?{compacted:true}:a)
        return
      }
    }
    if(speed<fractureSpeed)return
    const parts=split(r.site,a,pose,c.point,speed,slots)
    if(!parts.length)return
    this.replace(r,a,parts)
  }
  private contacts(list:Collision[]){
    if(!list.length)return
    const strongest=new Map<number,Collision>()
    type Impact={c:Collision;from:Body;direction:V}
    const impacts=new Map<Region,Impact&{seat:boolean}>()
    const piles=new Map<Region,Impact>()
    const react=(body:Body,other:Body,c:Collision,sign:number)=>{
      if(!body.tag.piece)return
      const piece=this.live.get(body.tag.piece)
      if(!piece)return
      const {site:id,settled,seat=false}=other.tag
      const prior=strongest.get(piece.id)
      if(!seat&&(!prior||prior.speed*prior.impulse<c.speed*c.impulse))strongest.set(piece.id,c)
      if(!id||other.tag.piece||c.speed<2.9)return
      const target=this.regions.get(id)
      if(!target||target.strikes>0)return
      if(settled){
        if((piles.get(target)?.c.impulse??0)<c.impulse)
          piles.set(target,{c,from:body,direction:scale(c.normal,sign)})
        return
      }
      if(seat?!target.ledge:target.state?.top===0)return
      if((impacts.get(target)?.c.impulse??0)<c.impulse)impacts.set(target,{c,from:body,direction:scale(c.normal,sign),seat})
    }
    for(const c of list){react(c.a,c.b,c,1);react(c.b,c.a,c,-1)}
    for(const [r,{c,from,direction}] of piles){
      const p=atContact(r.rubble,c.point)
      if(!p)continue
      const magnitude=c.impulse*p.mass/(from.mass+p.mass)
      if(magnitude<.92*p.mass)continue
      this.impulses.set(p,{at:c.point,delta:scale(direction,magnitude)})
      this.disturb(p)
      this.unseat([boxFor(p)])
      r.strikes=12
      this.output.contacts.push({at:c.point,energy:c.speed,mass:from.mass,site:from.tag.site,other:r.site.id})
    }
    for(const [r,{c,from,direction,seat}] of impacts){
      const [w,h,d]=r.site.size
      const crush=direction[1]<-.55
      const face=seat?r.state!.bearings!.width**2*4:w*d
      const resistance=Math.max(2,materials[r.site.material].density*face*Math.min(6,h))
      const power=clamp(Math.sqrt(c.impulse*c.speed/(resistance*36)),0,crush?2.8:3.4)
      if(power<.18)continue
      const hit:Blow={at:c.point,direction,power,mode:crush?'crush':'impact'}
      if(seat)this.loadPosts(r,hitPosts(r.site,r.state!.bearings!,hit))
      else this.strike(r,hit)
      r.strikes=12
      this.output.contacts.push({at:c.point,energy:c.speed,mass:from.mass,site:from.tag.site,other:r.site.id})
    }
    for(const [id,c] of strongest){
      const a=this.live.get(id)
      if(!a)continue
      if(c.speed>3.1&&a.age>.065&&this.output.contacts.length<12)
        this.output.contacts.push({at:c.point,energy:c.speed,mass:a.mass,site:a.site})
      this.fracture(a,c)
    }
  }
  focus(point:V){this.viewer=point}
  private distant(p:V){return (this.viewer[0]-p[0])**2+(this.viewer[2]-p[2])**2>245**2}
  private settle(dt:number){
    const changed=new Set<Region>()
    for(const a of this.live.values()){
      const r=this.regions.get(a.site)!
      a.age+=dt
      const pose=this.engine.pose(a.body)
      const speed=length(pose.v)+length(pose.w)*Math.max(...extent(a.bounds))*.5
      if(a.body.native.IsActive()&&!atRest(a,pose,length(extent(a.bounds))*.5,speed,dt))continue
      if(!a.compacted&&sideLoad(r.site,a.bounds,pose)){
        const slots=Math.max(1,Math.min(this.budget-this.live.size+1,76-r.rubble.length-r.motion.size+1,12))
        const packed=a.mass/(volume(a.bounds)*materials[r.site.material].density)
        const bays=packed<1.55?fold(r.site,a.bounds,pose,pose.p,[0,-1,0],0,slots,packed,true):[]
        if(bays.length){
          this.unseat([{...pose,size:collisionSize(a.bounds)}])
          this.leave(a,r);this.output.retired.push(a.id)
          for(const b of bays)this.spawn(r,b.bounds,b.pose,a.generation+1,undefined,a.mass*b.share,{compacted:true})
          this.output.contacts.push({at:pose.p,energy:5.8,mass:a.mass,site:a.site})
          continue
        }
      }
      const data={...shape(a),...pose,w:zero,v:zero,sleeping:true}
      this.leave(a,r);this.moved.push(data);r.rubble.push(data);changed.add(r)
    }
    for(const r of changed){
      this.merge(r)
    }
  }
  private tick(){
    for(const r of this.hot)this.check(r,step)
    if(this.wake.size)this.release()
    if(this.bearingChecks.size&&(this.iteration%5===0||!this.live.size))this.checkPosts()
    if(this.live.size){
      for(const r of this.regions.values())if(r.strikes)r.strikes--
      this.contacts(this.engine.step(step))
      this.settle(step)
    }
    this.iteration++
  }
  advance(seconds:number,buffer?:ArrayBuffer):Frame{
    const started=performance.now()
    const result=this.output
    this.accumulator+=clamp(seconds,0,.2)
    while(this.accumulator+1e-9>=step){
      this.tick();this.accumulator-=step;result.stepping++
      if(!this.hot.size&&!this.live.size&&!this.wake.size&&!this.bearingChecks.size){this.accumulator=0;break}
    }
    const count=this.moved.length+this.live.size
    const bytes=count*stride*4
    const motion=result.motion=new Float32Array(buffer&&buffer.byteLength>=bytes?buffer:new ArrayBuffer(Math.max(64,bytes)),0,count*stride)
    let index=0
    function write(id:number,sleeping:number,b:Pose){
      motion[index++]=id;motion[index++]=sleeping
      motion.set(b.p,index);motion.set(b.q,index+3);motion.set(b.v,index+7);motion.set(b.w,index+10)
      index+=13
    }
    for(const p of this.moved)write(p.id,Number(p.sleeping),p)
    this.moved.length=0
    for(const a of this.live.values())write(a.id,0,this.engine.pose(a.body))
    result.awake=this.live.size+this.hot.size+this.wake.size+this.bearingChecks.size
    result.heap=this.engine.heap
    result.elapsed=performance.now()-started
    if(result.stepping){
      if(result.elapsed/result.stepping>5)this.budget=Math.max(48,this.budget-5)
      else if(result.elapsed/result.stepping<1.7)this.budget=Math.min(144,this.budget+1)
    }
    this.output=frame()
    return result
  }
  inspect(id:string):Snapshot|undefined{
    const r=this.regions.get(id)
    if(!r?.state)return
    return {site:r.site,state:r.state,pieces:[...r.rubble,...[...r.motion].map(a=>({...shape(a),...this.engine.pose(a.body),sleeping:false}))]}
  }
  get stats(){return {fixed:this.engine.count-this.live.size,graphs:this.hot.size,dynamic:this.live.size,sites:this.regions.size,budget:this.budget,tick:this.iteration}}
  reset(){
    this.engine.reset();this.hot.clear();this.regions.clear();this.live.clear();this.bearingChecks.clear();this.wake.clear();this.impulses.clear()
    this.moved.length=0;this.output=frame();this.accumulator=0;this.terrain=undefined;this.next=1
  }
  dispose(){this.engine.dispose()}
}
export async function simulation(){return new Simulation(await rigidWorld())}
