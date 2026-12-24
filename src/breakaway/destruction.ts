import * as T from 'three'
import {physicsClient} from '../structures/client'
import {type Frame,type Snapshot,type Debris,type Command,type V,type Contact,type Fracture,type Blow} from '../structures/model'
import {capture,paneAt,type Skin} from '../structures/facade'
import {isFixture,keyForPart,siteFor,identify} from '../structures/catalog'
import {Ledger} from '../structures/ledger'
import {Neighbourhood} from '../structures/neighbourhood'
import {Wreckage} from '../structures/wreckage'
import {hull} from '../structures/lattice'
import {type Collider} from '../buildings'
import {type Target,prism} from './space'
import {hide} from './backlot'
import type {Stage} from './stage'

type Listen={
  collapse:(t:Target,f:Fracture)=>void
  contact:(hit:Contact)=>void
  shear:(t:Target)=>void
  glass:(at:T.Vector3,broken:boolean)=>void
  note:(text:string)=>void
}
export async function destruction(stage:Stage,listen:Listen){
  const {lot,scene,camera}=stage
  const cache=new Map<string,Skin>(),cut=new Map<string,string>()
  const debris=new Map<number,Target>()
  const visuals=new Wreckage(scene,stage.air)
  visuals.prepare()
  const queue:Command[]=[]
  const [shelf,client]=await Promise.all([
    Ledger.open(()=>listen.note('City damage will only last for this session. Storage is unavailable.')),
    physicsClient(receive,message=>{console.error(message);listen.note('Physics interrupted. Reopen the run to resume.')}),
  ])
  const district=new Neighbourhood(shelf)
  const stats={sim:client.mode,stepMs:0,maxStep:0,active:0,impacts:0,fragments:0,breaks:0,sites:0,heap:0,topple:0}
  const eye=()=>camera.position.toArray() as V
  let opened=false
  const addWall=(wall:Collider)=>lot.block.houses.push(wall)
  function removeWall(wall:Collider){
    const index=lot.block.houses.indexOf(wall)
    if(index>=0)lot.block.houses.splice(index,1)
  }
  function shot(t:Target,point:T.Vector3,direction:T.Vector3,power:number,mode:Blow['mode']='direct'){
    const blow:Blow={at:point.toArray(),direction:direction.toArray(),power,mode}
    if(t.piece){
      const block=shelf.getPiece(t.piece)
      if(!block)return
      const site=shelf.records.get(block.site)!.site
      if(mode==='direct')shelf.focusOn(site.id)
      district.track(site);queue.push({type:'kick',id:t.piece,blow})
    }else{
      const site=siteFor(t)
      if(mode==='direct')shelf.focusOn(site.id)
      district.track(site)
      if(site.kind==='building'&&mode==='direct'&&power<.25&&!t.bearing){
        const pane=paneAt(skinFor({site},t),blow.at)
        if(pane){
          const mark=shelf.markPane(site,pane)
          if(mark){
            lot.block.reflections.panes.write(mark)
            listen.glass(point,!!mark[4])
          }
        }
      }
      queue.push({type:'hit',site,blow})
    }
  }
  function skinFor(s:Pick<Snapshot,'site'>,t?:Target){
    const id=s.site.id
    let skin=cache.get(id)
    let obj=t?stage.objects.get(t.key):undefined
    if(t&&isFixture(t.key)&&t.kind==='sign'&&t.key.post)
      obj=lot.block.signs.detach(t.key.post)
    if(t&&!skin){
      skin=capture(s.site,lot.parts.get(t.key)??[],obj)
      cache.set(id,skin)
    }
    return skin??{site:s.site,surfaces:[]}
  }
  function applyShell(data:Snapshot,t:Target){
    const {state,site}=data
    const signature=state.top+'|'+state.damage.filter(d=>d[1]===1).map(d=>d[0]).join(',')+'|'+(state.bearings?.points.length??0)
    if(cut.get(site.id)===signature)return
    if(state.top===site.size[1]&&!state.damage.some(d=>d[1]===1))return
    const skin=skinFor(data,t)
    stage.discard(t.key)
    lot.reshape(t,site,state)
    visuals.shell(skin,state,lot.block.reflections.panes)
    cut.set(site.id,signature)
    stage.renderer.shadowMap.needsUpdate=true
  }
  function place(skin:Skin,p:Debris){
    const {box,vs,model}=visuals.place(skin,p,camera.position,addWall,removeWall)
    const [x,,z]=p.p
    const points=hull(vs.map(v=>[v[0],v[2]]))
    const ys=vs.map(v=>v[1])
    const t=prism('rubble',debris.get(p.id)?.key??{},x,z,Math.min(...ys),Math.max(...ys),points)
    t.box=box;t.corners=vs;t.piece=p.id;t.site=skin.site
    if(skin.site.kind==='building')t.mesh=model
    lot.add(t);debris.set(p.id,t)
  }
  function install(){
    cut.clear();debris.clear();visuals.district()
    const all:Target[]=[]
    for(const t of lot.targets.values())if(lot.resolve(t)===t)all.push(t)
    district.install(all)
    const sites=new Set<string>(),ids=new Set<number>()
    // The skyline extends beyond the interactive radius. Remove distant
    // originals too or a fallen tower reappears on the horizon.
    if(shelf.records.size)for(const [key,parts] of lot.parts){
      const id=keyForPart(key)
      const rec=shelf.records.get(id)
      if(!rec||district.targets.has(id)||rec.state.top>=rec.site.size[1])continue
      const skin=rec.state.top>0?capture(rec.site,parts):undefined
      hide(parts)
      if(lot.wires.has(id))hide(lot.wires.get(id)!)
      if(skin){visuals.shell(skin,rec.state,lot.block.reflections.panes);sites.add(id)}
    }
    for(const data of shelf.near(...lot.center,540)){
      if(data.panes)for(const pane of data.panes)lot.block.reflections.panes.write(pane)
      const {site,pieces}=data
      const t=district.targets.get(site.id)
      if(t){
        applyShell(data,t);sites.add(site.id)
      }
      if(data.state.top<site.size[1]&&t?.kind==='building'){
        for(const child of lot.pieces(t))if(!shelf.records.has(identify(child))){
          stage.discard(child.key);lot.clear(child)
        }
      }
      for(const p of pieces)if(Math.hypot(p.p[0]-lot.center[0],p.p[2]-lot.center[1])<493){
        ids.add(p.id);sites.add(site.id)
        place(cache.get(site.id)??{site,surfaces:[]},p)
      }
    }
    for(const key of cache.keys())if(!sites.has(key))cache.delete(key)
    visuals.keep(sites,ids,removeWall)
    stats.sites=shelf.records.size;stats.fragments=debris.size
    if(!opened){
      opened=true
      district.resume()
      for(const data of shelf.records.values()){
        if(data.state.top<data.site.size[1])stats.breaks++
      }
    }
  }
  function receive(frame:Frame){
    const {changes,retired,cuts,contacts,awake}=frame
    Object.assign(stats,{stepMs:+frame.elapsed.toFixed(2),maxStep:Math.max(stats.maxStep,+frame.elapsed.toFixed(2)),
      active:awake,impacts:stats.impacts+contacts.length,heap:frame.heap})
    const records=shelf.accept(frame,district.sites)
    const moving=new Set<number>()
    for(let i=0;i<frame.motion.length;i+=15)moving.add(frame.motion[i])
    for(const item of cuts){
      const t=district.targets.get(item.site)
      if(t)listen.collapse(t,item)
      const data=shelf.records.get(item.site)
      if(data)district.track(data.site)
      stats.breaks++
    }
    for(const contact of contacts)listen.contact(contact)
    for(const {id} of changes){
      const t=district.targets.get(id),data=shelf.records.get(id)
      if(data&&t)applyShell(data,t)
    }
    for(const id of retired){
      const t=debris.get(id)
      if(t){if(t.box&&Math.max(...t.box.size)>8)listen.shear(t);lot.targets.delete(t.key);debris.delete(id)}
      visuals.remove(id,removeWall)
    }
    for(const data of records){
      const {site,pieces}=data
      const skin=cache.get(site.id)??{site,surfaces:[]}
      for(const p of pieces){
        if(!moving.has(p.id))continue
        if(!p.sleeping)district.follow(p.p[0],p.p[2])
        if(Math.hypot(p.p[0]-lot.center[0],p.p[2]-lot.center[1])>505)continue
        place(skin,p)
        if(!p.generation)stats.topple=Math.max(stats.topple,Math.round(Math.acos(Math.max(-1,1-2*(p.q[0]**2+p.q[2]**2)))*180/Math.PI))
      }
    }
    stats.sites=shelf.records.size;stats.fragments=debris.size
    visuals.finish()
    if(!awake&&!queue.length&&!client.busy){
      if(district.loaded){
        shelf.setContext([])
        client.send({type:'scene',scene:{tiles:[],solids:[]}})
      }
      shelf.flush()
      district.clear()
    }
  }
  function tick(dt:number){
    const scene=district.patch(eye())
    if(scene){shelf.setContext(scene.solids);client.send({type:'scene',scene})}
    for(const c of queue)client.send(c)
    queue.length=0
    client.tick(dt,client.busy?eye():undefined)
    shelf.tick(dt)
  }
  function reset(){
    client.send({type:'reset'});district.clear();shelf.reset()
    cache.clear();cut.clear();debris.clear();visuals.clear();queue.length=0
    stats.active=stats.impacts=stats.fragments=stats.breaks=stats.sites=stats.topple=0
  }
  const flush=()=>shelf.flush()
  window.addEventListener('pagehide',flush)
  lot.didInstall=install
  function dispose(){
    window.removeEventListener('pagehide',flush)
    lot.didInstall=undefined
    shelf.close();client.dispose();visuals.dispose()
  }
  return {shot,tick,reset,dispose,stats,flush,records:shelf.records,fragments:()=>debris.values(),
    get busy(){return client.busy||!!queue.length},get persistent(){return shelf.persistent}}
}
