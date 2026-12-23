import * as T from 'three'
import {canineRig,type Canter,weights} from './canine'
import {bytes,inflate,sculptures} from './pack'
import {seeded} from './terrain'
import {expression} from './whiskers'

let ready:Promise<ArrayBuffer>|undefined
export function dogModel(){
  if(!ready){
    ready=bytes('terrier.bin').then(inflate)
    ready.catch(()=>ready=undefined)
  }
  return ready
}
const {clamp,smoothstep}=T.MathUtils

function colors(i:number){
  const liver=new T.Color(i===1?0x29231f:0x813813)
  const ochre=new T.Color(i===1?0xb77338:0xc4793d)
  const truffle=new T.Color(0x1a1413)
  const white=new T.Color(i===1?0xd6cab2:0xeeeae0)
  const grey=new T.Color(0x8c7363),mask=new T.Color()
  const r=seeded(15+i)
  return (x:number,y:number,z:number)=>{
    const side=x
    x=Math.abs(x)
    const gap=z-185
    const border=.67*Math.sin(y*.123)+Math.cos(z*.34)*1.27+.524*Math.sin(x*.553)+r()*2
    const patch=(a:number,b:number,c:number,u:number,v:number,w:number)=>
        ((side-a)/u)**2+((y-b)/v)**2+((z-c)/w)**2+border*.019<1
    mask.copy(white)
    const ear=y>373&&z>175&&z<254&&x>36
    if(y>294&&z>172&&z<312){
      const edge=y>365?9+.093*(y-365):15+.425*(343-y)
      const spot=(x>edge+border+(side<0?-1.7:2.1)||gap<41)&&
        y>312+.31*gap-.66*x+border
      if(spot&&x>8||ear||z<249&&y>341){
        const rim=1-smoothstep(y,305,350)
        const fade=.671*smoothstep(z,222,316)+.414*rim
        mask.copy(liver).lerp(ochre,i?.102+rim*.84:fade)
        if(ear)mask.lerp(truffle,.55)
        const socket=Math.hypot(x-31,y-368,(z-284)*.631)
        const brow=Math.hypot(x-34,(y-384)*1.68,(z-273)*.66)
        if(i)mask.lerp(ochre,.92*(1-smoothstep(brow,6,15)))
        mask.lerp(truffle,.883*(1-smoothstep(socket,8,19)))
      }
    }else{
      const saddle=i?
        y>157+43*Math.sin(.034*z)*.349&&z<106+.13*y-.51*side&&(y>230||side<68):
        patch(16,284,-167,83,85,76)||patch(-67,247,104,63,64,86)||patch(-12,307,113,71,45,64)
      if(saddle&&z> -232&&y<339)mask.copy(liver).lerp(ochre,(i?.036:.155)+.247*(1-smoothstep(y,187,302)))
      if(i&&y<163&&y>73&&patch(-56,121,123,29,29,25))mask.copy(ochre)
    }
    if(z>278){
      const lip=(1-smoothstep(y,318,326))*smoothstep(z,273,303)
      mask.lerp(truffle,.942*lip)
      if(y<347&&x>13&&r()<.068)mask.lerp(grey,.627)
    }
    if(y<32)mask.lerp(grey,.35*(1-smoothstep(y,6,32)))
    return mask
  }
}

export function dogSurface(data:ArrayBuffer,index:number){
  const {pos,geometry}=sculptures(data)()
  const n=pos.length/3
  const shading=new Uint8Array(data,8+pos.byteLength/2+geometry.index!.array.byteLength)
  if(shading.length!==n*2)throw Error('Damaged coat')
  const skin=new Uint8Array(n*4),mass=new Float32Array(n*4)
  const coat=colors(index)
  const tint=new Float32Array(n*3),r=seeded(13891)
  const color=new T.Color()
  for(let i=0;i<n;i++){
    const x=pos[3*i],y=pos[3*i+1],z=pos[3*i+2]
    const [joints,w]=weights(x,y,z,shading[n+i]/255)
    skin.set(joints,4*i)
    mass.set(w,4*i)
    color.copy(coat(x*1000,y*1000,z*1000))
    color.multiplyScalar((.83+r()*.305)*(1-shading[i]*.00269)*(.851+.149*smoothstep(y,.109,.329)))
    color.toArray(tint,i*3)
  }
  geometry.setAttribute('skinIndex',new T.Uint8BufferAttribute(skin,4))
  geometry.setAttribute('skinWeight',new T.BufferAttribute(mass,4))
  geometry.setAttribute('color',new T.BufferAttribute(tint,3))
  return geometry
}

// The short guard hairs point away from the muzzle. Root and tip use the
// same weights as the underlying skin so the coat follows each stride.
function guardHairs(model:T.BufferGeometry){
  const p=model.getAttribute('position'),n=model.getAttribute('normal')
  const c=model.getAttribute('color')
  const r=seeded(893)
  const count=p.count,points=new Float32Array(9*count),normals=new Float32Array(9*count),colors=new Float32Array(9*count)
  const skin=new Uint8Array(12*count),mass=new Float32Array(12*count)
  const start=new T.Vector3(),direction=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3(),v=new T.Vector3(),col=new T.Color()
  for(let i=0;i<count;i++){
    start.fromBufferAttribute(p,i)
    normal.fromBufferAttribute(n,i)
    const high=start.y>.29
    const tail=start.z<-.21&&high
    const cheek=start.z>.159&&high
    const length=(.00386+r()*.0031)*(cheek?.58:start.y<.132?.46:1.17)
    direction.set(start.x*1.9+r()*.33-.16,tail?1.8:cheek?(start.y>.349?.31:-.74):start.y<.11?-1.8:-.48,tail?-.32:-.71)
    direction.addScaledVector(normal,-direction.dot(normal)).normalize()
    side.crossVectors(normal,direction).normalize().multiplyScalar(.000716*(cheek?.56:1))
    direction.addScaledVector(normal,.153+r()*.45)
    col.fromBufferAttribute(c,i).multiplyScalar(.84+r()*.437)
    for(let k=0;k<3;k++){
      const j=i*3+k
      v.copy(start).addScaledVector(side,k-1)
      v.addScaledVector(direction,k===1?length:-.000062)
      v.toArray(points,3*j)
      normal.toArray(normals,3*j)
      col.toArray(colors,3*j)
      for(let h=0;h<4;h++){
        skin[4*j+h]=model.attributes.skinIndex.array[i*4+h]
        mass[4*j+h]=model.attributes.skinWeight.array[i*4+h]
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(points,3))
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  g.setAttribute('color',new T.BufferAttribute(colors,3))
  g.setAttribute('skinIndex',new T.BufferAttribute(skin,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(mass,4))
  return g
}

export function terrier(data:ArrayBuffer,index:number){
  const root=new T.Group()
  const rig=canineRig()
  const {skeleton,head,throat}=rig
  root.add(...skeleton.bones)
  const pale=new T.MeshLambertMaterial({vertexColors:true})
  const volume=dogSurface(data,index)
  const body=new T.SkinnedMesh(volume,pale)
  body.castShadow=body.receiveShadow=true
  body.frustumCulled=false
  root.add(body)
  body.bind(skeleton)
  const tips=new T.SkinnedMesh(guardHairs(volume),pale)
  tips.frustumCulled=false
  tips.receiveShadow=true
  root.add(tips)
  tips.bind(skeleton)
  const face=expression(head,throat,index)
  const update=(m:Canter,distance:number)=>{
    rig.set(m)
    tips.visible=distance<6.1
    face.pose(m)
  }
  function dispose(){
    const materials=new Set<T.Material>()
    root.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();materials.add(o.material)}
    })
    for(const material of materials)material.dispose()
    skeleton.dispose()
    root.removeFromParent()
  }
  return {root,body,update,mouth:face.mouth,dispose}
}
