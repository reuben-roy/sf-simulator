import * as T from 'three'
import {bytes,inflate,sculptures} from './pack'
import {sleeve} from './wardrobe'
import {seeded} from './terrain'
import {Form} from './workshop'
import {direction,smooth} from './fetch'
import type {V} from './geometry'

export function tossHand(index:number){
  const root=new T.Group(),wrist=new T.Group()
  root.rotation.y=direction
  wrist.scale.x=-1
  root.add(wrist)
  const {tone,cloth}=sleeve(index)
  const base=new T.Color(tone),cheek=base.clone().multiply(new T.Color(1.087,.754,.713))
  const fair=base.clone().lerp(new T.Color(0xf7cbad),.215)
  const material=new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x18130f,shininess:18})
  const r=seeded(7842)
  let hand:T.Mesh|undefined,ended=false
  const ready=bytes('toss.bin').then(inflate).then(buf=>{
    if(ended)return
    const {pos,geometry:g}=sculptures(buf)()
    const n=pos.length/3
    const shade=new Uint8Array(buf,8+pos.byteLength/2+2*g.index!.count)
    const colors=new Float32Array(n*3),open=new Float32Array(n*3)
    const tint=new T.Color()
    for(let i=0;i<pos.length;i+=3){
      const [x,y,z]=[pos[i],pos[i+1],pos[i+2]]
      const palm=smooth(y,-.041,-.012)
      const flush=smooth(z,-.059,.021)
      const thumb=smooth(-x,.012,.031)
      const nail=smooth(y,-.025,.014)
      const strength=smooth(z,-.004,.038)*(1-thumb)
      tint.copy(base).lerp(fair,.51*palm).lerp(cheek,flush*.37+nail*.39)
      tint.multiplyScalar((.928+r()*.129)*(1-.00262*shade[i/3]))
      tint.toArray(colors,i)
      open[i]=x+(x-.011)*.392*strength-thumb*.013
      open[i+1]=y-strength*(.02+nail*.05)-.009*thumb
      open[i+2]=z+strength*(.012+.022*nail)-.006*thumb
    }
    g.morphAttributes.position=[new T.BufferAttribute(open,3)]
    g.setAttribute('color',new T.BufferAttribute(colors,3))
    hand=new T.Mesh(g,material)
    wrist.add(hand)
    const cuff=new Form()
    const from:V=[.047,-.063,-.09],to:V=[.207,-.289,-.486]
    const p=(t:number)=>from.map((x,i)=>x*(1-t)+to[i]*t) as V
    const thread=new T.Color(cloth).multiplyScalar(.637).getHex()
    cuff.rod(from,to,.0398,cloth,32,.064)
    cuff.rod(from,p(.079),.0412,thread,44,.0419)
    cuff.rod(p(-.001),p(.001),.027,thread,44,.0418)
    const threadColor=new T.Color(cloth).multiplyScalar(1.34).getHex()
    const v=new T.Vector3(...to).sub(new T.Vector3(...from)).normalize()
    const u=new T.Vector3(0,1,0).cross(v).normalize()
    const w=u.clone().cross(v).normalize()
    for(let i=0;i<65;i++){
      const a=i*Math.PI*2/65
      const tip=(q:number,r:number):V=>new T.Vector3(...p(q)).addScaledVector(u,Math.sin(a)*r).addScaledVector(w,Math.cos(a)*r).toArray() as V
      cuff.rod(tip(.001,.0412),tip(.079,.0419),.00082,i%4===1?threadColor:cloth,5)
    }
    for(const j of [.004,.066,.076])cuff.rod(p(j),p(j+.0031),.0422+.012*j,thread,44)
    wrist.add(cuff.mesh(material,'Sweatshirt',false))
  })
  function tick(p:T.Vector3,seconds:number){
    root.visible=seconds<.089
    if(!root.visible)return
    root.position.copy(p)
    const freedom=smooth(seconds,-.035,.097)
    if(hand?.morphTargetInfluences)hand.morphTargetInfluences[0]=freedom
    wrist.rotation.set(-.043-.166*freedom,.247,.073-.54*freedom)
    wrist.position.y=-.168*freedom
  }
  function dispose(){
    ended=true
    wrist.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    material.dispose()
  }
  return {root,ready,tick,dispose}
}
