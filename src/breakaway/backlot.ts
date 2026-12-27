import * as T from 'three'
import {type Building,type Collider,footprint} from '../buildings'
import {roofline,rooftopPlant,retainedRoof} from './roofs'
import {towerRoof} from '../tower-roof'
import {Batch,type Parts,type Section} from '../geometry'
import {growDistrict} from '../streetscape'
import {sideEntry} from '../residences'
import {type Station,forecourtY} from '../fuel'
import {ground,contains,seeded,distance,type XY} from '../terrain'
import {parkedModel,bodies} from '../lineup'
import {type Parked} from '../lanes'
import {pickup} from '../driving'
import {Space,prism,rectangle,type Target} from './space'
import {plots} from '../structures/yard'
import {isFixture,outline} from '../structures/catalog'
import {standing,cuboid,postBounds} from '../structures/shapes'
import {type Site,type State,type Bounds} from '../structures/model'
import {corners,streetCollider} from '../structures/rubble'

type Materials=Parameters<typeof growDistrict>[2]
export type Block=ReturnType<typeof import('../streetscape').neighborhood>
type Stream={x:number;z:number;parts:Parts;stage:ReturnType<typeof growDistrict>}

export function hide(sections:Section[]){
  for(const s of sections){
    const a=s.geometry.getAttribute('position') as T.BufferAttribute
    a.array.fill(0,s.first*3,(s.first+s.count)*3)
    a.addUpdateRange(s.first*3,s.count*3)
    a.needsUpdate=true
  }
}
function free(root:T.Object3D){
  root.traverse(o=>{
    if(o instanceof T.InstancedMesh)o.dispose()
    if(o instanceof T.Mesh||o instanceof T.Line)o.geometry.dispose()
  })
  root.removeFromParent()
}

export const pad:XY=[2246.97,-1159.28]
export const mainMast:XY=[2242,-1194]
export const stops=[
  {label:'South Park',sub:'Water tower & fuel stop',x:pad[0],z:pad[1],yaw:-2.976,pitch:.226,air:0},
  {label:'Skyline drop',sub:'Free fall above downtown',x:1913,z:-2137,yaw:2.12,pitch:-.51,air:395},
  {label:'North Beach',sub:'Rooftops by the bay',x:460,z:-3975,yaw:-1.28,pitch:-.46,air:82},
  {label:'Embarcadero',sub:'Get behind the wheel',x:1652.89,z:-3702.21,yaw:.586,pitch:-.12,air:0},
  {label:'Mission Bay',sub:'Low flight over the rail yards',x:1152,z:593,yaw:-.6,pitch:-.49,air:104},
  {label:'Breakwater Yard',sub:'Towers and elevated spans',x:3850,z:2820,yaw:-2.678,pitch:.171,air:0},
  {label:'Western crossing',sub:'Above the Bay Bridge',x:3290,z:-2614,yaw:2.438,pitch:-.44,air:117},
  {label:'23rd Street',sub:'Street-level demolition',x:292.996,z:1778.066,yaw:-.436,pitch:-.0003,air:0},
  {label:'2nd Street',sub:'Glass towers and lofts in SoMa',x:1911.8,z:-1861.8,yaw:-1.245,pitch:.37,air:0},
  {label:'Pier 7 freight hall',sub:'Street level at Breakwater Yard',x:3821,z:2794,yaw:-2.83,pitch:.153,air:0},
]

const circle=(x:number,z:number,r:number):XY[]=>Array.from({length:16},(_,i)=>[x+r*Math.sin(i*Math.PI/8),z+r*Math.cos(i*Math.PI/8)])
const carID=(c:Parked)=>'car/'+c.seed+'/'+c.p[0]+'/'+c.p[1]
export const roof=(b:Building)=>ground(b[1],b[2])+Math.max(3.6,sideEntry(b[1],b[2])?.high??b[0])
const carPad={}

export class Backlot extends Space{
  parts:Parts=new Map()
  didInstall?:()=>void
  prime?:(block:Block)=>Generator<undefined,void>
  wires=new Map<string,Section[]>()
  block!:Block
  center:XY=[Infinity,Infinity]
  private staging?:Stream
  private labels=new Map<string,object>()
  private colliders=new Map<object,Collider[]>()
  private proxies=new Map<object,Target>()
  private equipment=new Map<object,Target[]>()
  private moved=new Map<object,Parked>()
  private supports=new Map<object,Target[]>()
  private slots=new WeakMap<Parked,object>()
  driving?:object
  constructor(public scene:T.Scene,private materials:Materials){super()}
  private key(id:string){
    let ref=this.labels.get(id)
    if(!ref)this.labels.set(id,ref={})
    return ref
  }
  private *district(x:number,z:number,parts:Parts){
    const block=yield* growDistrict(x,z,this.materials,parts)
    if(this.block&&this.prime)yield* this.prime(block)
    return block
  }
  private prepare(x:number,z:number):Stream{
    const parts:Parts=new Map()
    return {x,z,parts,stage:this.district(x,z,parts)}
  }
  request(x:number,z:number){
    this.staging=this.prepare(x,z)
  }
  // The old district stays visible while the next one is built. Apply cuts
  // at handoff, including anything that broke while it was being built.
  stream(x:number,z:number,immediate=false){
    if(immediate||!this.staging&&Math.hypot(x-this.center[0],z-this.center[1])>57){
      this.staging=this.prepare(x,z)
    }
    const job=this.staging
    if(!job)return false
    const until=performance.now()+3.6
    do{
      const state=job.stage.next()
      if(state.done){
        this.install(job,state.value)
        this.staging=undefined
        return true
      }
    }while(immediate||performance.now()<until)
    return false
  }
  private install(job:Stream,block:Block){
    if(this.block)free(this.block.area)
    this.center=[job.x,job.z];this.block=block;this.parts=job.parts
    this.targets.clear();this.colliders.clear();this.proxies.clear();this.equipment.clear();this.supports.clear();this.wires.clear()
    if(this.didInstall)this.broken.clear()
    const indexes=new Map(block.houses.map(t=>[t.x+'/'+t.z,t]))
    const excluded=new Set<Collider>()
    const caps=new Batch()
    for(const [key,segments] of job.parts){
      if('lines' in key&&Array.isArray(key.lines)){
        for(const id of key.lines)this.wires.set(id,(this.wires.get(id)??[]).concat(segments))
        continue
      }
      if(isFixture(key)){
        const {site}=key
        const [x,y,z]=site.base,[,h]=site.size
        if(Math.hypot(x-job.x,z-job.z)>495)continue
        const t=prism(site.kind,key,x,z,y+(site.clearance??0),y+h,outline(site),site.yaw)
        t.site=site
        if(site.portal||site.grade||site.clearance){
          const parts=standing(site)
          const primary=site.portal?0:parts.length-1
          for(const [i,b] of parts.entries()){
            const target=this.segment(t,site,b,i===primary)
            if(i===primary){
              Object.assign(t,target)
              this.add(t)
            }else this.proxy(target,t)
          }
        }else this.add(t)
        continue
      }
      const b=key as Building|Station
      const building=Array.isArray(b)
      const x=building?b[1]:b.x,z=building?b[2]:b.z
      const house=building?indexes.get(x+'/'+z):null
      const colliders=building?house?[house]:[]:b.fixtures
      if(this.broken.has(key)){
        hide(segments)
        for(const c of colliders)excluded.add(c)
        continue
      }
      if(Math.hypot(x-job.x,z-job.z)>372)continue
      this.colliders.set(key,colliders)
      if(building){
        const h=roof(b),pts=house?.points??footprint(b)
        const plot=prism('building',key,x,z,ground(x,z)-6,h,pts)
        plot.gables=house?.gables
        this.add(plot)
        this.dress(plot,b)
        if(plots.includes(b))continue
        const first=caps.count
        const d=Math.hypot(x-job.x,z-job.z)
        roofline(caps,plot,d)
        if(!this.supports.has(key)){
          const place=(shape:XY[],height:number,mx:number,mz:number)=>{
            const unit=prism('building',{},mx,mz,h,h+height,shape)
            const group=this.equipment.get(key)??[]
            group.push(unit)
            this.equipment.set(key,group)
            this.proxy(unit,plot)
          }
          if(!towerRoof(caps,b,pts,h,d,place))rooftopPlant(caps,plot,d,place)
        }
        caps.mark(key,job.parts,first)
      }else{
        const h=Math.max(...b.islands.map(u=>forecourtY(...b.at(u,0),b)))+4.26
        const gas=this.add(prism('fuel',key,x,z,h-.23,h+.76,rectangle(x,z,b.half*2,Math.min(b.back,4.48)*2,b.yaw),b.yaw))
        for(const c of b.fixtures){
          const pump=prism('fuel',c,c.x,c.z,ground(c.x,c.z),h,c.points)
          this.proxy(pump,gas)
        }
      }
    }
    if(excluded.size)block.houses=block.houses.filter(c=>!excluded.has(c))
    const available:Parked[]=[]
    for(const c of block.parked){
      const id=this.key(carID(c))
      if(this.moved.has(id)||this.broken.has(id)||id===this.driving)continue
      if([...this.moved.values()].some(m=>distance(m.p,c.p)<5.8))continue
      this.slots.set(c,id);available.push(c)
    }
    block.parked=available
    if(!this.moved.has(carPad)&&!this.broken.has(carPad)&&this.driving!==carPad&&distance(this.center,[1652.89,-3702.21])<115){
      const v=pickup([1652.89,-3702.21],.586,'car',block)
      if(v)this.moved.set(carPad,{p:v.p,angle:v.yaw,series:'pickup',seed:.1941})
    }
    for(const [id,c] of this.moved)if(id!==this.driving&&!this.broken.has(id)&&distance(this.center,c.p)<151){
      this.slots.set(c,id);available.push(c)
    }
    for(const slot of available)this.addCar(slot,this.slots.get(slot)!)
    if(caps.count)block.area.add(caps.mesh(this.materials.paint))
    this.scene.add(block.area)
  }
  private proxy(part:Target,whole:Target){
    this.proxies.set(part.key,whole)
    this.add(part)
  }
  resolve(t:Target){return this.proxies.get(t.key)??t}
  pieces(t:Target){return this.supports.get(t.key)??[]}
  private dress(t:Target,b:Building){
    const {x,z,top}=t
    const start=x===2264&&z===-1160,feature=x===mainMast[0]&&z===mainMast[1]

    const hash=(Math.imul(x,1327217885)^Math.imul(z,8753))>>>0
    const yard=x>3640&&x<3976&&z>2560&&z<2980
    if(yard&&(!this.materials.yardKit||z!==2820))return
    if(!yard&&!start&&!feature&&(hash%100>38||b[0]<4||t.radius<5))return
    if(!feature&&Math.hypot(x-this.center[0],z-this.center[1])>232)return
    const rng=seeded(hash)
    const mount=(kind:'turret'|'tank'|'freight'|'generator',u:number,v:number,w:number,h:number,d:number,angle:number,cargo?:Target['cargo'])=>{
      const k=this.key([kind,x,z,u,v].join('/'))
      if(this.broken.has(k))return
      const shape=kind==='tank'?circle(u,v,w*.5):rectangle(u,v,w,d,angle)
      if(!shape.every(([px,pz])=>contains(t.points,px,pz)))return
      const part=prism(kind,k,u,v,kind==='tank'?top+h-7.8:top,top+h,shape,angle)
      part.cargo=cargo
      part.parent=t.key;part.deck=t.top
      this.add(part)
      const pieces=this.supports.get(t.key)??[]
      pieces.push(part);this.supports.set(t.key,pieces)
      if(kind==='tank'){
        // Empty space between the columns stays traversable.
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3,tx=u+Math.sin(a)*2.55,tz=v+Math.cos(a)*2.55
          this.proxy(prism(kind,{},tx,tz,top,part.bottom+.15,rectangle(tx,tz,.33,.33)),part)
        }
      }
    }
    if(yard){
      mount('generator',x+1.54,z-3.63,1.59,1.26,1.22,-.37,'power')
      mount('freight',x+2.93,z-3.98,.68,.92,.68,0,'drum')
      mount('freight',x+2.64,z-3.16,.55,.75,.55,.56,'blue')
      mount('freight',x-5.41,z-3.85,1.44,1.15,1.44,.14,'case')
      mount('freight',x-4.04,z-4.19,.68,.92,.68,0,'drum')
      mount('freight',x-4.17,z-3.34,.55,.75,.55,-.69,'blue')
      mount('freight',x-5.49,z-2.62,.68,.92,.68,0,'drum')
    }else if(start){
      mount('turret',pad[0]+2.39,pad[1]-.90,1.32,1.62,1.32,-4.35)
      mount('freight',2262,-1167,2.54,2.48,6,-.79)
      mount('generator',2255,-1156,1.55,1.72,2.1,-.79)
    }else if(feature)mount('tank',x,z,8,16,8,0)
    else if(hash%100<6&&b[0]<65)mount('tank',x,z,7.5,14+rng()*4,7.5,0)
    else if(hash%100<11)mount('turret',x+2,z,1.32,1.62,1.32,rng()*6.28)
    else {
      const a=Math.atan2(b[6]-b[4],b[5]-b[3])
      mount('freight',x+2.6,z,2.5,2.48,5.95,-a)
      mount('generator',x-2.44,z,1.5,1.72,2.14,-a)
    }
  }
  private addCar(c:Parked,id:object){
    const {width,height,length}=bodies[parkedModel(c)],y=ground(...c.p)
    const car=prism('car',id,...c.p,y,y+height+.1,rectangle(...c.p,width,length,c.angle),c.angle)
    car.car=c
    return this.add(car)
  }
  carKey(c:Parked){return this.slots.get(c)}
  refreshCars(){
    for(const c of this.block.parked){
      if(!c.motion)continue
      const id=this.slots.get(c)
      if(!id)continue
      this.moved.set(id,c)
      const t=this.targets.get(id)
      if(!t||t.x!==c.p[0]||t.z!==c.p[1]||t.yaw!==c.angle)this.addCar(c,id)
    }
  }
  take(t:Target){
    if(!t.car)return
    this.driving=t.key
    this.block.parked=this.block.parked.filter(c=>c!==t.car)
    this.targets.delete(t.key)
    this.moved.set(t.key,t.car)
  }
  park(slot:Parked){
    const k=this.driving!
    this.driving=undefined;this.slots.set(slot,k)
    this.moved.set(k,slot)
    this.block.parked.push(slot)
    return this.addCar(slot,k)
  }
  private segment(owner:Target,site:Site,b:Bounds,first:boolean){
    const box=cuboid(site,b),{p:[x,y,z],size:[w,h,d]}=box
    const part=prism(owner.kind,first?owner.key:{},x,z,y-h/2,y+h/2,rectangle(x,z,w,d,site.yaw),site.yaw)
    if(site.grade){
      const vs=part.corners=corners(box)
      part.box=box
      part.top=Math.max(...vs.map(v=>v[1]))
      part.bottom=Math.min(...vs.map(v=>v[1]))
      part.radius=Math.max(...vs.map(v=>Math.hypot(v[0]-x,v[2]-z)))
    }
    return part
  }
  reshape(t:Target,site:Site,state:State){
    if(site.kind==='building')this.block.reflections.lower(t.key,site.base[1]+state.top)
    this.clear(t)
    if(!state.top&&!state.bearings)return
    this.broken.delete(t.key)
    const obstacles:Collider[]=[]
    const shell=standing(site,state)
    const pieces=[...shell,...postBounds(state)]
    for(const [i,b] of pieces.entries()){
      const part=this.segment(t,site,b,!i)
      if(i>=shell.length)part.bearing=true
      this.proxy(part,t)
      const wall=streetCollider(part.corners??corners(cuboid(site,b)))
      if(wall)obstacles.push(wall)
    }
    const plant=this.equipment.get(t.key)
    if(plant)for(const unit of retainedRoof(plant,site,shell))this.proxy(unit,t)
    this.colliders.set(t.key,obstacles)
    this.block.houses.push(...obstacles)
  }
  clear(t:Target){
    this.remove(t.key)
    if(isFixture(t.key)){
      const {post,site}=t.key
      if(post)this.block.posts=this.block.posts.filter(p=>p!==post)
      if(this.wires.has(site.id))hide(this.wires.get(site.id)!)
      if(site.kind==='light')this.block.lights=this.block.lights.filter(([x,,z])=>Math.hypot(x-t.x,z-t.z)>2.44)
    }
    const sections=this.parts.get(t.key)
    if(sections)hide(sections)
    const houses=this.colliders.get(t.key)
    if(houses?.length)this.block.houses=this.block.houses.filter(h=>!houses.includes(h))
    for(const [part,owner] of this.proxies)if(owner===t){
      this.targets.delete(part);this.proxies.delete(part)
    }
    if(t.car)this.block.parked=this.block.parked.filter(slot=>slot!==t.car)
  }
  reset(){
    this.moved.clear();this.labels.clear();this.broken.clear()
    this.driving=undefined
  }
  dispose(){if(this.block)free(this.block.area)}
}
