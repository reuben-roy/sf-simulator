import {makeFigure} from './figures'
import type {Scene} from 'three'
import type {ShopDoor} from './pathways'
import type {Batch,V} from './geometry'
import {kiosks} from './food-fronts'
import type {Pathways} from './pathways'
import {lettering} from './local-signs'
import {colorsByShop} from './shop-names'

export const counterHost=(slot:number)=>-1-((slot*7+4)%11)

export function kioskVendors(scene:Scene){
  const serving=new Map<ShopDoor,ReturnType<typeof makeFigure>>()
  const retire=(door:ShopDoor)=>{
    serving.get(door)?.dispose()
    serving.delete(door)
  }
  let last:ShopDoor[]|undefined,update=0
  function tick(shops:ShopDoor[],x:number,z:number,time:number){
    if(last!==shops||time>update){
      for(const d of serving.keys()){
        if(!shops.includes(d)||Math.hypot(d.center[0]-x,d.center[1]-z)>42)retire(d)
      }
      for(const d of shops){
        if(!d.stall||serving.has(d)||Math.hypot(d.center[0]-x,d.center[1]-z)>36)continue
        const person=makeFigure(counterHost(d.slot),true)
        const depth=Math.min(.54,d.width*.211)
        person.root.position.set(d.center[0]-Math.sin(d.yaw)*depth,d.height,d.center[1]-Math.cos(d.yaw)*depth)
        person.root.rotation.y=d.yaw
        scene.add(person.root)
        serving.set(d,person)
      }
      last=shops
      update=time+.34
    }
    for(const [d,p] of serving){
      const a=Math.atan2(x-d.center[0],z-d.center[1])-d.yaw
      p.root.rotation.y=d.yaw+Math.sin(a)*.48
      p.step(time,false)
    }
  }
  return {tick,dispose:()=>{for(const d of serving.keys())retire(d)}}
}

const table=0xd4b279,tile=0xffeecb,metal=0x737c7d,slate=0x25342e
export function marketStalls(batch:Batch,paths:Pathways,x:number,z:number){
  for(const booth of kiosks){
    const d=Math.hypot(booth.x-x,booth.z-z)
    if(d>192)continue
    const {name,half:w,depth:b,c,s,at,door}=booth
    const {slot,height}=door
    const color=colorsByShop[slot%12][Math.floor(slot/12)]
    const v=(u:number,y:number,d:number):V=>{const [x,z]=at(u,d);return [x,height+y,z]}
    const block=(u:number,y:number,d:number,width:number,h:number,length:number,tint:number)=>batch.box(...v(u,y,d),width,h,length,tint,c,-s)
    paths.shops.push(door)
    block(0,-.24,-b+.05,w*2,2.72,.109,slate)
    block(0,-.15,-b/2,w*2,1.062,b,color)
    block(0,.91,-b/2+.112,w*2+.124,.086,b+.271,table)
    block(0,2.184,-b/2+.086,w*2+.173,.451,b+.383,color)
    block(0,2.635,-b/2+.08,w*2+.194,.066,b+.414,metal)
    block(0,.029,.015,w*2+.037,.122,.034,metal)
    block(0,.81,.015,w*2+.037,.04,.034,table)
    for(const a of [-w+.05,w-.05])block(a,.992,-.084,.104,1.204,.134,metal)
    const h='walk-up:'+booth.codes[0]
    const sign=lettering(name,color,1)
    paths.signs.add(h,sign,v(-w-.06,2.19,.292),v(w+.06,2.19,.292),v(w+.06,2.622,.292),v(-w-.06,2.622,.292))
    if(d>65)continue
    const slots=Math.max(3,2*Math.floor(w/.34)+1)
    for(let j=0;j<slots;j++){
      const a=-w+(j+.5)*w*2/slots
      const shade=j%2?tile:color
      block(a,2.12,.226,w*2/slots,.074,.427,shade)
      block(a,2.004,.439,w*2/slots,.186,.03,shade)
    }
    for(let i=0;i<2*w/.108;i++){
      block(-w+i*.108,.152,.014,.011,.657,.019,0x52331b)
    }
    if(w>.7){
      for(const u of [-w*.62,0,w*.62]){
        block(u,1.377,-b+.156,w*.53,.465,.048,table)
        block(u,1.407,-b+.184,w*.53-.06,.405,.016,slate)
        for(let j=0;j<6;j++)block(u,1.47+j*.05,-b+.196,w*(j%2?.34:.26),.013,.009,tile)
      }
      block(w*.53,1,-.245,.387,.073,.286,0x24252b)
      block(w*.53,1.053,-.244,.276,.281,.055,0x33353a)
      block(w*.53,1.083,-.211,.24,.221,.012,0x64929e)
    }
    for(let i=0;i<3;i++){
      const u=-w*.71+i*.151
      batch.rod(v(u,1,-.2),v(u,1.368-i*.029,-.2),.056,tile,10,.074)
      for(let j=0;j<6;j++)batch.rod(v(u,1.218-i*.029+j*.023,-.2),v(u,1.225-i*.029+j*.023,-.2),.074,0xc2ae85,10)
    }
    if(w>1)for(let i=0;i<4;i++){
      const y=1.05+i*.063
      batch.rod(v(0,y,-.19),v(0,y+.06,-.19),.138,0xae642c,9,.112)
    }
  }
}
