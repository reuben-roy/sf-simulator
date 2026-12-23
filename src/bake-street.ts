import * as T from 'three'
import {loafSurface} from './crust'
import {atWindow,decodeBake,patterns,type Bake} from './bakebook'
import {bakeState,bakeryBatch} from './peaches'
import {type World} from './world'
import {person} from './people'
import {seeded} from './terrain'
import {Form,type Finishes} from './workshop'
import {texture} from './geometry'
import {photo} from './pack'

export function innes(root:T.Group,kit:Finishes){
  const varnish=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0x321406})
  photo('crust').then(map=>{varnish.map=map;varnish.needsUpdate=true}).catch(()=>{})
  const rand=seeded(5534),stock=new Form(),brass=0xb99048
  const recipe:Bake[]=[
    {oblong:false,cut:patterns.Cross,heat:1},
    {oblong:true,cut:patterns.Ear,heat:0},
    {oblong:false,cut:patterns.Diamond,heat:2},
  ]
  const racks=recipe.map((b,i)=>{
    const p=loafSurface(29,i+8)
    p.prepare(b);p.shape(1)
    const mesh=new T.InstancedMesh(p.geo,varnish,60)
    mesh.count=0;mesh.receiveShadow=true;root.add(mesh)
    return mesh
  })
  const m=new T.Object3D()
  const platter=new Form()
  for(const s of [-1,1]){
    for(let k=0;k<3;k++){
      const y=.586+k*.406
      stock.box([s*2.258,y,.16],[2.886,.036,.252],0x9c602f)
      stock.box([s*2.258,y+.014,.283],[2.891,.023,.021],brass)
      for(let n=0;n<8;n++){
        const i=(k+Math.floor(n/4)+(s>0?1:0))%3
        const a=s*(.993+.361*n)
        if(k===2&&n<4||rand()<.087)continue
        m.position.set(a,y+.05,.142)
        m.rotation.set(.127+.39*rand(),.144*rand(),(rand()-.5)*.131)
        m.scale.setScalar((i===1?.86:.985)+rand()*.089)
        m.updateMatrix()
        const pile=racks[i]
        pile.setMatrixAt(pile.count++,m.matrix)
      }
    }
    const u=s*1.506
    platter.box([u,1.424,.156],[.696,.041,.246],brass)
    platter.box([u,1.456,.156],[.663,.023,.194],0xe5cfa2)
    platter.box([u,1.578,.081],[.273,.258,.031],0x875327)
    platter.box([u,1.871,.127],[.811,.037,.236],0x9c602f)
    platter.box([u,1.847,.255],[.732,.016,.019],[0xffbb6a,2.588])
  }
  root.add(stock.mesh(kit.paint,'Innes shelves',false),platter.mesh(kit.paint,'plinth',false))
  const dough=loafSurface(108)
  const bread=new T.Mesh(dough.geo,varnish)
  bread.position.set(1.514,1.624,.117)
  bread.rotation.x=1.174
  bread.scale.setScalar(1.334)
  bread.receiveShadow=true;root.add(bread)
  const cafe=loafSurface(46,12)
  cafe.prepare(recipe[1]);cafe.shape(1)
  const bun=new T.Mesh(cafe.geo,varnish)
  bun.position.set(-1.507,1.616,.125)
  bun.rotation.x=1.134;bun.scale.setScalar(1.364);root.add(bun)
  const dessert=new Form(),preserve=new Form()
  for(let j=-1;j<=1;j++){
    const a=-1.516+j*.193
    dessert.rod([a,1.571,.136],[a,1.571,.193],.078,0xa97532,22,.095)
    dessert.oval([a,1.571,.197],[.091,.089,.021],0xf6c262)
    for(let i=0;i<8;i++){
      const t=i*.7854
      dessert.oval([a+.044*Math.cos(t),1.57+.044*Math.sin(t),.214],[.042,.02,.017],0xe9772b,[.104,0,t+.367],false)
    }
    preserve.rod([a,1.46,.161],[a,1.68,.161],.081,0xb45c19,17)
    preserve.rod([a,1.678,.161],[a,1.722,.161],.074,brass,17)
    preserve.rod([a,1.506,.161],[a,1.608,.161],.083,0xf4e1c8,17)
    preserve.oval([a,1.551,.242],[.032,.033,.009],0xcf5a23,undefined,false)
  }
  const tarts= dessert.mesh(kit.paint,'tarts',false),jam=preserve.mesh(kit.paint,'jam',false)
  root.add(tarts,jam)
  function label(a:number){
    const paper=texture(()=>{},768,201)
    const m=new T.MeshLambertMaterial({map:paper,emissiveMap:paper,emissiveIntensity:.291,emissive:0xffffff})
    const sign=new T.Mesh(new T.PlaneGeometry(.937,.253),m)
    sign.position.set(a,1.283,.322);root.add(sign)
    const g=paper.image.getContext('2d')!
    return (name:string,caption:string)=>{
      g.fillStyle='#ffe4ac';g.fillRect(0,0,768,201)
      g.strokeStyle='#5d351a';g.lineWidth=4;g.strokeRect(11,10,746,181)
      g.fillStyle='#402014';g.font='italic bold 88px Georgia';g.textAlign='center'
      g.fillText(name,384,104,700)
      g.font='bold 46px Georgia';g.fillText(caption,384,164,706)
      paper.needsUpdate=true
    }
  }
  const east=label(1.527),west=label(-1.527)
  let prior=null as null|World,step=-1,stamp=''
  return (w:World)=>{
    if(prior===w&&step===w.step)return
    prior=w;step=w.step
    const offer=atWindow(w)
    const mark=offer?.code??'house'
    if(stamp!==mark){
      dough.prepare(offer?decodeBake(offer.code):recipe[0]);dough.shape(1)
      stamp=mark
    }
    east(offer?'Baked by '+person(offer.id).name:'Country loaf',offer?'TODAY AT EARLY BIRD':'FLOUR   •   SALT   •   TIME')
    const batch=bakeryBatch(w),state=bakeState(w)
    tarts.visible=state==='tarts';jam.visible=state==='jam'
    bun.visible=!tarts.visible&&!jam.visible
    const source=batch?'PEACHES FROM '+person(batch.from).name.toUpperCase():''
    if(tarts.visible)west('Peach tarts',source)
    else if(jam.visible)west('Early shift jam',source)
    else west('Morning rye','BAKED HERE IN BAYVIEW')
  }
}
