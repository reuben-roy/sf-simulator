import * as T from 'three'
import {type Section,Batch,type V} from '../geometry'
import {contains,ground,seeded} from '../terrain'
import {clamp,type Target} from './space'

type Vertex=[number,number,number,number,number,number,number,number,number,number,number]
type Chunk={pivot:T.Vector3;axis:T.Vector3;push:T.Vector3;delay:number;spin:number;verts:number[]}
const side=(a:Vertex,b:Vertex)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2
function between(a:Vertex,b:Vertex){return a.map((x,i)=>(x+b[i])*.5) as Vertex}

// Long walls and roof triangles span multiple floors. Bisect their longest
// edges first, preserving UVs and the city's baked vertex colours. Only the
// individual building being hit is copied out of the neighborhood buffers.
export function fracture(t:Target,panels:Section[],hit:T.Vector3,originY:number){
  const rand=seeded(t.x*34561+t.z*8531)
  const pieces=new Map<string,Chunk>()
  const root=new T.Group(),high=t.top-originY
  const canopy=t.kind==='fuel'
  const span=canopy?1.84:clamp(t.radius*.21,3.35,9.5)
  const story=clamp(high/14,3.14,7.3)
  const slices:{chunks:Chunk[];buffer:T.BufferAttribute;original:Float32Array}[]=[]
  let vertices=0
  for(const {geometry,first,count,material} of panels){
    if(geometry.getIndex()||count<9)continue
    const pos=geometry.getAttribute('position'),color=geometry.getAttribute('color'),uv=geometry.getAttribute('uv'),normal=geometry.getAttribute('normal')
    const read=(i:number):Vertex=>[pos.getX(i),pos.getY(i),pos.getZ(i),
      color.getX(i),color.getY(i),color.getZ(i),normal.getX(i),normal.getY(i),normal.getZ(i),uv?.getX(i)??0,uv?.getY(i)??0]
    const pts:number[]=[],colors:number[]=[],normals:number[]=[],tex:number[]=[]
    const chunks=new Map<Chunk,Chunk>()
    function add(a:Vertex,b:Vertex,c:Vertex,steps:number){
      if(steps&&vertices<78000){
        const ab=side(a,b),bc=side(b,c),ca=side(c,a)
        if(Math.max(ab,bc,ca)>span*span*1.38){
          if(bc>ab&&bc>ca)[a,b,c]=[b,c,a]
          else if(ca>ab)[a,b,c]=[c,a,b]
          const m=between(a,b)
          add(a,m,c,steps-1);add(m,b,c,steps-1)
          return
        }
      }
      const x=(a[0]+b[0]+c[0])/3,y=(a[1]+b[1]+c[1])/3,z=(a[2]+b[2]+c[2])/3
      const col=Math.floor((x-t.x)/span),row=Math.floor((z-t.z)/span),level=Math.floor((y-originY)/story)
      const cell=col+'/'+row+'/'+level
      let block=pieces.get(cell)
      if(!block){
        const px=t.x+span*(col+.5),pz=t.z+span*(row+.5)
        const force=1-clamp(Math.hypot(px-hit.x,y-hit.y,pz-hit.z)/(canopy?13:19),0,1)
        const push=new T.Vector3(px-hit.x,0,pz-hit.z).normalize()
        push.multiplyScalar((canopy?8.5:4.1)*(rand()+.4)*force)
        push.x+=rand()-.5;push.z+=rand()-.5;push.y=(canopy?6:3.2)*rand()*force
        block={pivot:new T.Vector3(px,originY+story*(level+.5),pz),push,
          axis:new T.Vector3(rand()-.5,rand()-.5,rand()-.5).normalize(),
          spin:(.38+rand()*2.3)*(canopy?1.7:.32+force),
          delay:(canopy?.08:.3)*(rand()+clamp((y-originY)/high,0,1))*(1-force),verts:[]}
        pieces.set(cell,block)
      }
      let piece=chunks.get(block)
      if(!piece){piece={...block,verts:[]};chunks.set(block,piece)}
      piece.verts.push(pts.length)
      for(const u of [a,b,c]){
        pts.push(u[0],u[1],u[2]);colors.push(u[3]*.74,u[4]*.74,u[5]*.74)
        normals.push(u[6],u[7],u[8]);tex.push(u[9],u[10]);vertices++
      }
    }
    for(let i=first;i<first+count;i+=3)add(read(i),read(i+1),read(i+2),10)
    const mesh=new T.BufferGeometry()
    const buffer=new T.Float32BufferAttribute(pts,3).setUsage(T.DynamicDrawUsage)
    mesh.setAttribute('position',buffer)
    mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    mesh.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    if(uv)mesh.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
    const item=new T.Mesh(mesh,material)
    item.receiveShadow=true;item.castShadow=true;item.frustumCulled=false
    root.add(item)
    slices.push({chunks:[...chunks.values()],buffer,original:buffer.array.slice() as Float32Array})
  }
  const q=new T.Quaternion(),v=new T.Vector3()
  const duration=clamp(1.12+Math.sqrt(high*.095),1.7,5.5)
  return {root,duration,count:pieces.size,
    advance(age:number){
      for(const {chunks,buffer,original} of slices){
        for(const {pivot,push,axis,delay,spin,verts} of chunks){
          const elapsed=Math.max(0,age-delay)
          const t=elapsed/(duration-.62)
          const fall=(high+4.1)*t*t
          const squash=clamp((pivot.y-originY+push.y*elapsed-fall+1.9)/3.4,.01,1)
          q.setFromAxisAngle(axis,spin*elapsed)
          const drop=Math.max(originY-.66-pivot.y,push.y*elapsed-fall)
          for(const offset of verts)for(let i=offset;i<offset+9;i+=3){
            v.fromArray(original,i).sub(pivot).applyQuaternion(q)
            v.y*=squash;v.add(pivot)
            const scatter=Math.min(1.3,elapsed)
            v.x+=push.x*scatter;v.z+=push.z*scatter
            v.y=Math.max(originY-.65,v.y+drop)
            v.toArray(buffer.array,i)
          }
        }
        buffer.needsUpdate=true
      }
    },
    dispose(){root.removeFromParent();for(const mesh of root.children)(mesh as T.Mesh).geometry.dispose()},
  }
}

// Low rubble and scorch remain in the cleared footprint. Leave the center
// shallow so walking and driving over the wreckage do not trap the player.
export function remains(t:Target,base:number,material:T.Material){
  const rand=seeded(675+Math.round(t.x*57+t.z*324)),form=new Batch()
  const fuel=t.kind==='fuel',building=t.kind==='building',tank=t.kind==='tank'
  const count=building?Math.min(310,38+t.radius*6):tank?93:fuel?87:31
  const radius=building||fuel?t.radius:tank?4.9:Math.min(4,t.radius+1.25)
  const yAt=(x:number,z:number)=>building||fuel||t.kind==='car'?ground(x,z)+(building?.128:.218):base+.035
  const hues=building?[0x605a57,0x766e64,0x9d9282,0x6a6b68,0x453d34]:tank?[0x305456,0x477074,0x576262,0x253739]:[0x28282a,0x393737,0x555454,0x302925]
  if(building){
    const pos=(i:number):V=>[t.points[i][0],yAt(...t.points[i]),t.points[i][1]]
    for(const [a,b,c]of T.ShapeUtils.triangulateShape(t.points.map(p=>new T.Vector2(...p)),[]))form.tri(pos(a),pos(b),pos(c),0x564f4a)
  }else{
    const vertex=(a:number):V=>{
      const v=a*Math.PI/16,r=radius*(.62+.09*Math.sin(v*6))
      const x=t.x+Math.sin(v)*r,z=t.z+Math.cos(v)*r
      return [x,yAt(x,z),z]
    }
    for(let i=0;i<32;i++)form.tri([t.x,yAt(t.x,t.z),t.z],vertex(i),vertex(i+1),tank?0x33444a:0x333031)
  }
  for(let i=0;i<count;i++){
    const a=rand()*6.28,r=radius*Math.sqrt(rand()),x=t.x+Math.cos(a)*r,z=t.z+Math.sin(a)*r
    if((building||fuel)&&!contains(t.points,x,z))continue
    const w=(.133+rand()**3*(building?1.99:.68)),h=.04+rand()**2*(building?.61:.21)
    const shade=hues[Math.floor(rand()*hues.length)]
    if(rand()<.53)form.bush(x,yAt(x,z),z,w*.7,h,w*.41,shade)
    else form.box(x,yAt(x,z)-.043,z,w,h,w*.42,shade,Math.sin(a),Math.cos(a))
    if(i%7===0)form.rod([x,yAt(x,z),z],[x+rand()-.5,yAt(x,z)+.12+rand()*.54,z+rand()*.49],.025,0x28292c,4)
  }
  const mesh=form.mesh(material)
  mesh.name='Wreckage'
  return mesh
}
