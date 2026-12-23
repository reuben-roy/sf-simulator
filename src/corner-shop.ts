import * as T from 'three'
import type {ShopDoor} from './pathways'
import {furnishShop} from './shop-rooms'
import {RoomKit,pi,quarter,cup} from './room-kit'
import {shopTitle} from './shop-access'
import {colorsByShop} from './shop-names'
import {counterActions,hasMenu} from './neighborhood-counter'
import {placeSetting} from './place-setting'
import {counterHost} from './market-stalls'
import {makeFigure} from './figures'
import {skyline} from './room-shell'
import {chalk,pendant} from './retail'
import type {V} from './geometry'

const oak=0x643a25,black=0x28231f,brass=0xbc904a,cream=0xffebc6
const stop=2.48
const labels=['Browse the shelves','At the market','Wash & fold','Shoe repair','Choose flowers','Tea for one','Listen to a record','Today’s bakes','Take a chair','Sit at the counter','Take a seat','Browse the collection']
const serviceAt:V[]=[
  [-.161,1.002,-1.017],[0,1.02,-.534],[1.005,.87,-1.221],[-.912,1.137,-1.641],[0,1.214,-2.111],
  [1.289,.92,-.954],[.252,1.24,-2.177],[-.39,1.342,-1.342],[0,1.03,-1.623],
  [0,1.081,-1.53],[1.551,.91,-.941],[-.27,.656,-1.289]
]
const blocks:number[][][]=[
  [[0,-1.066,2.063,1.002],[0,-3.675,4.5,.7]],
  [[0,-.514,3.571,.802],[-1.16,-2.073,1.995,.824],[0,-3.622,4.664,.72],[2.04,-1.74,.67,2.711]],
  [[0,-3.542,4.69,.958]],
  [[-.936,-1.71,2.281,.816],[.943,-.688,2.18,.434],[-1.813,-.63,.51,.436],[.27,-2.437,.675,.64],[0,-3.693,4.622,.53]],
  [[0,-2.241,1.95,.856]],
  [],[[0,-2.23,1.735,.816]],
  [[0,-1.606,3.45,.878]],
  [[0,-3.517,4.66,.814]],
  [[0,-1.821,3.882,.936],[0,-3.52,4.5,.985]],
  [],
  [[0,-1.405,1.474,.767],[0,-2.619,2.17,1.063]]
]
function layout(k:RoomKit,i:number){
  for(const [x,z,w,d] of blocks[i])k.block(x,z,w,d)
  k.block(0,-4.1,5,.33)
  k.block(0,stop+.086,5,.204)
  for(const s of [-1,1]){
    if(i===0)k.block(s*2.089,-2.02,.54,3.972)
    if(i===2){
      k.block(s*1.447,-1.697,1.83,.926)
      k.block(s*1.347,-.507,.787,.588)
    }
    if(i===4)k.block(s*1.58,-1.78,1.496,3.387)
    if(i===5)for(const z of [-.937,-2.602])k.block(s*1.298,z,2.058,.95)
    if(i===6){
      k.block(s*1.68,-1.845,1.14,3.527)
      k.block(s*.819,-3.38,.474,.36)
    }
    if(i===10)k.block(s*1.532,-2.033,1.61,3.142)
    if(i===11)k.block(s*1.428,-1,.916,.92)
  }
  if(i===8)for(let n=-1;n<=1;n++)k.block(n*1.474,-1.693,1.077,1.23)
  if(i===9)for(let n=-2;n<=2;n++)k.block(n*.774,-.83,.549,.577)
  if(![2,5,8,11].includes(i))k.block((i%2?-1:1)*1.8,-.45,.538,.568)
}

// The doorway and the outward camera use +Z as the storefront normal.
// The back of the shop is the same set seen from the other side of the glass.
function storefront(k:RoomKit,d:ShopDoor,paint:number){
  const f=k.carpentry,m=k.hardware
  const direction=Math.sign((d.sill[0]-d.center[0])*Math.cos(d.yaw)-(d.sill[1]-d.center[1])*Math.sin(d.yaw))||1
  const door=1.747*direction
  k.length=4.099;k.halfWidth=2.36
  const besideTable=direction>0&&[1,7].includes(d.slot%12)
  k.start={x:besideTable?.414:door*.583,y:1.549,z:1.574,yaw:besideTable?.106:direction*.288,tilt:-.122}
  const ground=k.finish(0xf3dac4,[2,5,7,8,9].includes(d.slot%12)?'tile':'floor',[3.4,1.864])
  k.box([0,-.039,1.351],[4.924,.076,2.194],ground,0)
  k.box([0,3.061,1.324],[4.88,.094,2.571],k.finish(0xffe9c9,'ash',[3.4,2]),0)
  k.box([door,.009,1.837],[1.12,.017,.818],k.finish(0x5c4639,'rug',[1.5,1]),.013)
  for(const z of [.834,1.724,2.41])f.box([0,2.96,z],[4.73,.122,.112],oak)
  for(const s of [-1,1]){
    k.box([s*2.436,1.52,1.307],[.162,3.258,2.54],k.finish(0xf4d5ad,'ash',[1.4,1.2]),0)
    f.box([s*2.339,.55,1.281],[.058,1.102,2.573],paint)
    for(const y of [.04,1.105,2.939])f.box([s*2.291,y,1.261],[.092,.063,2.583],oak)
    if(s!==direction){
      k.prop('fern',[s*1.882,.006,1.764],-.626*s,1.607)
      k.block(s*1.88,1.766,.611,.61)
    }
    pendant(k,1.29*s,2.583,1.237,paint,.757)
  }
  for(const x of [-2.337,-1.194,0,1.194,2.337])f.box([x,1.335,stop],[.083,2.706,.153],paint)
  f.box([0,2.782,stop],[4.734,.484,.24],paint)
  f.box([0,.182,stop],[4.734,.364,.174],paint)
  f.box([0,.394,stop],[4.733,.056,.261],oak)
  for(const y of [2.156,2.507])f.box([0,y,stop],[4.726,.099,.21],paint)
  for(const x of [door-.488,door+.488])f.box([x,1.09,stop-.038],[.052,2.135,.152],oak)
  f.box([door,1.06,stop-.045],[.955,.043,.135],oak)
  const pull=door-direction*.396
  m.rod([pull,.866,stop-.203],[pull,1.236,stop-.203],.018,brass,12)
  for(const y of [.88,1.222])m.rod([pull,y,stop-.203],[pull,y,stop],.014,brass,9)
  for(const s of [-1,1])f.rod([door,1.861,stop-.129],[door+s*.179,1.619,stop-.129],.003,black,4)
  f.box([door,1.545,stop-.139],[.396,.148,.014],black)
  k.decal([door,1.545,stop-.151],.378,.126,g=>{
    g.fillStyle='#eddcc4';g.fillRect(0,0,424,141);g.fillStyle='#854234'
    g.textAlign='center';g.font='bold 62px Georgia';g.fillText('PUSH',212,92)
  },[0,pi,0],k.static,424,141)
  k.mark('exit',[door,1.189,stop-.195],'Back outside',[])
  const label=shopTitle(d)
  const yaw=-direction*quarter
  const wall=direction*2.298
  f.box([wall,2.035,1.261],[.064,.838,1.747],oak)
  k.decal([wall-direction*.034,2.035,1.261],1.691,.777,g=>{
    g.fillStyle='#ffefce';g.fillRect(0,0,996,464)
    g.strokeStyle='#845134';g.lineWidth=5
    g.strokeRect(15,15,966,434);g.strokeRect(26,26,944,412)
    g.textAlign='center';g.font='bold 34px Georgia';g.fillStyle='#8c4938'
    g.fillText('S A N   F R A N C I S C O',498,136)
    g.font='italic bold 116px Georgia';g.fillStyle='#2c3934'
    g.fillText(label,498,273,867)
    g.fillStyle='#8c4938';g.font='31px Georgia';g.fillText('Thank you for stopping by',498,368)
  },[0,yaw,0],k.static,996,464)
  k.leak={x:door,z:stop,open:false}
}

function neighbor(k:RoomKit,id:number,x:number,z:number,angle:number,height=0,cook=false){
  const actor=makeFigure(id,cook)
  k.static.add(actor.root)
  actor.root.position.set(x,height,z)
  actor.root.rotation.y=angle
  k.setups.push(actor.ready)
  k.disposal.push(actor.dispose)
  k.shade([x,.004,z],.91,.74,.74)
  k.block(x,z,.51,.44)
  k.animation.push(t=>{
    if(height)actor.dine(t)
    else {
      const delta=Math.atan2(k.viewpoint.x-x,k.viewpoint.z-z)-angle
      actor.root.rotation.y=angle+.574*Math.atan2(Math.sin(delta),Math.cos(delta))+.054*Math.sin(t)
      actor.step(t,false)
    }
  })
}

// A kiosk is only the depth of a serving hatch. The player stays outside.
function walkUp(k:RoomKit,d:ShopDoor,paint:number,person:number){
  k.halfWidth=1.57
  k.length=3.55
  k.start={x:-.1,y:1.601,z:-.84,yaw:-.148,tilt:-.122}
  const f=k.carpentry,m=k.hardware
  const finish=k.finish(0xdda870,'ash',[3,1.6])
  const chalkboard=0x233633
  k.box([0,.964,-1.765],[3.15,.099,.882],finish,.015)
  k.box([0,.42,-1.84],[3.057,1.02,.586],paint,.009)
  k.box([0,1.376,-3.115],[3.143,2.76,.106],chalkboard,0)
  for(let i=-13;i<=13;i++)f.box([i*.115,.526,-1.527],[.018,.931,.019],oak)
  f.box([0,.916,-1.524],[3.117,.043,.049],brass)
  f.box([0,.428,-3.031],[3.035,.842,.113],paint)
  k.box([0,.82,-2.94],[3.108,.062,.47],finish,.005)
  k.box([0,-.049,-1.36],[8.55,.094,4.714],k.finish(0x9b8c77,'tile',[6,4]),0)
  k.box([0,2.409,-2.138],[3.148,.067,2.202],cream,0)
  for(let i=-5;i<=5;i++){
    const color=i%2?cream:paint
    f.box([i*.289,2.336,-1.434],[.289,.035,1.093],color)
    f.box([i*.289,2.229,-.891],[.289,.222,.026],color)
  }
  for(const side of [-1,1]){
    const x=side*1.515
    m.rod([x,.034,-1.652],[x,2.394,-1.652],.044,0x869493,10)
    f.box([x,1.236,-2.51],[.106,2.472,1.147],paint)
    pendant(k,side*.847,2.286,-1.964,paint,.566)
    for(let i=0;i<4;i++){
      const u=side*(.5+i*.115)
      const color=[0x445337,0x672b17,0x9e4d2c,0x51371a][i]
      k.porcelain.rod([u,.851,-2.861],[u,1.011,-2.861],.04,color,12,.037)
      k.porcelain.rod([u,1.011,-2.861],[u,1.081,-2.861],.037,color,12,.017)
      k.porcelain.rod([u,.891,-2.861],[u,.962,-2.861],.041,cream,12)
      m.rod([u,1.081,-2.861],[u,1.094,-2.861],.019,brass,12)
    }
  }
  const rows=counterActions(k.world,d.slot,d.listing).map(a=>[a.label,'$'+Math.abs(a.cost??0)])
  chalk(k,[-.911,1.624,-3.032],0,1.033,.92,'On the menu',rows)
  chalk(k,[.911,1.624,-3.032],0,1.033,.92,shopTitle(d),[['Order here','↓'],['Takeaway','✓'],['San Francisco','CA']],'#263333')
  for(let i=0;i<3;i++){
    const u=-.91+i*.139
    for(let j=0;j<9-i;j++){
      const y=1.014+j*.016
      k.porcelain.rod([u,y,-1.741],[u,y+.118,-1.741],.034,cream,14,.052)
      k.porcelain.rod([u,y+.116,-1.741],[u,y+.123,-1.741],.054,0xbc9374,14)
    }
  }
  k.box([.629,1.042,-1.82],[.343,.056,.241],black,.017)
  k.box([.629,1.166,-1.84],[.278,.197,.048],black,.024)
  k.decal([.629,1.17,-1.814],.244,.161,g=>{
    g.fillStyle='#283e3c';g.fillRect(0,0,360,240)
    g.fillStyle='#ffefb3';g.font='bold 42px sans-serif';g.textAlign='center'
    g.fillText('TAP TO PAY',180,93,320)
    g.strokeStyle='#c3ded3';g.lineWidth=7
    for(const r of [16,32,48]){g.beginPath();g.arc(180,190,r,pi*1.27,pi*1.73);g.stroke()}
  },[0,0,0],k.static,360,240)
  neighbor(k,person,.057,-2.476,-.11,0,true)
  k.serving=placeSetting(k,9)
  k.mark('order',[0,1.074,-1.53],'Order at the window',['@menu'],k.serving.eye)
}

export function shopInterior(k:RoomKit,d:ShopDoor){
  k.kind='shop'
  k.home=false
  k.shop=d
  const {slot}=d,i=slot%12
  const color=colorsByShop[i][Math.floor(slot/12)]
  const person=counterHost(slot)
  if(d.stall)return walkUp(k,d,color,person)
  furnishShop(k,i,true)
  layout(k,i)
  storefront(k,d,color)
  skyline(k)
  if(i===9){
    neighbor(k,person,.337,-2.638,-.14,0,true)
    neighbor(k,-4,-1.544,-.76,pi-.05,.331)
    k.prop('clock',[2.224,2.047,-1.57],-quarter,1.476)
    for(const x of [-.573,.509]){
      k.box([x,1.088,-2.014],[.132,.15,.128],0x999288,.028)
      k.carpentry.box([x,1.096,-1.946],[.035,.093,.006],black)
      k.carpentry.box([x+.018,1.099,-1.932],[.043,.106,.017],cream,[0,.53,0])
      for(let j=0;j<2;j++){
        const u=x+.171+j*.062
        k.porcelain.rod([u,1.014,-1.91],[u,1.09,-1.91],.024,j?0x483226:0xfff5d9,16,.019)
        k.hardware.oval([u,1.094,-1.91],[.021,.012,.021],0xc4b7a2)
      }
    }
  }else if(i===10){
    neighbor(k,-9,-.857,-2.621,-quarter,.04)
    neighbor(k,person,.27,-3.327,0,0,true)
  }else if(i===5)neighbor(k,-1,-2.043,-2.616,quarter,.035)
  else if(i===1)neighbor(k,person,-1.11,-2.895,.148)
  else if(i===3)neighbor(k,person,-1.032,-2.445,.23)
  else if(i===4||i===6)neighbor(k,person,-.14,-2.975,0)
  else if(i===7)neighbor(k,person,-.354,-2.623,.24,0,true)
  else if(i===8)neighbor(k,person,-.628,-2.497,.231)
  else if(i===2)neighbor(k,person,-1.036,-2.533,.132)
  if(hasMenu(slot)){
    k.serving=placeSetting(k,i)
    k.mark('order',serviceAt[i],labels[i],['@menu'],k.serving.eye)
  }else{
    const [x,y,z]=serviceAt[i]
    k.mark('order',serviceAt[i],labels[i],counterActions(k.world,slot,d.listing).map(a=>a.id),[x+.143,Math.min(1.498,y+.413),z+1.17])
  }
}

export function atShopLight(k:RoomKit,night:boolean){
  const {interior,window,fill,sun,scene}=k
  sun.position.set(-3.91,5.258,11.23)
  sun.intensity*=.81
  interior.position.set(-.39,2.53,-1.877)
  interior.color.setHex(0xffc78f)
  interior.intensity=night?21.71:14.61
  window.position.set(.58,2.38,1.326)
  window.intensity=night?9.37:12.61
  window.color.setHex(night?0xffd48c:0xffe2cd)
  fill.intensity=night?.84:1.296
  scene.environmentIntensity=night?.231:.327
}
