import * as T from 'three'
import {Form,type Finishes} from './workshop'
import {bytes,inflate,sculptures} from './pack'
import {sleeve} from './wardrobe'
import {seeded} from './terrain'
import {type V,texture} from './geometry'
import {polish} from './sisters'
import {polishArt} from './enamel'

// Two poses share one compressed stream. Keep the source data so that
// switching residents doesn't decode it again or recolour the previous pair.
type Pose={p:Float32Array;indices:Uint16Array;shade:Uint8Array;thumb:Float32Array}
export function gripSculptures(data:ArrayBuffer):Pose[]{
  const read=sculptures(data)
  const shapes=[read(),read()]
  const start=shapes.reduce((total,q)=>total+8+q.pos.byteLength/2+q.geometry.index!.array.byteLength,0)
  let at=start
  const poses=shapes.map(({pos,geometry})=>{
    const n=pos.length/3
    const shade=new Uint8Array(data,at,n)
    at+=n
    const grid=13*17*3
    const thumb=Float32Array.from(new Int16Array(data.slice(at,at+2*grid)),v=>v/128000)
    at+=2*grid
    const indices=geometry.index!.array as Uint16Array
    geometry.dispose()
    return {p:pos,indices,shade,thumb}
  })
  if(at!==data.byteLength)throw Error('Unexpected hand model')
  return poses
}
let data:Promise<Pose[]>|undefined
function models(){
  if(!data){
    data=bytes('grasp.bin').then(inflate).then(gripSculptures)
    data.catch(()=>data=undefined)
  }
  return data
}

export function curvedPalm(side:number,bike:boolean,straight=false){
  return (u:number,v:number,z:number):V=>{
    if(bike){
      const curve=.237*u
      return [-side*(u*.9715+z*.237),v*1.063-u*.043,z*1.032+curve]
    }
    if(straight)return [v*side,u,z]
    const curvature=u*u/.352
    return [(v-curvature)*side,u*(1+v*3.62),z]
  }
}
export function grasp(shape:Pose,id:number,s:number,bike:boolean,straight=false){
  const {p,indices,shade}=shape
  const coord=curvedPalm(s,bike,straight)
  const pts=new Float32Array(p.length),colours=new Float32Array(p.length)
  const tint=new T.Color(sleeve(id).tone)
  const flush=tint.clone().multiply(new T.Color(1.126,.82,.814))
  const alt=tint.clone().lerp(new T.Color(0xffd4b0),.116)
  const r=seeded(8649)
  const colour=new T.Color()
  for(let i=0;i<p.length;i+=3){
    const u=p[i],v=p[i+1],z=p[i+2]
    const [a,b,c]=coord(u,v,z)
    const t=.878*T.MathUtils.smoothstep(-c,.073,.14)
    const x=T.MathUtils.lerp(a,s*(bike?.03:.005),t)
    const y=T.MathUtils.lerp(b,bike?-.004:-.017,t)
    const d=c>-.073?c:-.073+(c+.073)/(1-23*(c+.073))
    pts[i]=x;pts[i+1]=y;pts[i+2]=d
    const warm=Math.exp(-(((z+.011)/.024)**2))
    const raised=Math.min(1,Math.max(0,23*(v-.019)))
    const contact=1-shade[i/3]*.00268
    const tip=Math.min(1,Math.max(0,(u-.035)*39))
    const inner=Math.min(1,Math.max(0,(-v-.014)*54))
    colour.copy(tint).lerp(flush,.67*warm+.164*tip).lerp(alt,raised*.421+inner*.42)
    colour.multiplyScalar((.937+r()*.086)*contact).toArray(colours,i)
  }
  const shapeIndex=indices.slice()
  if(s>0)for(let i=0;i<shapeIndex.length;i+=3){
    const a=shapeIndex[i];shapeIndex[i]=shapeIndex[i+1];shapeIndex[i+1]=a
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pts,3))
  g.setAttribute('color',new T.BufferAttribute(colours,3))
  g.setAttribute('finish',new T.BufferAttribute(new Float32Array(p.length/3).fill(-.067),1))
  g.setIndex(new T.BufferAttribute(shapeIndex,1))
  g.computeVertexNormals()
  return g
}

export function improveGrip(hand:T.Mesh,finish:Finishes,lead:number,s:number,bike:boolean,straight=false){
  // Start the first frame with the lightweight leather grip. Only request
  // the detailed hands if the player actually uses the first-person view.
  const fallback=hand.geometry
  let left=false
  const cancel=()=>{left=true}
  fallback.addEventListener('dispose',cancel)
  hand.onBeforeRender=()=>{
    hand.onBeforeRender=()=>{}
    models().then(poses=>{
      if(left)return
      const g=grasp(poses[Number(bike)],lead,s,bike,straight)
      hand.geometry=g
      fallback.removeEventListener('dispose',cancel)
      fallback.dispose()
      const coord=curvedPalm(s,bike,straight)
      const nail=new Form()
      const tone=new T.Color(sleeve(lead).tone).lerp(new T.Color(0xffc9b4),.314).getHex()
      const {thumb}=poses[Number(bike)]
      const bed=(u:number,v:number):V=>{
        const i=(Math.round(v*16)*13+Math.round(u*12))*3
        return coord(thumb[i],thumb[i+1],thumb[i+2])
      }
      nail.grid(12,15,(a,b)=>bed(a,b*15/16),[tone,.256])
      nail.grid(12,1,(a,b)=>bed(a,(15+b)/16),[new T.Color(tone).lerp(new T.Color(0xffefe4),.45).getHex(),.164])
      const detail=nail.mesh(finish.paint,'thumb',false)
      detail.receiveShadow=false
      hand.add(detail)
      if(lead!==2||!finish.nailArt)return
      let prior:string|undefined,art:T.Mesh|undefined
      hand.onBeforeRender=()=>{
        const code=finish.nailArt?.()
        if(code===prior)return
        prior=code
        if(art){
          hand.remove(art)
          art.geometry.dispose()
          art=undefined
        }
        detail.visible=true
        if(!code)return
        const marks=polish(code)
        const map=texture(g=>polishArt(g,marks.at(-1)!.finger,marks),256,320)
        map.wrapS=map.wrapT=T.ClampToEdgeWrapping
        const wet=new T.MeshPhongMaterial({map,side:T.DoubleSide,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.184,shininess:58})
        art=new Form().grid(12,16,bed,0xffffff,(u,v)=>[s>0?u:1-u,v]).mesh(wet,'Birthday colors',false)
        art.geometry.addEventListener('dispose',()=>{map.dispose();wet.dispose()})
        art.receiveShadow=false
        detail.visible=false
        hand.add(art)
      }
    }).catch(()=>{})
  }
}
