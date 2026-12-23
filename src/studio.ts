import {studioPrint} from './studio-print'
import * as T from 'three'
import {RoomKit,pi,quarter,revolved} from './room-kit'
import {guests,type Seat} from './guests'
import {seeded} from './terrain'
import {shop,pendant,chalk} from './retail'
import {practicePiece,kiln,glazeBar,locker,studentWheel,dryingRack} from './studio-tools'

const timber=0x794426,white=0xffefd2,celadon=0x426c61,teal=0x254947,iron=0x272b2b
const gold=0xbd8944,terra=0xb44628,blue=0x253954
function rafters(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const ceiling=k.ceiling
  for(let i=-2;i<=2;i++){
    const x=3.153*i
    const y=ceiling-1.079
    f.box([x,y,0],[.229,.146,2*k.length],timber)
    f.box([x,ceiling-.208,0],[.158,.186,2*k.length],0x734b2e)
    for(const s of [-1,1]){
      f.box([x,y*.5,s*6.526],[.232,y,.232],timber)
      m.box([x,.681,s*6.526],[.279,1.362,.291],teal)
      for(const d of [-1,1]){
        m.box([x+d*.125,ceiling-.611,s*6.499],[.05,1.107,.317],iron)
        for(let j=0;j<4;j++)m.rod([x+d*.164,y+.086+j*.227,s*6.487],[x+d*.131,y+.086+j*.227,s*6.487],.021,gold,7)
      }
      for(let j=0;j<4;j++){
        const a=s*j*1.612
        f.rod([x,y,a],[x,ceiling-.19,a+s*1.61],.079,timber,4)
        m.rod([x,y-.071,a],[x,ceiling,a],.019,iron,6)
        m.box([x,y,a],[.269,.158,.118],iron)
      }
    }
    for(const u of [-4.868,-1.882,1.882,4.868]){
      if(i%2===0&&i!==0)continue
      pendant(k,x,2.912,u,u>0?teal:terra,1.388)
    }
  }
  for(const z of [-5.275,-2.722,2.722,5.275]){
    m.rod([-7.24,3.421,z],[7.24,3.421,z],.048,0x655f53,10)
    f.rod([-7.24,3.552,z+.165],[7.24,3.552,z+.165],.031,terra,8)
    for(let n=-4;n<=4;n++)m.rod([n*1.573,3.391,z],[n*1.573,4.582,z],.012,grey,7)
  }
  const skylight=k.own(new T.MeshBasicMaterial({color:0xe7f2ee}))
  for(let j=-2;j<=2;j++){
    const x=3.153*j+1.57
    if(x>6.5)continue
    for(const z of [-2.763,2.763]){
      const panel=k.box([x,k.ceiling-.043,z],[2.577,.042,4.784],skylight,0)
      panel.castShadow=false
      for(const d of [-1,0,1])m.box([x+d*1.273,k.ceiling-.09,z],[.078,.112,4.866],teal)
      for(let i=-3;i<=3;i++)m.box([x,k.ceiling-.093,z+i*.793],[2.601,.095,.063],teal)
    }
  }
}
const grey=0x756f63
function blockPrint(k:RoomKit,x:number,y:number,z:number,size:number,turn:number,index:number){
  const w=size*.738
  k.box([x,y,z],[w+.067,size+.067,.091],k.finish(timber,'ash',[1,1]),.006,turn)
  k.decal([x+.052*Math.sin(turn),y,z+.052*Math.cos(turn)],w,size,g=>{
    studioPrint(g,index)
  },[0,turn,0],k.static,810,1100)
}

function bench(k:RoomKit,x:number,z:number,width:number,clay:boolean){
  const m=k.hardware,f=k.carpentry
  const h=.832
  k.box([x,h-.042,z],[width,.084,1.16],k.finish(0xdeb481,'ash',[width*.921,1.03]),.011)
  for(const t of [-1,1]){
    for(const s of [-1,1]){
      const u=x+t*(width*.5-.138),v=z+s*.496
      m.box([u,.392,v],[.091,.753,.091],teal)
      f.box([u,.049,v],[.112,.098,.112],iron)
      f.box([u,.64,v],[.113,.188,.112],timber)
      m.rod([u,.147,v],[u, .467,z-s*.489],.015,teal,7)
    }
    m.box([x,.699,z+t*.486],[width-.143,.094,.083],teal)
    m.box([x,.151,z+t*.486],[width-.177,.087,.079],teal)
  }
  k.box([x,.206,z],[width-.37,.041,.903],k.finish(0x915533,'oak',[3,.892]),.006)
  const n=Math.round(width/.523)
  for(let i=0;i<n;i++){
    const u=x+(i-(n-1)*.5)*.491
    f.box([u,.411,z+.04],[.411,.347,.677],i%2?0x997553:0xc8a27b)
    f.box([u,.407,z+.377],[.148,.072,.019],white)
    f.box([u,.577,z+.056],[.437,.043,.698],i%2?0xb28d67:0xc1a883)
  }
  k.block(x,z,width,1.161)
  k.shade([x,.002,z],width*1.42,2.478,.9)
  if(clay){
    for(let i=-1;i<=1;i++){
      const u=x+i*1.31
      k.box([u,h+.019,z],[.953,.038,.786],k.finish(0xc79259,'oak',[.89,.996]),.007,.071*Math.cos(i))
      const r=seeded(1124+i)
      for(let j=0;j<6;j++){
        const v=u+(j%3-1)*.269,d=z+(j<3?-.151:.161)
        practicePiece(k,v,h+.04,d,r()*.044+.073,Math.floor(r()*51),i===1?0xad6949:undefined)
        k.shade([v,h+.043,d],.37,.33,.504)
      }
    }
    for(let i=-2;i<=2;i++){
      const u=x+i*.913
      k.prop('stool',[u,0,z-.929],.051,.962)
      k.block(u,z-.929,.43,.42)
    }
  }else{
    k.prop('laptop',[x+.771,h,z-.103],.126,.991)
    k.prop('task',[x-1.176,h,z+.328],.711,.91)
    k.prop('books',[x+1.127,h,z+.211],.321,1.246)
    k.prop('board',[x-.411,h,z+.102],.121,1.29)
    for(let i=0;i<4;i++){
      const x0=x-.682+.112*i
      f.box([x0,h+.113,z+.061],[.094,.142,.228],i%2?teal:terra)
      m.rod([x0,h+.293,z+.122],[x0,h+.149,z+.122],.008,gold)
      m.rod([x0,h+.292,z+.12],[x0+.152,h+.311,z+.103],.007,grey,8)
    }
    for(let n=0;n<5;n++){
      const u=x+.119+n*.077
      m.rod([u,h+.006,z-.148],[u-.063,h+.006,z+.139],.006,grey,7)
      f.rod([u-.033,h+.011,z+.01],[u-.063,h+.011,z+.139],.012,n%2?gold:terra,9)
    }
    k.mark('prototype',[x-.456,1.081,z-.083],'At the workbench',['localworkshop'],[x-.584,1.493,z-1.04],4.18)
  }
}
export function studio(k:RoomKit){
  const width=6.734,depth=7.239
  shop(k,{id:'workshop',depth,width,height:4.896,trim:teal,wainscot:celadon,floor:'stone',wall:0xeadcca})
  k.start={x:6.012,y:1.541,z:-.062,yaw:1.678,tilt:-.075}
  const f=k.carpentry
  rafters(k)
  dryingRack(k,2.794,6.267,true)
  dryingRack(k,-1.033,6.267,false)
  for(let j=0;j<4;j++)locker(k,-3.153-.606*j,6.217,j)
  glazeBar(k,1.588,3.426)
  for(let i=0;i<3;i++)studentWheel(k,3.598-i*2.013,1.691,i===0)
  bench(k,1.999,-2.619,4.681,true)
  bench(k,-3.471,-2.631,3.516,false)
  for(const z of [2.061,3.933])kiln(k,-6.183,z,z<3)
  for(let j=-1;j<=1;j++)blockPrint(k,-7.075,2.512,-1.031+j*1.98,2.243,quarter,j+1)
  for(let n=0;n<3;n++){
    const x=-4.48+n*4.211
    for(const s of [-1,1])f.box([x+s*1.682,1.996,-6.582],[.111,4.011,.212],timber)
    if(n===1)chalk(k,[x,2.647,-6.496],0,3.081,1.891,'The clay room',[
      ['Drop in & throw','$6'],['Visitors welcome','daily'],['Pick up after','9 am'],['Open workbench','free']
    ],'#1b3833')
    else blockPrint(k,x,2.543,-6.432,2.059,0,2-n)
    k.box([x,.621,-6.234],[3.493,1.198,.749],k.finish(timber,'oak',[2.761,1]),.014)
    k.box([x,1.235,-6.214],[3.593,.061,.867],k.finish(0xe2cb9d,'stone',[2.741,1]),.014)
    k.block(x,-6.219,3.62,.868)
    for(let i=-2;i<=2;i++){
      const u=x+i*.664
      f.box([u,.633,-5.854],[.651,1.047,.041],celadon)
      k.hardware.box([u,.958,-5.821],[.153,.029,.056],gold)
      practicePiece(k,u,1.274,-6.173,.126+Math.abs(Math.sin(i*7))*.086,i+6+n)
    }
  }
  for(const s of [-1,1]){
    const z=s*3.937
    k.box([6.729,.724,z],[.818,.095,4.523],k.finish(0xd0aa7a,'oak',[.746,4.52]),.012)
    for(const u of [-2,0,2]){
      f.box([6.716,.341,z+u],[.61,.679,.112],timber)
      practicePiece(k,6.652,.773,z+u,.186,u+6)
      if(u!==0)pendant(k,6.357,2.476,z+u,terra,.951)
    }
    for(let j=-3;j<=3;j++){
      if(!j)continue
      practicePiece(k,6.616,.775,z+j*.481,.117,j+4)
    }
    k.block(6.716,z,.867,4.532)
    k.prop('fern',[5.812,.007,5.709*s],.705*s,2.14)
    k.block(5.812,5.709*s,.745,.787)
  }
  k.prop('bush',[-5.415,.002,.611],-.267,1.417)
  k.block(-5.415,.611,.552,.54)
  k.prop('plant',[.411,1.267,-6.142],.504,1.572)
  k.prop('bush',[4.902,.002,3.793],1.16,1.451)
  k.block(4.902,3.793,.48,.52)
  k.prop('clock',[-6.979,3.751,.213],quarter,1.982)
  k.prop('bush',[-6.382,.005,-4.488],.544,2.062)
  k.block(-6.382,-4.488,.673,.691)
  k.prop('plant',[4.792,.002,-5.201],.66,1.713)
  const seats:Seat[]=[
    {at:[1.586,0,1.04],yaw:.011,sitting:true,occupant:-8},
    {at:[-.425,0,1.041],yaw:.041,sitting:true,occupant:-5},
    {at:[2.914,0,-3.543],yaw:.077,sitting:true,occupant:-3},
    {at:[1.086,0,-3.543],yaw:-.12,sitting:true,occupant:-4},
    {at:[-3.897,0,-1.688],yaw:pi-.07,footprint:[.38,.306],job:'counter',occupant:-2},
    {at:[-1.683,0,2.646],yaw:1.054,footprint:[.374,.354],occupant:-7},
    {at:[.369,0,5.196],yaw:-.354,footprint:[.413,.344]},
  ]
  guests(k,seats)
  const warm=new T.PointLight(0xffbd8d,13,8.353)
  warm.position.set(-4.457,3.033,.928);warm.name='back-light';k.scene.add(warm)
}
