import * as T from 'three'
import {texture,type V} from './geometry'
import {people} from './people'
import type {World} from './world'
import {seeded} from './terrain'
import {Form,tau} from './workshop'
import {sleeve} from './wardrobe'
import {loadHands} from './hands'
import type {Flight} from './flight'

const enamel=0xbb3620,ebony=0x162425,binding=0x663924,flax=0xe7dfc0
const aluminium=0x949a8d
function signatures(w:World){
  const names=people.filter(p=>w.people[p.id].marks.kite!==undefined)
    .sort((a,b)=>Number(b.id===w.lead)-Number(a.id===w.lead)||w.people[b.id].marks.kite-w.people[a.id].marks.kite)
  return texture(c=>{
    const rand=seeded(241)
    c.fillStyle='#efd496'
    c.fillRect(0,0,512,512)
    for(let i=0;i<8700;i++){
      c.fillStyle=rand()>.5?'#8a461b2a':'#fff6c452'
      c.fillRect(rand()*512,rand()*512,1+rand()*6,1+rand()*2)
    }
    c.translate(256,256)
    for(const r of [121,128,237,248]){
      c.beginPath()
      c.arc(0,0,r,0,tau)
      c.lineWidth=r%2?8:4
      c.strokeStyle='#a1331d'
      c.stroke()
    }
    c.textAlign='center'
    c.textBaseline='middle'
    const marks=['J','L+A','C','R','M','P','F','♫']
    const slots=Math.min(16,Math.max(9,names.length))
    for(let i=0;i<slots;i++){
      const p=names[i]
      c.save()
      c.rotate(i*tau/slots+(rand()-.5)*.1)
      c.translate(0,-181)
      c.rotate(-.14+rand()*.22)
      c.fillStyle=p?.id===w.lead?'#12213d':i%3?'#733523b0':'#383437aa'
      c.font='bold italic '+(p?.id===w.lead?94:p?78:57)+'px Georgia,serif'
      c.fillText(p?p.name[0]+'.':marks[i%8],0,1,920/slots)
      c.restore()
    }
  },512,512)
}

// Both faces need a disc. Form.rod only models the sidewall.
function disk(f:Form,x:number,y:number,z:number,r:number,color:number,side:number,n=26){
  f.grid(n,1,(u,v)=>[x,y+r*v*Math.cos(tau*u),z-r*v*Math.sin(tau*u)*side],color)
}

export function winder(id:number,skin:T.Material,dead:()=>boolean){
  const wrist=new T.Group(),shaft=new T.Group()
  const {tone,cloth}=sleeve(id)
  const nail=new T.Color(tone).lerp(new T.Color(0xffdec1),.358).getHex()
  const f=new Form(),spool=new Form()
  wrist.add(shaft)
  const y=.113,z=-.078
  shaft.position.set(0,y,z)
  f.oval([-.0278,.046,.004],[.004,.0079,.0094],nail,[.19,.579,.42])
  f.rod([0,-.076,0],[0,.078,0],.0146,0x965427,19)
  for(const h of [.056,-.059]){
    f.rod([0,h-.004,0],[0,h+.004,0],.0176,0xc2844e,20)
    f.rod([0,h,0],[0,h+.0017,0],.0182,binding,20)
  }
  f.rod([0,-.095,0],[0,-.071,0],.0098,ebony,19,.016)
  for(const i of [-1,1]){
    f.path([[.01*i,.069,0],[.039*i,.082,-.031],[.052*i,.094,-.072],[.053*i,y,z]],.0088,aluminium,11,.012)
    f.rod([.044*i,y,z],[.066*i,y,z],.011,ebony,8)
    disk(f,.066*i,y,z,.011,ebony,i,8)
    f.rod([.053*i,y,z],[.068*i,y,z],.005,0xbf9162,8)
    disk(f,.068*i,y,z,.005,0xeeab58,i,8)
  }
  const brass=0xb28c4c
  f.path([[-.037,.077,-.032],[-.061,.134,-.086],[-.029,.196,-.106],[.013,.214,-.108]],.0042,ebony,7)
  f.line(24,u=>[.016+.011*Math.sin(u*tau),.216+.007*Math.cos(u*tau),-.108+.008*Math.cos(u*tau)],.00273,brass,7)
  f.rod([.012,.176,-.089],[.016,.214,-.111],.0011,flax)
  spool.rod([-.046,0,0],[.046,0,0],.0225,binding,23)
  spool.rod([-.028,0,0],[.028,0,0],.055,flax,36)
  for(let i=0;i<20;i++){
    const a=-.027+.0028*i
    spool.line(30,t=>[a+.0028*t,.055*Math.cos(t*tau),.055*Math.sin(t*tau)],.00174,i%4?0xd9ceab:0xe7d9ba)
  }
  for(const s of [-1,1]){
    const x=.031*s
    spool.rod([x-.004,0,0],[x+.004,0,0],.074,enamel,48)
    disk(spool,x+.004*s,0,0,.074,enamel,s,48)
    disk(spool,x-.004*s,0,0,.074,0x7d261a,-s,48)
    for(const r of [.066,.072])spool.line(48,t=>[x+.004*s,r*Math.sin(t*tau),r*Math.cos(t*tau)],.00185,flax,6)
    if(s>0)for(let i=0;i<6;i++){
      const a=i*tau/6
      const p:V=[x+.0043*s,.041*Math.sin(a),.041*Math.cos(a)]
      spool.rod(p,[x+.0059*s,p[1],p[2]],.0134,binding,14)
      disk(spool,x+.0059*s,p[1],p[2],.0134,0xce7c43,s,14)
      disk(spool,x+.0068*s,p[1],p[2],.0103,ebony,s,16)
    }
    spool.rod([x,0,0],[x+.016*s,0,0],.022,0xeabb6a,20,.016)
    disk(spool,x+.016*s,0,0,.016,brass,s)
  }
  spool.rod([.034,.055,0],[.067,.055,0],.0059,ebony,10)
  spool.rod([.064,.055,0],[.087,.055,0],.01,0x713821,16,.013)
  disk(spool,.087,.055,0,.013,0x9b6844,1)
  const tag=new T.MeshLambertMaterial()
  const sticker=new T.Mesh(new T.RingGeometry(.0227,.0628,50),tag)
  sticker.rotation.y=-Math.PI/2
  sticker.position.x=-.0355
  shaft.add(sticker)
  function sign(w:World){
    tag.map?.dispose()
    tag.map=signatures(w)
    tag.needsUpdate=true
  }
  const cuff=(t:number):V=>[.065+.109*t,-.042-.082*t,.108+.286*t]
  f.line(8,cuff,.047,cloth,22).rod(cuff(.1),cuff(1),.047,cloth,26,.080)
  for(let i=0;i<7;i++)f.rod(cuff(.012*i),cuff(.012*i+.011),i%2?.049:.0503,i===5?0x8b6545:cloth,21)
  f.rod(cuff(.093),cuff(.14),.052,0x262e31,24)
  f.rod(cuff(.152),cuff(.168),.052,0xf4da9d,24)
  wrist.add(f.mesh(skin,'Kite winder',false))
  shaft.add(spool.mesh(skin,'Spool',false))
  const palm=new T.Group()
  wrist.add(palm)
  void loadHands(id,'kite-hand.bin',[palm],skin,dead).catch(e=>console.warn('Kite grip',e))
  const anchor=new T.Vector3()
  function move(camera:T.PerspectiveCamera,k:Flight){
    const aspect=camera.aspect,portrait=aspect<.86
    const scale=portrait?Math.min(.9,.075+aspect*1.55):1
    wrist.scale.setScalar(scale)
    wrist.position.set((portrait?.069:.214)+.029*Math.sin(k.bank)*scale,-(portrait?.303:.248)+.027*k.load+.007*Math.sin(3*k.elapsed),-.533-.042*k.load)
    wrist.rotation.set(-.329+.151*k.load,.61+.069*Math.sin(2*k.elapsed),.132+.24*k.bank,'YXZ')
    shaft.rotation.x=(k.line-8.5)*17.72
    wrist.position.applyQuaternion(camera.quaternion).add(camera.position)
    wrist.quaternion.premultiply(camera.quaternion)
    wrist.updateMatrixWorld()
    return anchor.set(.016,.216,-.108).applyMatrix4(wrist.matrixWorld)
  }
  return {wrist,move,sign}
}

function streamers(size:number,paint:T.Material,main:number,trim:number){
  const along=48
  const shape=new Form()
  const shades=[main,trim,0xeaaa3d]
  for(let j=0;j<3;j++)shape.grid(1,along,()=>[0,0,0],shades[j])
  const ribbons=shape.mesh(paint,'Silk tails',false)
  ribbons.frustumCulled=false
  const p=ribbons.geometry.getAttribute('position')
  function flick(t:number,wind:number,bank:number){
    for(let j=0;j<3;j++){
      const start=j===2?0:(j===1?-.823:.823)
      const phase=t*5.46-j*.977
      let x=start,y=j===2?-.465:-.423,z=.018
      for(let i=0;i<=along;i++){
        const f=i/along,offset=2*(j*(along+1)+i)
        const ripple=phase-f*14.85
        const w=.032*(1-f*.28)*Math.cos(ripple*.57+j*.73)
        const n=.028*Math.sin(ripple*.57+j*.73)
        p.setXYZ(offset,size*(x-w),size*y,size*(z-n))
        p.setXYZ(offset+1,size*(x+w),size*y,size*(z+n))
        const breeze=.36*Math.sin(ripple)+.19*Math.cos(ripple*.74+4*f)+.22*Math.sin(j+3.01*f-1.43*t)
        x+=(breeze+bank*.39+.24*start*(1-f))*.069
        y-=(.91-.19*f+.14*Math.sin(ripple*2.11))*(j===2?.091:.071)
        z-=.028*(wind+.53*Math.cos(ripple+j))
      }
    }
    p.needsUpdate=true
  }
  return {ribbons,flick}
}

// Sewn delta panels are lofted around a shallow spine. Both spreading spars
// and all three bridle lines terminate on the cloth in model space.
export function deltaKite(main:number,trim:number,mark:number,player=false){
  const root=new T.Group(),kite=new T.Group()
  const skin=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x382719,emissiveIntensity:.23})
  const silks=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const cloth=new Form()
  const arc=(s:number,a:number,b:number):V=>[
    s*a*(1.163-.14*b),1.019-a*1.5-b*(1.499-a*1.481),.002-a*.218-.13*Math.sin(a*3.142)*Math.sin(b*3.142)]
  for(const s of [-1,1]){
    const panel=(u:number,v:number,pigment:number)=>cloth.grid(15,4,(x,y)=>arc(s,x,u+(v-u)*y),pigment)
    panel(0,.072,mark);panel(.072,.224,main);panel(.224,.278,0xffedbf)
    panel(.278,.491,main);panel(.491,.737,trim);panel(.737,.779,0xffe9bf);panel(.779,1,main)
    for(const b of [0,1])cloth.line(15,t=>arc(s,t,b),.0099,0x652f23,5)
    cloth.line(13,t=>arc(s,.337,t),.006,0x561b14,4)
    cloth.rod(arc(s,.718,.57),[0,-.146,.041],.009,0x6a4e32)
    cloth.rod(arc(s,.718,.57),[0,-.061,.463],.00275,0xe6d7b0)
    cloth.face([0,.631,.004],[0,-.061,.462],[0,-.356,.003],[s*.003,-.141,0],s<0?main:trim)
    cloth.face([s*.226,-.351,-.045],[s*.379,-.096,-.076],[s*.62,-.27,-.13],[s*.474,-.379,-.105],mark)
  }
  cloth.rod([0,1.02,0],[0,-.493,0],.01,0x583b21)
  const size=player?1.08:1
  const {ribbons,flick}=streamers(1,silks,main,trim)
  const sail=cloth.mesh(skin,'Delta kite',true)
  kite.add(sail,ribbons)
  kite.scale.setScalar(size)
  root.add(kite)
  const steps=32
  const tether=new T.BufferGeometry()
  const array=new T.BufferAttribute(new Float32Array((steps+1)*3),3)
  tether.setAttribute('position',array)
  const line=new T.Line(tether,new T.LineBasicMaterial({color:player?0xeaebdc:0xece7ce,transparent:true,opacity:player?.92:.612}))
  line.frustumCulled=false
  root.add(line)
  const pin=new T.Vector3()
  function place(from:T.Vector3,angle:number,azimuth:number,range:number,bank:number,t:number,tension:number){
    const horizontal=Math.cos(angle)*range
    kite.position.set(from.x+Math.sin(azimuth)*horizontal,from.y+Math.sin(angle)*range,from.z+Math.cos(azimuth)*horizontal)
    kite.rotation.set(angle+.156,Math.PI+azimuth,bank,'YXZ')
    pin.set(0,-.061,.463).multiplyScalar(size).applyQuaternion(kite.quaternion).add(kite.position)
    for(let i=0;i<=steps;i++){
      const f=i/steps,sag=f*(1-f)*range*(.03+(1-tension)*.237)
      array.setXYZ(i,from.x+(pin.x-from.x)*f+sag*.118*Math.sin(t*2.11-f*5),from.y+(pin.y-from.y)*f-sag,from.z+(pin.z-from.z)*f+sag*.19)
    }
    array.needsUpdate=true
    flick(t,tension,bank)
  }
  return {root,kite,place}
}
