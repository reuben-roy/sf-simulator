import * as T from 'three'
import {Batch} from '../geometry'
import {seeded} from '../terrain'
import {type V,type Debris,type State,whole,center,world,extent} from './model'
import {section,release,type Skin} from './facade'
import {corners,oriented,streetCollider} from './rubble'
import type {Collider} from '../buildings'

type Model={root:T.Group;signature:string}
type Instance={id:number;owner:string;model?:T.Group;slot?:number;wall?:Collider}
const signature=(s:State)=>s.top+'|'+s.damage.filter(v=>v[1]>=1).map(v=>v[0]).join('.')+'|'+(s.bearings?.points.length??0)
const shades={concrete:0x86827c,masonry:0x956f5c,steel:0x55585c,timber:0xa48768,sheet:0x4b5155}

// Recycle one instanced mesh for small late-generation fragments. Large
// pieces retain the original skin. Physics does not depend on this choice.
function crushed(){
  // Irregular fractured core with exposed courses and steel ties.
  const batch=new Batch(),rng=seeded(88437)
  for(let i=0;i<4;i++){
    const y=-.5+i*.245
    const corners:V[]=[]
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+.36
      const scale=.51+rng()*.09
      corners.push([Math.cos(a)*scale,y+rng()*.083,Math.sin(a)*scale])
    }
    for(let j=0;j<8;j++){
      const a=corners[j],b=corners[(j+1)%8]
      const p:V=[a[0]*.92,a[1]+.16+rng()*.064,a[2]*.89]
      const q:V=[b[0]*.92,b[1]+.16+rng()*.064,b[2]*.89]
      batch.quad(a,p,q,b,j%3===0?0xaaa49d:0xdddeda)
      batch.tri(p,[0,y+.23,0],q,0xf3f0ec);batch.tri(a,b,[0,y,0],0x454546)
    }
  }
  batch.box(0,-.44,0,.69,.9,.67,0x696661)
  for(let i=0;i<4;i++){
    const x=rng()-.5,z=rng()-.5
    batch.rod([x*.61,-.3,z*.72],[x+.23,.48,z+.25],.019,0x524f4a,4)
  }
  const material=new T.MeshLambertMaterial()
  const result=batch.mesh(material).geometry
  material.dispose()
  return result
}
export class Wreckage{
  private shells=new Map<string,Model>()
  private pieces=new Map<number,Instance>()
  private paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  private rough=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  private pool=new T.InstancedMesh(crushed(),this.rough,1024)
  private free:number[]=[]
  private matrix=new T.Object3D()
  private dirty=false
  private privateMeshes=0
  constructor(private scene:T.Scene){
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
      const detailed=p.generation===0||p.generation===1&&this.privateMeshes<38&&big>4.8&&distance<242
      if(detailed||this.pool.count>=this.pool.instanceMatrix.count&&!this.free.length){
        rec.model=section(skin,p.bounds,this.paint,undefined,big>5.6&&distance<167,p.generation)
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
      mesh.scale.fromArray(extent(p.bounds))
      mesh.updateMatrix();this.pool.setMatrixAt(rec.slot,mesh.matrix)
      this.dirty=true
    }
    const box=oriented(p),vs=corners(box)
    const wall=streetCollider(vs)
    if(wall&&rec.wall)Object.assign(rec.wall,wall)
    else if(wall){addWall(wall);rec.wall=wall}
    else if(rec.wall){eraseWall(rec.wall);rec.wall=undefined}
    return {box,vs}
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
    this.pool.geometry.dispose();this.pool.dispose();this.paint.dispose();this.rough.dispose()
  }
}
