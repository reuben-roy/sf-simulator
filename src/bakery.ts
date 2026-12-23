import * as T from 'three'
import {RoomKit,pi,quarter,revolved,cup} from './room-kit'
import {Form,tau} from './workshop'
import {shop,pendant,chalk} from './retail'
import {till,bags,paperBag} from './shop-goods'
import {guests} from './guests'
import {seeded} from './terrain'
import {loafRack} from './crust'
import {patterns} from './bakebook'
import {fruitTray,showLoaf} from './bake-window'
import {type V} from './geometry'
import {bakeBench} from './bake-bench'

const walnut=0x683d22,iron=0x2c312e,paint=0x683b29,cream=0xf2e3bf,brass=0xba9055,silver=0xaba598
const tile=0x304843

function ovens(k:RoomKit){
  const m=k.hardware,f=k.carpentry,l=k.lightbulbs
  const brick=k.own(k.air.brick.clone())
  brick.repeat.set(2.87,1.271);brick.needsUpdate=true
  const warmBrick=k.own(new T.MeshStandardMaterial({map:brick,color:0xdb9f7d,roughness:.897}))
  k.box([-6.81,1.99,0],[.11,3.96,7.679],warmBrick,0)
  const x=-5.531
  k.block(x-.575,0,1.259,4.371)
  k.shade([x,.004,0],2.581,6.49,.826)
  const doors=new T.Group()
  k.static.add(doors)
  k.box([x-.561,1.132,0],[1.211,2.298,4.39],k.finish(0x686258),.077)
  m.box([x+.091,.186,0],[.121,.187,4.25],iron)
  for(const z of [-2.1,2.1]){
    m.box([x+.095,1.293,z],[.151,1.898,.17],silver)
    for(let j=0;j<3;j++){
      const y=.57+.625*j
      f.box([x+.173,y+.012,z],[.042,.287,.155],iron)
      l.box([x+.198,y+.087,z],[.014,.047,.097],0xd05a1b)
      m.rod([x+.177,y-.043,z],[x+.241,y-.043,z],.0439,brass,14)
      m.oval([x+.241,y-.043,z],[.009,.044,.044],0x443b34)
      f.box([x+.253,y-.021,z],[.006,.03,.007],cream)
    }
    m.rod([x-.424,2.19,z*.72],[x-.424,3.017,z*.72],.215,0x7c7a6c,25)
    m.line(23,t=>[x-.771+.347*Math.cos(t*quarter),3.019+.347*Math.sin(t*quarter),z*.72],.215,0x7c7a6c,18)
    m.rod([x-.764,3.364,z*.72],[-6.848,3.364,z*.72],.215,0x7c7a6c,22)
    for(const h of [2.413,2.934])m.rod([x-.424,h,z*.72],[x-.424,h+.059,z*.72],.229,iron,22)
  }
  const bread=loafRack(k,{cut:patterns.Cross,oblong:true,heat:1})
  for(const z of [-.971,.971])for(let j=0;j<3;j++){
    const y=.625+j*.623
    const warm=j!==1||z<0
    const rear=x-(warm?0:.101)
    k.box([rear+.073,y,z],[.142,.567,1.874],k.finish(0x302c25),.042)
    k.box([rear+.145,y,z],[.036,.477,1.79],k.finish(0xada599),.017)
    k.box([rear+.169,y,z],[.021,.351,1.617],0x211c18,.006)
    const glow=k.decal([rear+.183,y+.003,z],1.527,.253,g=>{
      const gradient=g.createLinearGradient(0,0,0,168)
      gradient.addColorStop(0,warm?'#a14a12':'#30231e')
      gradient.addColorStop(.294,warm?'#f7983e':'#55413c')
      gradient.addColorStop(1,warm?'#ffde72':'#483125')
      g.fillStyle=gradient;g.fillRect(0,0,768,168)
      for(let j=0;j<3;j++){g.fillStyle='#28180e2e';g.fillRect(0,j*54,768,3)}
    },[0,quarter,0],doors,768,168,true)
    glow.castShadow=false
    if(warm)for(let u=-2;u<=2;u++)bread.add(x+.239,y-.113,z+.298*u,quarter,.724)
    m.box([x+.291,y-.156,z],[.277,.074,1.742],iron)
    m.box([x+.285,y+.156,z],[.232,.068,1.694],0x504d43)
    for(const s of [-1,1]){
      m.box([x+.287,y,z+s*.805],[.24,.344,.091],iron)
      m.rod([x+.16,y+.202,z+s*.684],[x+.386,y+.244,z+s*.684],.019,silver,12)
    }
    m.rod([x+.393,y+.244,z-.733],[x+.393,y+.244,z+.733],.024,brass,15)
    f.rod([x+.393,y+.244,z-.533],[x+.393,y+.244,z+.533],.026,walnut,16)
  }
  bread.finish(doors)
  const glass=k.own(new T.MeshStandardMaterial({color:0x6b5246,roughness:.138,opacity:.31,transparent:true,depthWrite:false}))
  k.box([x+.462,1.235,0],[.006,1.908,3.72],glass,0).castShadow=false
  k.decal([-6.724,2.976,0],2.371,.901,g=>{
    g.fillStyle='#f6e5ba';g.textAlign='center'
    g.font='italic bold 164px Georgia';g.fillText('Early Bird',606,220)
    g.font='bold 60px Georgia';g.fillText('B  A  Y  V  I  E  W',606,335)
  },[0,quarter,0],k.static,1200,462)
  const light=new T.PointLight(0xffa74b,32,6.531)
  light.name='back-light'
  light.position.set(-4.381,2.295,.077)
  k.scene.add(light)
  k.animation.push(t=>{light.intensity=9+.263*Math.sin(t*4.1)+.64*Math.sin(t*3.819)})
  k.mark('decks',[x+.421,1.354,.915],'Open the ovens',['job0'],[x+1.461,1.447,.283],4.13)
}

function racks(k:RoomKit){
  const f=k.carpentry,m=k.hardware,r=seeded(6578)
  const racks=[loafRack(k,{cut:patterns.Ear,oblong:true,heat:2},11),loafRack(k,{cut:patterns.Wheat,oblong:false,heat:1},7)]
  for(const [x,z,index]of [[-4.773,2.929,1],[-5.474,-2.947,0],[-2.647,-3.224,1],[.75,3.381,0]]){
    const width=1.082,depth=.659
    k.block(x,z,width+.058,depth+.077)
    for(const s of [-1,1])for(const a of [-1,1]){
      const u=x+s*width*.5,d=z+a*depth*.5
      m.box([u,1.079,d],[.032,1.933,.034],silver)
      m.box([u,.106,d],[.041,.167,.036],silver)
      f.rod([u-.024,.063,d],[u+.024,.063,d],.061,iron,13)
      m.oval([u,.063,d],[.028,.047,.047],0x787878)
    }
    for(let j=0;j<9;j++){
      const y=.193+j*.218
      m.box([x,y,z],[1.084,.025,.669],j%2?silver:0x7f7e74)
      for(const a of [-1,1])m.box([x,y+.013,z+.339*a],[1.079,.045,.016],silver)
      if(r()<.29||x>0&&j<2)continue
      for(let a=-1;a<2;a++)for(let b=0;b<2;b++){
        if(r()<.147)continue
        racks[(index+j)%2].add(x+a*.345,y+.018,z+(b-.5)*.304,(r()-.5)*.359,.824+r()*.153)
      }
    }
    k.shade([x,.003,z],1.767,1.193,.741)
  }
  racks.forEach(p=>p.finish())
}

function butcherBlock(k:RoomKit,x:number,z:number,w:number,d:number,h:number){
  const m=k.hardware
  k.box([x,h-.05,z],[w,.1,d],k.finish(0xffcb83,'ash',[w*.66,d*.62]),.013)
  for(const i of [-1,1])for(const j of [-1,1]){
    const px=x+i*(w*.5-.084),pz=z+j*(d*.5-.084)
    m.rod([px,.019,pz],[px,h-.07,pz],.038,silver,10)
    m.rod([px,.002,pz],[px,.051,pz],.045,iron,10)
  }
  m.box([x,.278,z],[w-.078,.049,d-.085],0x807866)
  k.block(x,z,w,d)
  k.shade([x,.002,z],w*1.728,d*1.559,.631)
}
function bakehouse(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const x=-2.19,z=.067,h=.891
  butcherBlock(k,x,z,1.313,2.99,h)
  for(let j=0;j<3;j++){
    const a=z+(j-1)*.895
    f.box([x,.444,a],[.951,.28,.825],cream)
    f.box([x,.591,a],[.976,.058,.852],0x965732)
    f.box([x+.478,.458,a],[.019,.105,.346],0x334237)
    k.decal([x+.491,.453,a],.339,.077,g=>{
      g.fillStyle='#f8e3bd';g.font='bold 50px Georgia';g.textAlign='center'
      g.fillText(['RYE','BREAD FLOUR','SEMOLINA'][j],256,66,424)
    },[0,quarter,0],k.static,512,100)
  }
  k.prop('bowl',[x+.12,h,z+1.071],pi,1.348)
  k.prop('milk',[x-.254,h,z+.983],.74,1.171)
  cup(k,x-.28,h,z+.715)
  k.prop('board',[x+.077,h,z-.945],quarter,.975)
  k.prop('pastry',[x+.041,h+.035,z-.891],-.347,.85)
  k.box([x-.361,h+.019,z-.328],[.231,.034,.314],k.finish(0x943022,'cloth'),.016,.099)
  f.box([x-.366,h+.053,z-.341],[.23,.025,.302],0xffeaca,[0,.057,0])
  k.mark('club',[x+.193,h+.136,z+.953],'At the worktable',['@events'],[x+.812,1.486,z+.581],5.4)
  k.bench=bakeBench(k,x+.146,h,z+.019)
  const X=-.517,Z=-3.307
  butcherBlock(k,X,Z,2.477,.811,h)
  for(let i=0;i<10;i++){
    const j=i%5
    const a=X-.683+j*.312,b=Z
    f.box([a,.455+(i>=5?.298:0),b],[.281,.27,.317],i%2?0xc29562:0x92573a)
  }
  for(const a of [-1,1]){
    const u=a*.594+X
    f.box([u,1.258,Z],[.627,.704,.519],cream)
    f.box([u,1.608,Z],[.675,.064,.556],silver)
    f.box([u,1.646,Z+.051],[.336,.018,.376],iron)
    f.box([u,1.453,Z+.269],[.43,.09,.026],iron)
    for(let i=0;i<4;i++)m.rod([u+(i-1.5)*.089,1.45,Z+.256],[u+(i-1.5)*.089,1.45,Z+.318],.025,brass,11)
    m.box([u,1.166,Z+.173],[.528,.326,.181],0x535345)
    m.rod([u,1.127,Z+.269],[u,1.343,Z+.269],.125,0xbebfb7,21,.166)
    m.oval([u,1.13,Z+.274],[.123,.097,.11],0xbebfb7)
    f.oval([u,1.35,Z+.271],[.154,.014,.159],0x87643c)
    m.rod([u,1.334,Z+.28],[u,1.4,Z+.28],.027,iron)
    k.shade([u,h+.003,Z],.97,.893,.626)
  }
  chalk(k,[X,2.481,-3.687],0,2.22,.976,'Bread run',[['Potrero Hill',' 4.30'],['Fillmore',' 5.00'],['Haight St.',' 6.15']],'#44382d')
  k.mark('orders',[X,1.393,Z+.283],'The order board',['job1',...(k.world.lead===35?['item']:[])],[X,1.574,Z+1.452],4.19)
}

function stand(k:RoomKit,x:number,z:number,w:number,d:number,h=.941){
  const f=k.carpentry
  k.box([x,h-.036,z],[w,.072,d],k.finish(0xead38c,'stone',[w,d]),.013)
  k.box([x,h*.5-.024,z],[w-.064,h-.086,d-.063],k.finish(0x9c5938,'oak',[w,d]),.012)
  f.box([x,.076,z],[w-.024,.156,d-.019],0x352a21)
  for(const s of [-1,1]){
    f.box([x+s*(w*.5-.019),h-.103,z],[.025,.043,d-.019],brass)
    f.box([x,h-.103,z+s*(d*.5-.019)],[w-.022,.043,.025],brass)
    for(let i=-w*.5+.074;i<w*.5-.04;i+=.21)f.box([x+i,h*.458,z+s*(d*.5-.029)],[.011,h-.278,.021],walnut)
    for(let i=-d*.5+.093;i<d*.5-.051;i+=.191)f.box([x+s*(w*.5-.03),h*.5-.01,z+i],[.021,h-.278,.014],walnut)
  }
  k.shade([x,.002,z],w*1.639,d*1.772,.71)
  k.block(x,z,w,d)
}

function sales(k:RoomKit){
  const f=k.carpentry,m=k.hardware,l=k.lightbulbs,r=seeded(784)
  const baking=loafRack(k,{oblong:false,heat:0,cut:patterns.Cross},110)
  const x=2.814,z=1.875,h=.934
  stand(k,x,z,3.056,.856,h)
  till(k,3.847,h,z,pi)
  const frame=k.own(new T.MeshStandardMaterial({color:0xb6d2c6,metalness:.11,roughness:.13,transparent:true,opacity:.138,depthWrite:false}))
  for(let j=0;j<2;j++){
    const y=h+.326*j
    const mid=2.355
    f.box([mid,y+.021,z],[2.09,.038,.741],walnut)
    for(let i=-2;i<3;i++){
      const a=mid+i*.404,u=z-.062
      f.box([a,y+.048,u],[.381,.026,.599],0xc77837)
      f.box([a,y+.065,u],[.361,.009,.573],0xffe7b7)
      if(j===0){
        baking.add(a,y+.071,u-.137,.217*r(),.91)
        baking.add(a,y+.071,u+.121,1.103*r(),.83)
      }else if(i===0||i===-2||i===2){
        k.prop('cake',[a,y+.07,u],r()*tau,1.18)
      }else for(let j=0;j<3;j++)k.prop('pastry',[a,y+.07,u-.161+.154*j],-.263*r(),1.296)
    }
    l.box([mid,y+.302,z-.315],[2.024,.014,.029],0xffce8e)
  }
  baking.finish()
  f.box([2.356,h+.67,z],[2.122,.056,.786],0x643922)
  for(const s of [-1,1])for(const a of [-1,1]){
    m.box([2.356+s*1.038,h+.332,z+a*.373],[.034,.684,.047],brass)
    m.box([2.356,h+.62,z+a*.374],[2.104,.059,.031],brass)
  }
  k.box([2.355,h+.34,z-.373],[2.082,.671,.007],frame,0).castShadow=false
  for(const side of [-1,1])k.box([2.356+side*1.034,h+.345,z],[.007,.634,.736],frame,0).castShadow=false
  k.prop('plant',[1.512,h+.699,z-.056],0,1.529)
  for(let j=0;j<2;j++)paperBag(f,2.889+.225*j,h+.704,z+.063,.182,.238,.126)
  k.mark('case',[2.349,1.312,z-.371],'Coffee & pastry',['street:coffee','eat'],[2.373,1.438,z-1.17],3.98)
  k.mark('till',[3.847,h+.256,z-.102],'The till',['job1'],[3.563,1.513,z-1.102],3.773)
  stand(k,.844,1.897,.856,2.713,h)
  fruitTray(k,.953,h,.939)
  bags(f,.894,h,2.287,r,9)
  paperBag(f,.624,h,2.195)
  k.prop('plant',[.711,h,2.839],1.52,1.93)
  k.prop('clock',[.189,2.58,3.603],pi,1.793)
  const shelf=loafRack(k,{cut:patterns.Ear,oblong:true,heat:2})
  for(let i=0;i<3;i++){
    const y=.643+i*.39
    f.box([2.871,y,3.495],[3.022,.051,.541],walnut)
    for(let j=-3;j<=3;j++){
      const a=2.87+j*.405
      shelf.add(a,y+.069,3.468,.243*(r()-.5),1.17)
    }
  }
  shelf.finish()
  chalk(k,[2.873,2.429,3.684],pi,2.763,1.29,'Early Bird',[['Coffee & a roll','$4'],['Egg sandwich','$9'],['Shape a loaf','Free']],'#35302c')
  for(const side of [-1,1]){
    f.box([6.456,.623,side*2.23],[.656,.097,2.698],walnut)
    k.block(6.457,side*2.23,.659,2.741)
    for(const i of [-1,1])f.box([6.429,.318,side*2.23+i*1.328],[.634,.648,.044],walnut)
    k.prop('plant',[6.399,.672,side*3.263],r(),1.923)
  }
  showLoaf(k,6.459,.672,-1.471)
  const table=loafRack(k,{oblong:false,heat:1,cut:patterns.Diamond})
  for(let i=0;i<5;i++){
    table.add(6.407,.676,1.158+i*.38,r(),1.104)
    if(i>1)table.add(6.38,.676,-1.167-i*.36,r(),1.128)
  }
  table.finish()
}

function breakfast(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const x=3.119,z=-2.352
  const brick=k.own(k.air.brick.clone())
  brick.repeat.set(3.242,1);brick.needsUpdate=true
  const facade=k.own(new T.MeshStandardMaterial({map:brick,color:0xffccb1,roughness:.831}))
  k.box([.082,2.564,-3.717],[13.435,2.502,.041],facade,0)
  k.box([x,.311,-3.33],[4.695,.608,.744],tile,.057)
  k.box([x,.974,-3.57],[4.689,.991,.269],k.finish(0x32635a,'cloth',[2.44,.63]),.063).rotation.x=-.059
  k.box([x,.507,-3.211],[4.688,.155,.681],k.finish(0x366051,'cloth',[2.34,.44]),.066)
  k.block(x,-3.298,4.711,.829)
  for(let j=-12;j<=12;j++){
    f.oval([x+j*.178,1.071,-3.422],[.014,.013,.011],brass)
    f.oval([x+j*.178,.762,-3.405],[.014,.014,.012],brass)
  }
  for(const j of [-1,0,1]){
    const a=x+j*1.572
    k.box([a,.784,z],[1.016,.082,.844],k.finish(0xe7b476,'ash'),.021,.0)
    m.rod([a,.023,z],[a,.754,z],.062,iron,16)
    m.rod([a,.003,z],[a,.037,z],.273,iron,24,.214)
    f.box([a,.726,z],[.511,.091,.532],walnut)
    k.shade([a,.002,z],1.722,1.632,.716)
    k.block(a,z,1.01,.86)
    k.prop('plant',[a+.299,.826,z],2.71,.877)
    cup(k,a-.208,.828,z-.176,0xfff7d3,2.14)
    k.prop('pastry',[a+.034,.846,z+.144],-.371,.871)
    revolved(k.porcelain,a,.831,z+.111,[[0,0],[.116,0],[.143,.019],[.144,.023],[.116,.007],[0,.009]],cream,22)
    k.prop('chair',[a,.006,z+.842],-.073*j,.978)
    k.block(a,z+.842,.477,.573)
    pendant(k,a,2.263,z,paint,.92)
  }
  k.decal([3.095,2.413,-3.683],3.98,1.11,g=>{
    g.fillStyle='#fff4d4';g.font='italic bold 236px Georgia';g.textAlign='center'
    g.fillText('Early Bird',780,256,1457)
    g.font='bold 77px Georgia';g.fillText('B R E A D   &   C O F F E E',780,381,1325)
  },[0,0,0],k.static,1560,462)
  k.mark('seat',[3.087,1.048,z],'Coffee break',['street:seat','street:paper'],[2.769,1.29,z+.82],3.525)
}

export function bakery(k:RoomKit){
  shop(k,{id:'bread',depth:6.932,width:3.811,height:3.876,trim:walnut,wall:0xffeacd,floor:'tile',wainscot:tile})
  k.start={x:5.651,y:1.572,z:.091,yaw:1.549,tilt:-.066}
  ovens(k)
  racks(k)
  bakehouse(k)
  sales(k)
  breakfast(k)
  for(const x of [2.136,3.729])pendant(k,x,2.536,1.782,0xa37238,1.2)
  for(const s of [-1,1])pendant(k,-2.257,2.464,s*.988,iron,1.237)
  guests(k,[
    {at:[-3.63,0,-1.095],reserve:[8],occupant:-2,yaw:1.526,footprint:[.289,.278],job:'counter'},
    {at:[2.883,0,2.789],occupant:-5,yaw:pi+.265,footprint:[.263,.269],job:'counter'},
    {at:[-.797,0,1.768],reserve:[35],yaw:-.453,footprint:[.299,.289]},
    {at:[1.566,.033,-3.137],sitting:true,yaw:.123,occupant:-4},
    {at:[3.105,.033,-3.137],sitting:true,yaw:-.072,reserve:[11]},
    {at:[4.65,.033,-3.137],sitting:true,yaw:-.068},
    {at:[3.868,0,.868],yaw:.17,footprint:[.264,.273]},
  ])
}
