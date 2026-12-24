import * as T from 'three'
import type {Outdoors} from '../outdoors'
import type {PaneDamage} from '../glazing-damage'
import {aggregate,stoneChip} from './scrap'
import {exposedLighting} from './exposure'
import {type V,type Debris,type State,whole,center,world,extent,materials,volume} from './model'
import {section,release,type Skin} from './facade'
import {corners,oriented,streetCollider} from './rubble'
import type {Collider} from '../buildings'
import {ground,coveredByRoad,streetsAt,seeded} from '../terrain'

type Model={root:ReturnType<typeof section>;signature:string}
type Instance={id:number;owner:string;model?:T.Group;slot?:number;chips?:number[];wall?:Collider}
const signature=(s:State)=>s.top+'|'+s.damage.filter(v=>v[1]>=1).map(v=>v[0]).join('.')+'|'+(s.bearings?.points.length??0)
const shades={concrete:0x86827c,masonry:0x956f5c,steel:0x55585c,timber:0xa48768,sheet:0x4b5155}

// Only genuinely small debris goes into the chip pool. Major sections keep
// clipped windows and floor fragments regardless of their generation.
export class Wreckage{
  private shells=new Map<string,Model>()
  private pieces=new Map<number,Instance>()
  private paint:T.MeshLambertMaterial
  private pool:T.InstancedMesh
  private free:number[]=[]
  private matrix=new T.Object3D()
  private dirty=false
  private privateMeshes=0
  private sample?:T.Mesh
  constructor(private scene:T.Scene,air:Outdoors){
    this.paint=aggregate(air)
    this.pool=new T.InstancedMesh(stoneChip(),this.paint,4096)
    this.pool.castShadow=true
    this.pool.count=0;this.pool.frustumCulled=false;this.pool.receiveShadow=true
    this.pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.pool.name='Broken masonry'
    this.scene.add(this.pool)
  }
  // A zero-instance pass prepares the colored chip shader. The same
  // material on a non-instanced floor uses a different GPU program.
  // Exercise both with the real light and shadow settings on frame one.
  prepare(){
    if(this.sample)return
    this.pool.setColorAt(0,new T.Color())
    const shape=this.pool.geometry.clone()
    shape.setDrawRange(0,0)
    exposedLighting(shape)
    this.sample=new T.Mesh(shape,this.paint)
    this.sample.frustumCulled=false
    this.sample.onAfterRender=()=>{this.releaseSample();this.finish()}
    this.scene.add(this.sample)
  }
  private releaseSample(){
    this.sample?.removeFromParent()
    this.sample?.geometry.dispose()
    this.sample=undefined
  }
  shell(skin:Skin,state:State,panes:PaneDamage){
    const {site}=skin
    let model=this.shells.get(site.id)
    const sig=signature(state)
    if(model?.signature!==sig){
      if(model)release(model.root)
      const bounds=whole(site,0,state.top)
      const root=section(skin,bounds,this.paint,state)
      root.userData.supports=site.id
      root.position.fromArray(world(site,center(bounds)))
      root.rotation.y=site.yaw
      model={signature:sig,root}
      this.shells.set(site.id,model)
      this.scene.add(root)
    }
    // The district gets a new reflection texture even when the clipped
    // meshes are reused. Reapply the marks to it as the block streams in.
    for(const pane of model.root.torn)panes.write(pane)
  }
  // Close the gap between coarse rigid bodies and the street with thin
  // splinters around actual contact patches. They share the existing draw
  // call and disappear with the parent, including when it wakes or unloads.
  private scatter(p:Debris,wall:Collider,color:number){
    const chips:number[]=[],pts=wall.points
    const r=seeded(p.id*737+Math.round(p.p[2]*41))
    const count=Math.min(61,Math.round(3.5*Math.sqrt(p.mass)))
    const scratch=this.matrix
    for(let i=0;i<count&&this.pool.count-this.free.length<3072;i++){
      const k=Math.floor(r()*pts.length),u=pts[k],v=pts[(k+1)%pts.length]
      const a=r(),angle=r()*6.283,t=r()
      const spread=(.1+4.7*t*t)*Math.min(1,wall.r*.73)
      const x=u[0]+(v[0]-u[0])*a+Math.sin(angle)*spread
      const z=u[1]+(v[1]-u[1])*a+Math.cos(angle)*spread
      const roads=streetsAt(x,z)
      const y=ground(x,z)+(coveredByRoad(x,z,roads,0)?.067:coveredByRoad(x,z,roads,-3.1)?.169:.012)
      const size=(.075+r()**2*.74)*(1.12-t*.79),beam=r()>.87
      scratch.position.set(x,y+size*.088,z)
      scratch.rotation.set((r()-.5)*.49,r()*6.28,(r()-.5)*.36,'YXZ')
      scratch.scale.set(size*(beam?2.37:1.21),size*(.16+r()*.32),size*(beam?.19:.84))
      scratch.updateMatrix()
      const slot=this.free.pop()??this.pool.count++
      this.pool.setMatrixAt(slot,scratch.matrix)
      const tint=beam?0x544d45:i%3===0?color:i%5===0?0xc1b5a1:0x867d73
      this.pool.setColorAt(slot,new T.Color(tint).multiplyScalar(.44+r()*.91))
      chips.push(slot)
    }
    if(chips.length){this.pool.instanceColor!.needsUpdate=true;this.dirty=true}
    return chips
  }
  private recycle(slot:number){
    this.pool.setMatrixAt(slot,new T.Matrix4().makeScale(0,0,0))
    this.free.push(slot);this.dirty=true
  }
  place(skin:Skin,p:Debris,eye:T.Vector3,addWall:(wall:Collider)=>void,eraseWall:(wall:Collider)=>void){
    const {site}=skin
    let rec=this.pieces.get(p.id)
    if(rec&&rec.owner!==site.id){this.remove(p.id,eraseWall);rec=undefined}
    if(!rec){
      rec={id:p.id,owner:p.site}
      const big=Math.max(...extent(p.bounds))
      const distance=Math.hypot(eye.x-p.p[0],eye.z-p.p[2])
      const detailed=p.generation===0||big>=4.25||big>2.35&&this.privateMeshes<78&&distance<183
      if(detailed||this.pool.count>=this.pool.instanceMatrix.count&&!this.free.length){
        const near=big>3.2&&distance<188&&(this.privateMeshes<85||big>10)
        const packing=p.mass/(materials[site.material].density*volume(p.bounds))
        const crushed=p.compacted||p.generation>0&&packing>1.55
        const compact=crushed&&packing<1.65&&big>5.6?'buckled':crushed
        rec.model=section(skin,p.bounds,this.paint,undefined,near,p.generation,compact)
        rec.model.userData.piece=p.id
        this.scene.add(rec.model);this.privateMeshes++
      }else{
        rec.slot=this.free.pop()??this.pool.count++
        this.pool.setColorAt(rec.slot,new T.Color(shades[site.material]).multiplyScalar(.59+Math.abs(Math.sin(p.id*3.77))*.58))
        this.pool.instanceColor!.needsUpdate=true
      }
      this.pieces.set(p.id,rec)
    }
    const mesh=rec.model??this.matrix
    mesh.position.fromArray(p.p);mesh.quaternion.fromArray(p.q)
    if(rec.slot!==undefined){
      mesh.scale.fromArray(extent(p.bounds)).multiplyScalar(.976)
      mesh.updateMatrix();this.pool.setMatrixAt(rec.slot,mesh.matrix)
      this.dirty=true
    }
    const box=oriented(p),vs=corners(box)
    const wall=streetCollider(vs)
    if(!p.sleeping&&rec.chips){
      for(const slot of rec.chips)this.recycle(slot)
      rec.chips=undefined
    }else if(!rec.chips&&p.sleeping&&wall&&p.mass>2&&site.kind==='building'&&
      vs.some(([x,y,z])=>y<ground(x,z)+.4))rec.chips=this.scatter(p,wall,shades[site.material])
    if(wall&&rec.wall)Object.assign(rec.wall,wall)
    else if(wall){addWall(wall);rec.wall=wall}
    else if(rec.wall){eraseWall(rec.wall);rec.wall=undefined}
    return {box,vs,model:rec.model}
  }
  district(){for(const model of this.pieces.values())model.wall=undefined}
  finish(){
    if(this.dirty){this.pool.instanceMatrix.needsUpdate=true;this.dirty=false}
    this.pool.visible=!!this.sample||this.pool.count>this.free.length
  }
  keep(sites:Set<string>,ids:Set<number>,remove:(wall:Collider)=>void){
    for(const [id,item] of this.shells)if(!sites.has(id)){
      release(item.root);this.shells.delete(id)
    }
    for(const id of this.pieces.keys())if(!ids.has(id))this.remove(id,remove)
    this.finish()
  }
  remove(id:number,remove:(wall:Collider)=>void){
    const rec=this.pieces.get(id)
    if(!rec)return
    if(rec.model){release(rec.model);this.privateMeshes--}
    if(rec.slot!==undefined)this.recycle(rec.slot)
    if(rec.chips)for(const slot of rec.chips)this.recycle(slot)
    if(rec.wall)remove(rec.wall)
    this.pieces.delete(id)
  }
  clear(){
    this.keep(new Set(),new Set(),()=>{})
    this.free.length=0;this.pool.count=0
  }
  dispose(){
    this.releaseSample();this.clear();this.pool.removeFromParent()
    this.pool.geometry.dispose();this.pool.dispose();this.paint.dispose()
  }
}
