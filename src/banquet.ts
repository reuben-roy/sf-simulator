import * as T from 'three'
import {RoomKit,pi,quarter} from './room-kit'
import {burst,doors,lastSong} from './saturday'
import {shop,pendant,chalk} from './retail'
import {weddingCake,weddingTable,garland} from './wedding-table'
import {guests} from './guests'
import {fridge} from './kitchen'
import {drape,festoon} from './stagecraft'
import {hotline} from './hotline'
import {burstPipe} from './burst-pipe'
import {bucket} from './blooms'
import {seeded} from './terrain'

const cream=0xffebce,leaf=0x384f46,umber=0x744937,pimento=0xa24131,brass=0xcdad6d
function line(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const steel=k.finish(0xb1b5b0,undefined,[1,1],.446)
  steel.metalness=.671
  const h=k.ceiling
  // Tiled scullery and a working counter looking from the kitchen onto the floor.
  const tile=k.finish(0xc8dfd1,'splash',[4.124,2.3])
  k.box([-8.537,1.324,0],[.092,2.647,10.566],tile)
  for(let i=0;i<4;i++){
    const a=i*1.018-3.742
    k.prop('range',[-7.953,.01,a],quarter,[1.857,1.022,1.31])
  }
  k.box([-7.991,2.179,-2.167],[1.046,.441,4.443],steel,.049)
  for(let j=0;j<3;j++){
    const z=-3.671+j*1.455
    k.box([-8.157,2.872,z],[.49,1.131,.588],steel,.023)
    for(let i=0;i<19;i++)f.box([-7.459,2.232,z+(i-9)*.071],[.018,.113,.028],0x30312d)
    k.lightbulbs.box([-7.566,1.949,z],[.076,.021,1.195],0xffdaab)
  }
  k.box([-8.011,.452,2.523],[.897,.88,4.794],steel,.024)
  k.box([-7.921,.907,2.523],[1.059,.061,4.79],steel,.019)
  for(let a=0;a<6;a++){
    const z=.572+a*.772
    f.box([-7.534,.489,z],[.04,.734,.744],0x82867f)
    m.rod([-7.494,.771,z-.194],[-7.494,.771,z+.194],.017,0xc5c7be,10)
    if(a%2){
      k.prop('board',[-7.862,.941,z],quarter,1.249)
      k.prop('lemon',[-7.874,.987,z],a,1.445)
    }else k.prop('bowl',[-7.853,.94,z],a,1.27)
  }
  for(let i=0;i<2;i++){
    const y=1.481+i*.465
    k.box([-8.249,y,2.289],[.525,.042,4.236],steel,.019)
    for(let j=0;j<6;j++){
      const z=.543+j*.69
      for(let a=0;a<4+(j+i)%4;a++)k.porcelain.rod([-8.185,y+.024+a*.023,z],[-8.185,y+.056+a*.023,z],.102,cream,20,.139)
    }
  }
  k.block(-8.048,0,1.125,10.637)
  fridge(k,-6.511,-4.904)
  k.block(-6.522,-4.858,1.012,.942)
  for(const s of [-1,1]){
    k.box([-4.149,1.631,s*4.342],[.213,3.272,1.898],k.finish(cream,'ash',[.23,2.81]),0)
    f.box([-4.149,1.659,s*3.311],[.299,3.318,.199],leaf)
    f.box([-4.149,3.273,s*2.604],[.217,.176,5.342],leaf)
    k.block(-4.149,s*4.328,.263,2.133)
    k.partitions.push({x:-4.15,z1:s*4.328-1.05,z2:s*4.328+1.05})
    k.box([-4.149,(h+3.297)/2,s*2.667],[.206,h-3.297,5.41],0xb59669,0)
  }
  for(const z of [-1.477,-.002,1.477])pendant(k,-4.131,2.404,z,0x374742)
  k.prop('shelf',[-6.413,0,4.972],quarter,1.425)
  k.block(-6.442,4.984,1.739,.687)
  chalk(k,[-4.011,1.671,-4.296],quarter,1.432,1.484,'Menú de Luz',[
    ['Mole poblano','40'],['Calabaza','40'],['Pan dulce','80'],['Agua de jamaica','8 L']
  ])
  chalk(k,[-4.015,1.706,4.296],quarter,1.428,1.37,'Elena & Rosario',[
    ['Dinner','6 pm'],['First dance','7 pm'],['Grandmothers’ toast','8 pm']
  ],'#78352b')
  const lamp=new T.PointLight(0xffdfbc,19,8.6)
  lamp.name='back-light';lamp.position.set(-5.11,2.649,-.03);k.scene.add(lamp)
}
export function banquet(k:RoomKit){
  const ready=k.world.now>=burst&&k.world.now<doors
  const wet=k.world.now>=burst&&k.world.now<lastSong
  shop(k,{id:'banquet',depth:8.58,width:5.324,height:4.214,trim:leaf,wall:0xe8c794,floor:'tile',wainscot:0x8b573a})
  const f=k.carpentry,z=k.length,r=seeded(1245)
  for(const side of [-1,1]){
    const s=side*z
    for(let j=0;j<4;j++){
      const x=-2.09+3.026*j
      k.box([x,1.974,s-.15*side],[.21,3.948,.21],k.finish(umber,'oak',[.544,2.609]),.025)
      f.box([x,1.209,s-.152*side],[.255,.096,.254],brass)
      for(const y of [3.69,3.781,3.857])f.box([x,y,s-.174*side],[.407,.071,.363],umber)
      drape(k,[x,.159,s-.314*side],1.014,3.645,side===1?pi:0,j%2?-1:1,pimento)
      k.block(x,s-.234*side,.555,.448)
      if(j<3){
        garland(k,[x,3.796,s-.43*side],[x+3.026,3.798,s-.43*side],.801,.161)
        f.rod([x,3.777,s-.258*side],[x+3.026,3.777,s-.258*side],.034,brass)
        const a=x+1.513
        drape(k,[a,.262,s-.133*side],2.918,3.468,side===1?pi:0,0,0xf2cc9d)
      }
    }
    for(const j of [0,1])bucket(f,r,[7.831,0,side*(1.318+j*.581)],j?0xcc5731:0xf8bd61,[0x84523b,.528],1.326)
    k.prop('fern',[7.608,0,side*4.183],.439,1.54)
    k.block(7.694,side*4.159,.78,.78)
    for(let i=0;i<3;i++){
      const x=-1.073+i*3.121
      weddingTable(k,x,side*3.013,6,1+i+(side>0?3:0))
      pendant(k,x,3.374,side*3.013,leaf,1.259)
    }
    for(const x of [-3.613,.848,5.309]){
      festoon(k,[x,3.835,s*.931],[x+1.715,3.491,.106],.55,.317)
      festoon(k,[x+1.715,3.491,.106],[x+4.462,3.835,s*.931],.57,.315)
    }
    garland(k,[8.211,3.816,.02],[8.126,3.372,s*.904],.642,.111)
  }
  const y=3.151
  k.decal([8.296,y,0],4.028,.759,g=>{
    g.fillStyle='#8c3527';g.fillRect(0,0,1500,280)
    g.strokeStyle='#ffa97d';g.lineWidth=6;g.strokeRect(13,13,1474,254)
    g.fillStyle='#fff0d5';g.textAlign='center';g.font='italic 156px Georgia'
    g.fillText('Elena & Rosario',750,190)
  },[0,-quarter,0],k.static,1500,280)
  line(k)
  if(!wet||ready)weddingCake(k,-2.831,-2.134,[-3.329,1.427,-.707])
  else{
    k.prop('round',[-2.834,0,-2.129],0,.857)
    k.block(-2.834,-2.129,1.117,1.117)
    k.prop('bowl',[-2.83,.86,-2.133])
    k.exhibit('cake-trace',[-2.832,.955,-2.129],'A little icing',[-3.329,1.427,-.707],{label:'The cake is gone',text:()=> 'Two people held the doors. Two more balanced the tray. The top tier made it out in its own box.'})
  }
  burstPipe(k,-.998,-.391,wet)
  k.trays=hotline(k,ready&&k.world.wedding?.trays===undefined,wet&&!ready)
  k.start={x:-5.681,y:1.617,z:.851,yaw:-1.321,tilt:-.156}
  guests(k,[
    {at:[-2.557,0,-1.228],yaw:-1.155,reserve:[41],prop:'photo',footprint:[.37,.38]},
    {at:[-2.259,0,1.342],yaw:-2.061,reserve:[22],prop:'phone',footprint:[.417,.377]},
    {at:[-5.321,0,-1.286],yaw:.868,reserve:[23],job:'counter',prop:'phone',footprint:[.411,.38]},
    {at:[1.945,0,.994],yaw:-1.793,reserve:[18],footprint:[.378,.392]},
    {at:[2.826,0,-.751],yaw:-1.275,footprint:[.38,.37]},
    {at:[-5.586,0,3.269],yaw:2.659,footprint:[.399,.376]},
    {at:[6.229,0,.871],yaw:-1.774,footprint:[.363,.379]}
  ])
}
