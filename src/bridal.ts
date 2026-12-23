import * as T from 'three'
import type {RoomKit} from './room-kit'
import {Form,tau} from './workshop'
import {seeded} from './terrain'
import {makeFigure} from './figures'
import {blossom} from './blooms'
import {waltzStep} from './dance'
import type {V} from './geometry'

type Figure=ReturnType<typeof makeFigure>
const ivory=0xfff1da,peach=0xf69e70,foil=0xd9b671

function circlet(k:RoomKit,p:Figure,dark:boolean){
  const f=new Form(),r=seeded(512)
  const radius=dark?.112:.089
  const v=(t:number):V=>[Math.sin(t)*radius,.081+.032*Math.cos(t),Math.cos(t)*radius]
  for(let i=0;i<2;i++)f.line(23,t=>v(t*tau),.0037,foil)
  for(let i=0;i<8;i++){
    const a=i*.205-2.515
    const base=v(a)
    const top=v(a+.118)
    blossom(f,r,base,[top[0]*1.11,top[1]+.014,top[2]*1.11],i%2?.021:.017,i%2?dark?ivory:peach:0xd34629)
  }
  const flowers=k.mesh(f,k.bare,p.root)
  flowers.matrixAutoUpdate=false
  const mat=k.own(new T.MeshPhysicalMaterial({color:ivory,roughness:.821,transparent:true,opacity:.377,side:T.DoubleSide,depthWrite:false}))
  const net=new Form()
  net.grid(46,18,(u,v)=>{
    const width=.059+.209*v,fold=Math.sin(u*tau*8+v)*.029
    return [(u-.5)*width*2,.071-.71*v-Math.cos((u-.5)*Math.PI)*.057*v,
      -.119-.164*v**.626+fold*(.38+v)+.101*v*Math.abs(.5-u)]
  },ivory)
  const veil=dark?undefined:k.mesh(net,mat,p.root,false)
  const crown=new T.Vector3()
  return (time:number)=>{
    const point=p.joint(5)
    crown.setFromMatrixPosition(point)
    flowers.matrix.makeTranslation(crown.x,crown.y,crown.z-.009)
    flowers.matrixWorldNeedsUpdate=true
    if(veil){
      veil.position.copy(crown)
      veil.rotation.set(.019+.048*Math.sin(2*time),.165,-.112+.06*Math.sin(time*1.27))
    }
  }
}
function skirt(k:RoomKit,p:Figure,long:boolean){
  const fabric=k.own(new T.MeshPhysicalMaterial({color:long?ivory:0x106c63,sheen:.47,sheenColor:new T.Color(long?0xf6dfbb:0x659592),roughness:.796,side:T.DoubleSide}))
  const f=new Form(),flare=long?.289:.146,d=long?.941:.733
  const at=(angle:number,v:number,add=0):V=>{
    const pleat=Math.sin(angle*17+v*.86)*.028+Math.sin(angle*25.51-v*1.54)*.014
    const r=.153+Math.pow(v,.864)*flare+Math.cos(angle*2)*-.021+pleat*v+add
    return [Math.sin(angle)*r,-d*v+.019*Math.sin(angle*6+.48)*v*v,Math.cos(angle)*(r-.013)+.005-.071*v]
  }
  f.grid(123,16,(u,v)=>at(tau*u,v),ivory)
  const skirt=k.mesh(f,fabric,p.root)
  const trim=new Form()
  for(const lift of [.914,.942])trim.line(116,u=>at(u*tau,lift,.004),.0037,foil,5)
  trim.grid(51,3,(u,v)=>at(u*tau,v*.051,.012),long?0xe7c38d:0xce9f4d)
  const belt=k.mesh(trim,k.bare,skirt)
  belt.renderOrder=1
  const axis=new T.Vector3()
  return (t:number,tilt:number)=>{
    axis.setFromMatrixPosition(p.joint(0))
    skirt.position.set(axis.x,axis.y+.136,axis.z)
    skirt.rotation.x=-.045+.021*Math.cos(4*t)
    skirt.rotation.z=.065*Math.sin(3.36*t)+tilt*.317
    skirt.rotation.y=.158*Math.sin(2.04*t)-.104
  }
}

export type Couple={first:number;second:number;x:number;z:number;facing:number;wedding?:boolean}
export function couple(k:RoomKit,slot:Couple){
  const sn=Math.sin(slot.facing),cs=Math.cos(slot.facing)
  const dancers:Figure[]=[]
  const feature=slot.first===28&&slot.second===10&&!!k.performance
  for(const side of [1,-1] as const){
    const id=side===1?slot.first:slot.second
    const p=makeFigure(id,false,true)
    k.disposal.push(p.dispose)
    k.setups.push(p.ready)
    k.static.add(p.root)
    const shade=k.shade([0,.006,0],.92,.96,.719,p.root)
    const skirtTurn=slot.wedding?skirt(k,p,side===1):undefined
    const wreath=slot.wedding?circlet(k,p,side!==1):undefined
    k.animation.push(t=>{
      const active=k.performance?.active
      const rotate=feature&&active?k.performance?.routine:undefined
      if(k.performance){
        p.root.visible=feature?!!active:!active||!!slot.wedding&&slot.x<0
        if(!p.root.visible)return
      }
      const seconds=k.band?.sec??t%17.28
      const step=waltzStep(seconds,side,rotate)
      const x=slot.x+cs*step.x+sn*step.z,z=slot.z+cs*step.z-sn*step.x
      p.root.position.set(x,.006,z)
      p.root.rotation.y=step.yaw+slot.facing
      p.dance(t,step)
      skirtTurn?.(t,step.sway)
      wreath?.(t)
      shade.rotation.y=-step.yaw
    })
    dancers.push(p)
  }
  if(!feature)k.subjects.push({subject:slot.wedding?'first':'company',points:()=>dancers.map(p=>{
    const head=new T.Vector3().setFromMatrixPosition(p.joint(5))
    p.root.localToWorld(head)
    return head.toArray()
  })})
  if(!feature)k.block(slot.x,slot.z,1.696,1.63)
  return dancers
}
