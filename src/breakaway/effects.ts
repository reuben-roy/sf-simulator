import * as T from 'three'
import {ground,seeded} from '../terrain'
import {type Stage} from './stage'
import {clamp,middle,type Target} from './space'
import {particles} from './particles'
import {fracture,remains} from './fracture'
import {cascade} from './water'

type Motion={root:T.Object3D;duration:number;advance:(age:number)=>void;dispose:()=>void}
type Event={age:number;run:Motion}
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const dust=[0x787472,0x665950,0x424344,0x9b9084,0x55575a]
const steel=[0x30424b,0x737779,0x252829,0x426467,0x84533a]
const spray=[0x9ecbda,0x86b2be,0xd8f3f7,0xbee0e9]

// Focus the blast on the material that was struck. Rubble, tumbling props
// and billboards have separate lifetimes from collision and score events.
export function effects(stage:Stage){
  const {lot,scene}=stage
  const fx=particles(scene,stage.air.uniforms.sunVector.value)
  const rand=seeded(129081)
  const ongoing:Event[]=[],wreckage:{mesh:T.Mesh;parent?:object}[]=[]
  const ruinMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const fire:{p:T.Vector3;life:number;age:number;next:number;size:number;parent?:object;base:number;fall:number}[]=[]
  let shake=0,slow=0
  function run(m:Motion){
    scene.add(m.root);ongoing.push({run:m,age:0})
  }
  function radial(r:number,y:number){
    const a=rand()*Math.PI*2
    return vec(r*Math.sin(a),y,r*Math.cos(a))
  }
  function scoreMark(t:Target,base:number){
    const mesh=remains(t,base,ruinMat)
    scene.add(mesh);wreckage.push({mesh,parent:t.parent})
    if(wreckage.length>140){
      const oldest=wreckage.shift()!.mesh
      oldest.removeFromParent();oldest.geometry.dispose()
    }
  }
  function burst(p:T.Vector3,k=1){
    fx.flash(p,740*k*k,.49)
    fx.puff(p,vec(0,1,0),8.1*k,.238,5,1.1)
    for(let i=0;i<19;i++){
      const v=radial(k*(2+rand()*6),k*(2+rand()*7))
      const point=p.clone().addScaledVector(v,.082)
      fx.puff(point,v,(3.25+rand()*3.76)*k,1.13+rand()*1.72,0,.966,rand()*.151)
    }
    const floor=lot.floor(p.x,p.z)
    for(let j=0;j<8;j++){
      const dir=radial((10+rand()*14)*k,rand()*18*k)
      for(let i=0;i<7;i++){
        const speed=dir.clone().multiplyScalar(.47+i*.105)
        const v=speed.clone().add(radial(rand()*3,(rand()-.5)*4))
        fx.shard(p,v,.015+rand()*.019,.2+rand()*.39,.019,rand()>.5?0xff9b26:0xffcc66,floor,.4+rand()*.792,1)
      }
      fx.puff(p,dir.clone().multiplyScalar(.57),2.14*k,1.64,3,.72,.111)
    }
    for(let i=0;i<14;i++)fx.puff(p,radial((12+rand()*4)*k,.35),1.64*k,.663,1,.45)
    shake=Math.max(shake,clamp(23*k/(p.distanceTo(stage.camera.position)+4),.14,1.3))
  }
  function ricochet(p:T.Vector3,k=1){
    fx.flash(p,16*k,.086)
    fx.puff(p,vec(0,.46,0),.56*k,.138,5,.94)
    fx.puff(p,radial(.39,1.77),.92*k,.673,1,.67)
    for(let i=0;i<9;i++){
      fx.shard(p,radial(3+rand()*9,rand()*9),.016,.125,.014,0xffbc5e,p.y-3,.16+rand()*.221,1)
    }
  }
  function chips(p:T.Vector3,base:number,count:number,metal:boolean,scale=1){
    for(let i=0;i<count;i++){
      const r=(.024+rand()**3*.32)*scale
      const colors=metal?steel:dust
      fx.shard(p,radial(rand()*14*scale,(-.21+rand())*21*scale),
        r*(metal?1.33:1),r*.71,r*(metal?.25:.77),colors[i%colors.length],base,2.19+rand()*2.9)
    }
  }
  function splash(p:T.Vector3,y:number){
    run(cascade(p,y))
    for(let i=0;i<52;i++){
      const v=radial(4+rand()*13,-1+rand()*12)
      fx.puff(p.clone().addScaledVector(v,.124),v,1.76+rand()*3.9,1.15+rand()*1.37,2,.41,rand()*.38)
    }
    for(let i=0;i<680;i++){
      const v=radial(3+rand()**1.87*18,rand()*23-7)
      const s=.019+rand()**2*.073
      fx.shard(p.clone().addScaledVector(v,.189),v,s,s*(1.1+rand()*4),s*.91,spray[i%4],y,1.31+rand()*2.53,2)
    }
    for(let j=0;j<26;j++){
      const u=p.clone().add(radial(2+rand()*10,0))
      u.y=y+.11
      fx.puff(u,radial(2,1+rand()*5),1.81+rand()*2.87,1.4,2,.74,.81+rand()*.94)
    }
  }
  function tumble(t:Target,base:number){
    const obj=stage.objects.get(t.key)
    if(!obj)return
    const root=obj.clone(true)
    const foot=root.getObjectByName('trestle')
    if(t.car){
      for(const child of [...root.children])if(child instanceof T.Mesh&&child.material instanceof T.MeshBasicMaterial)root.remove(child)
    }
    const origin=root.position.clone(),tank=t.kind==='tank'
    const speed=radial(tank?2.61:2+rand()*3,tank?2.7:5.51+rand()*3.4)
    const duration=tank?2.75:1.89
    const spin=(rand()-.5)*4+.3,side=rand()>.5?1:-1
    run({root,duration,advance(age){
      const v=clamp(age/duration,0,1)
      if(t.parent&&lot.broken.has(t.parent))base=ground(t.x,t.z)
      const h=origin.y+speed.y*age-9.83*age*age
      const bounce=Math.max(0,Math.sin((age-.91)*9.2))*Math.exp(-Math.max(0,age-.87)*2)
      root.position.copy(origin).addScaledVector(speed,Math.min(age,1.47))
      root.position.y=Math.max(base+bounce*.86,h)
      if(foot){
        foot.scale.y=Math.max(.006,(root.position.y-base)/8)
        foot.visible=age<.95
      }
      root.rotation.set(Math.min(age*age*.811,1.41)*side,t.yaw+age*spin*.296,age*(tank?-.24:spin),'YXZ')
      root.scale.set(1,1-.88*clamp((v-.49)*2,0,1),1).multiplyScalar(Math.min(1,4.8*(1-v)))
    },dispose(){root.removeFromParent()}})
  }
  function breakApart(t:Target,point:T.Vector3){
    const flat=ground(t.x,t.z)
    const unsupported=t.parent&&lot.broken.has(t.parent)
    const base=t.kind==='building'||unsupported?flat:t.kind==='fuel'?flat+.18:t.deck??t.bottom
    // An earlier blast may have left a scorch mark and debris on this roof.
    // Clear them with their supporting slab. Let any burning debris fall.
    if(t.kind==='building')for(let i=wreckage.length-1;i>=0;i--){
      const {mesh,parent}=wreckage[i]
      if(parent!==t.key)continue
      mesh.removeFromParent();mesh.geometry.dispose();wreckage.splice(i,1)
    }
    const hit=point.clone()
    const center=middle(t)
    const size=t.radius
    const shell=lot.parts.get(t.key)
    if(shell?.length)run(fracture(t,shell,hit,base))
    else tumble(t,base)
    if(!unsupported)scoreMark(t,base)
    if(t.kind==='tank'){
      burst(hit,.67)
      splash(center,base)
      chips(center,base,63,true)
    }else if(t.kind==='building'){
      burst(hit,.94)
      const high=t.top-base
      chips(hit,base,100,false)
      for(let i=0;i<Math.min(76,14+size*1.57);i++){
        const a=t.points[i%t.points.length],b=t.points[(i+1)%t.points.length],f=rand()
        const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f
        const c=vec(x,ground(x,z)+.36,z)
        const v=vec(x-t.x,0,z-t.z).normalize().multiplyScalar(rand()*8+2);v.y=1.3+rand()*4.14
        fx.puff(c,v,clamp(size*.45,3,8)+rand()*4,3+rand()*3.1,1,.83,.274+rand()*1.67)
        if(i%4===0){
          c.y=base+high*rand()
          chips(c,flat,6,false)
          fx.puff(c,radial(3.5,1.8),6.34,3.2,3,.6,rand()*.66)
        }
      }
      shake=Math.max(shake,.49)
    }else{
      center.y=t.kind==='fuel'?flat+2:center.y
      const scale=t.kind==='fuel'?1.56:t.kind==='car'?.89:.71
      burst(center,scale);chips(center,base,78,true,scale)
      if(t.kind==='fuel'){
        for(let i=0;i<19;i++)fx.puff(center,radial(4+rand()*5,9+rand()*16),7+rand()*6,3.09,0,1,.121+rand()*.34)
      }
      fire.push({p:center,life:8+rand()*8,age:0,next:0,size:scale,parent:t.parent,base:flat+.44,fall:0})
    }
    if(!stage.reduce.matches&&t.kind!=='freight'&&t.kind!=='generator')slow=Math.max(slow,.155)
  }
  function tick(dt:number,real:number){
    shake*=Math.exp(-dt*4.75);slow=Math.max(0,slow-real)
    for(let i=ongoing.length-1;i>=0;i--){
      const x=ongoing[i]
      x.age+=dt
      if(x.age>=x.run.duration){x.run.dispose();ongoing.splice(i,1)}
      else x.run.advance(x.age)
    }
    for(let i=fire.length-1;i>=0;i--){
      const f=fire[i]
      f.age+=dt;f.next-=dt
      if(f.age>f.life){fire.splice(i,1);continue}
      if(f.parent&&lot.broken.has(f.parent)){
        f.fall+=dt*18
        f.p.y=Math.max(f.base,f.p.y-f.fall*dt)
      }
      if(f.next>0||f.p.distanceToSquared(stage.camera.position)>165**2)continue
      const k=f.size*clamp((f.life-f.age)*.38,.09,1)
      f.next=.138
      fx.puff(f.p.clone().add(radial(rand()*1.5,.21)),radial(1.5,3.4),k*(2.25+rand()),1.42,0,.86)
      fx.puff(f.p,radial(2,6.48),k*(3.26+rand()*2.2),4.93,3,.86,.28)
    }
    fx.tick(dt,stage.camera)
  }
  function reset(){
    for(const {run}of ongoing)run.dispose()
    for(const {mesh} of wreckage){mesh.removeFromParent();mesh.geometry.dispose()}
    fire.length=ongoing.length=wreckage.length=0
    fx.reset();shake=slow=0
  }
  return {fx,breakApart,burst,ricochet,tick,reset,
    get shake(){return shake},get rate(){return slow>0?.51:1},
    dispose(){reset();fx.dispose();ruinMat.dispose()},
  }
}
