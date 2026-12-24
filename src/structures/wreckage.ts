import * as T from 'three'
import {type Outdoors} from '../outdoors'
import {aggregate,stoneChip} from './scrap'
import {type V,type Debris,type State,whole,center,world,extent,materials,volume} from './model'
import {section,release,type Skin} from './facade'
import {corners,oriented,streetCollider} from './rubble'
import type {Collider} from '../buildings'

type Model={root:T.Group;signature:string}
type Instance={id:number;owner:string;model?:T.Group;slot?:number;wall?:Collider}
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
  constructor(private scene:T.Scene,air:Outdoors){
    this.paint=aggregate(air)
    this.pool=new T.InstancedMesh(stoneChip(),this.paint,1024)
    this.pool.castShadow=true
    this.pool.count=0;this.pool.frustumCulled=false;this.pool.receiveShadow=true
    this.pool.instanceMatrix.setUsage(T.DynamicDrawUsage)
    this.pool.name='Broken masonry'
    this.scene.add(this.pool)
  }
  shell(skin:Skin,state:State){
    const {site}=skin
    const prior=this.shells.get(site.id)
    const sig=signature(state)
    if(prior?.signature===sig)return
    if(prior)release(prior.root)
    const bounds=whole(site,0,state.top)
    const root=section(skin,bounds,this.paint,state)
    root.userData.supports=site.id
    root.position.fromArray(world(site,center(bounds)))
    root.rotation.y=site.yaw
    this.shells.set(site.id,{signature:sig,root})
    this.scene.add(root)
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
    if(wall&&rec.wall)Object.assign(rec.wall,wall)
    else if(wall){addWall(wall);rec.wall=wall}
    else if(rec.wall){eraseWall(rec.wall);rec.wall=undefined}
    return {box,vs,model:rec.model}
  }
  district(){for(const model of this.pieces.values())model.wall=undefined}
  finish(){
    if(this.dirty){this.pool.instanceMatrix.needsUpdate=true;this.dirty=false}
    this.pool.visible=this.pieces.size>this.privateMeshes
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
    if(rec.slot!==undefined){
      this.pool.setMatrixAt(rec.slot,new T.Matrix4().makeScale(0,0,0))
      this.free.push(rec.slot);this.dirty=true
    }
    if(rec.wall)remove(rec.wall)
    this.pieces.delete(id)
  }
  clear(){
    this.keep(new Set(),new Set(),()=>{})
    this.free.length=0;this.pool.count=0
  }
  dispose(){
    this.clear();this.pool.removeFromParent()
    this.pool.geometry.dispose();this.pool.dispose();this.paint.dispose()
  }
}
