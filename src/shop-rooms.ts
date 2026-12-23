import * as T from 'three'
import {RoomKit,pi,quarter,cup} from './room-kit'
import {seeded} from './terrain'
import {Form,tau} from './workshop'
import {bucket} from './blooms'
import {backlist,bookstall} from './bookstall'
import {till,dryStore} from './shop-goods'
import {chalk,pendant} from './retail'
import {kitchen,menuFor} from './neighborhood-counter'
import {espresso} from './espresso'

const dark=0x34261f,oak=0x965837,cream=0xffeac7,brass=0xc59558,iron=0x272829,
teal=0x215853,red=0xb83e30,milk=0xf0eddb,slate=0x324663,steel=0xbbc3bf
const accent=[teal,red,0x508f99,0x81402d,0x386648,0xb04c32,0x324459,0x913c2a,0x24465b,0xb65123,0x77292c,0x5d694c]
const colors=[0x8c4337,0xe5d5b0,0x162735,0xcc914d,0x524d46,0x95a8a9,0x384442,0xc36b5f,0x712b1a,0xf3d8bc]
const blooms=[0xdf9525,0xec6334,0xd23726,0xf4d336,0xd8bad1,0xf7ecb3]
function shopColor(k:RoomKit,i:number){
  const d=k.shop
  if(!d?.listing||i!==9)return
  const kind=kitchen(d.slot,d.listing)
  return kind==='taqueria'?0x126b64:kind==='pizzeria'?0x9c3423:kind==='diner'?0x194d66:[0x6a3024,0x226051,0x31435d,0xa14232][Math.floor(d.slot/12)]
}
function room(k:RoomKit,i:number){
  const f=k.carpentry,m=k.hardware,c=shopColor(k,i)??accent[i],r=seeded(92+i)
  const wall=[0xebc190,0xffdfaa,0xb4dbdf,0xc48e70,0xe8e1c3,0xe6bd8f,0x80523d,0xffddc4,0xb7c9c4,0xffe49e,0x976149,0xe3caa5][i]
  const plaster=k.own(k.air.plaster.clone())
  plaster.repeat.set(1.76,1.42);plaster.needsUpdate=true
  const paint=k.own(new T.MeshStandardMaterial({map:plaster,color:wall}))
  k.box([0,1.52,-4.089],[4.97,3.21,.162],paint,0)
  for(const s of [-1,1]){
    k.box([2.436*s,1.521,-1.987],[.162,3.255,4.1],paint,0)
    f.box([2.33*s,.563,-2],[.06,1.126,4],c)
    f.box([2.281*s,1.126,-2],[.067,.075,4],oak)
    for(let n=0;n<36;n++)f.box([2.291*s,.563,-n*.112],[.021,1.084,.012],dark)
    for(const h of [.042,2.92,2.965]){
      f.box([2.33*s,h,-2],[.116,.088,4.1],dark)
      f.box([s*1.17,h,-3.962],[2.34,.114,.117],dark)
    }
  }
  k.box([0,-.038,-1.975],[4.9,.076,4.46],k.finish(0xf7d7b6,[2,5,7,8,9].includes(i)?'tile':'floor',[3.4,3.5]),0)
  k.ceiling=3.012
  k.box([0,3.061,-1.96],[4.9,.094,4.17],k.finish(0xffe9c9,'ash',[3.4,3]),0)
  f.box([0,.581,-3.962],[4.76,1.162,.098],c)
  f.box([0,1.18,-3.914],[4.751,.078,.089],oak)
  for(let n=0;n<5;n++)f.box([0,2.96,-.064-n*.89],[4.73,.122,.112],dark)
  for(const s of [-1,1])for(const d of [0,1]){
    const x=s*(i===10?.918:1.28),z=-.721-d*2.093,h=2.348+r()*.15
    if(i===2||i===8){
      for(const t of [-1,1])m.rod([x+t*.425,2.72,z],[x+t*.425,2.99,z],.007,iron)
      f.box([x,2.711,z],[1.217,.061,.188],milk)
      k.lightbulbs.box([x,2.671,z],[1.188,.025,.161],0xffefd6)
    }else if(i===5||i===10){
      f.rod([x,h,z],[x,3,z],.007,iron,7)
      k.lightbulbs.oval([x,h,z],[.199,.279,.199],i===5?0xc5412b:0xfeae66)
      for(let q=-5;q<=5;q++){
        const y=q*.043,a=.201*Math.sqrt(1-y*y/.077841)
        f.line(18,t=>[x+a*Math.cos(t*tau),h+y,z+a*Math.sin(t*tau)],.0046,red)
      }
      for(const y of [-.257,.257])f.rod([x,h+y-.016,z],[x,h+y+.016,z],.094,iron)
    }else pendant(k,x,h,z,c,.914)
  }
  const x=1.8
  if(i!==2&&i!==5&&i!==8&&i!==11)k.prop('fern',[(i%2?-1:1)*x,0,-.437],r()*5,1.11)
  k.shade([0,.002,-3.863],6,1.3,.771)
  for(const s of [-1,1])k.shade([s*2.223,.002,-1.98],1.236,6,.823)
}

function notice(k:RoomKit,x:number,y:number,z:number,w:number,h:number,name:string,tone:string,tint='#ffdfab',yaw=0){
  k.decal([x,y,z],w,h,c=>{
    c.fillStyle=tone;c.fillRect(0,0,800,190)
    c.textAlign='center';c.fillStyle=c.strokeStyle=tint
    c.lineWidth=4;c.strokeRect(8,8,784,174)
    c.font='bold 109px Georgia';c.fillText(name,400,133,715)
  },[0,yaw,0],k.static,800,190)
}
function counter(k:RoomKit,x:number,z:number,w:number,tone:number,h=1){
  const f=k.carpentry
  k.box([x,h/2,z],[w,h,.752],k.finish(tone,'oak',[w,1]),.023)
  k.box([x,h-.022,z],[w+.046,.061,.814],k.finish(0xf8d8b4,'stone',[w,.842]),.014)
  for(let i=0;i<Math.floor(w/.159);i++)f.box([x-w/2+.104+i*.159,h*.514,z+.376],[.032,h*.843,.02],tone)
  for(const y of [.054,h-.114])f.box([x,y,z+.371],[w+.01,.043,.072],dark)
  k.shade([x,.003,z],w*1.477,1.949,.796)
}

function bookshop(k:RoomKit){
  const r=seeded(86)
  bookstall(k,.019,-3.71)
  for(const s of [-1,1]){
    const f=new Form(),p=new T.Group()
    p.rotation.y=-s*quarter;p.position.set(2.11*s,0,-2.042)
    k.static.add(p)
    f.box([0,1.184,-.173],[3.7,2.358,.059],dark)
    for(const x of [-1.8,-.612,.591,1.8])f.box([x,1.16,0],[.064,2.338,.356],oak)
    for(let j=0;j<7;j++){
      const h=.071+j*.365
      f.box([0,h,0],[3.711,.043,.374],oak)
      if(j<6)backlist(f,-1.748,h+.024,.022,3.489,r()*37623)
    }
    k.mesh(f,k.bare,p)
    k.prop('bush',[s*1.614,.004,-3.369],r()*4,1.228)
  }
  k.prop('table',[-.18,0,-1.092],.056,.977)
  for(let j=0;j<6;j++){
    const x=-.983+j*.315
    k.prop(j===2?'lamp':'books',[x,.771,-1.037],j===2?.627:-quarter,1.09)
    for(let a=0;a<j%3+1;a++)k.carpentry.box([x,.797+a*.047,-.741],[.173,.044,.23],colors[Math.floor(r()*10)],[0,r()*.231,0])
  }
  notice(k,0,2.391,-3.95,2.439,.357,'NEW FICTION','#143932')
}

function groceries(k:RoomKit){
  dryStore(k,0,-3.63,4.094,0,54)
  dryStore(k,1.978,-1.731,2.692,-quarter,183)
  counter(k,-1.16,-2.073,1.995,teal);till(k,-1.49,1.014,-2.131,-pi+.27)
  notice(k,-1.021,2.337,-3.949,1.942,.341,'PANTRY','#8a3327')
  k.prop('clock',[.91,2.237,-3.817],0,1.423)
  const r=seeded(307),f=k.carpentry
  for(const side of [-1,1])for(let j=0;j<3;j++){
    const x=side*.817+(j-1)*.617,z=-.512
    f.box([x,.352,z],[.597,.693,.738],oak)
    for(let i=0;i<5;i++)f.box([x,.142*i+.134,z+.375],[.614,.106,.024],i%2?0x8b5536:0xcd8653)
    f.box([x,.781,z],[.584,.123,.708],dark)
    f.box([x,.689,z+.391],[.269,.143,.026],cream)
    for(let a=0;a<5;a++)for(let b=0;b<5;b++){
      const h=.864+(4-b)*.036
      const u=x+(a-2)*.112+r()*.012,v=z+(b-2)*.136
      const color=(side>0?[0x7da43a,0xde9223,0xb4291d]:[0xdba833,0x4d7734,0x974526])[j]
      f.oval([u,h,v],[.059,.065,.06],color)
      if(b%2)f.oval([u+.012,h+.063,v],[.021,.005,.013],0x2b6222)
    }
  }
}


function washer(k:RoomKit,x:number,y:number,z:number){
  const f=k.carpentry,m=k.hardware
  k.box([x,y+.553,z],[.873,1.1,.749],milk,.036)
  f.box([x,y+.933,z+.377],[.849,.181,.025],teal)
  m.box([x+.168,y+.929,z+.395],[.181,.112,.016],steel)
  f.box([x-.181,y+.945,z+.396],[.211,.067,.015],iron)
  for(let j=0;j<3;j++)k.lightbulbs.oval([x-.241+j*.023,y+.945,z+.405],[.007,.011,.005],j===2?0x98ee8b:0xefc079)
  for(const side of [-1,1])m.rod([x+.061*side,y+.934,z+.39],[x+.061*side,y+.934,z+.421],.034,steel,12)
  m.rod([x,y+.468,z+.371],[x,y+.468,z+.449],.346,steel,36)
  f.rod([x,y+.468,z+.446],[x,y+.468,z+.484],.289,0x16232d,42)
  k.porcelain.oval([x,y+.469,z+.463],[.262,.262,.042],0x32434a)
  m.box([x+.309,y+.481,z+.48],[.073,.119,.062],iron)
}
function wash(k:RoomKit){
  const f=k.carpentry
  for(let i=-2;i<=2;i++)for(let j=0;j<2;j++)washer(k,i*.899,1.117*j,-3.592)
  notice(k,0,2.541,-3.956,3.126,.38,'WASH   •   DRY   •   FOLD','#215c66','#ffffed')
  for(const s of [-1,1]){
    for(let j=0;j<2;j++)washer(k,s*(1.005+.898*j),0,-1.708)
    f.box([s*1.44,1.118,-1.689],[1.842,.059,.811],0x6c9e9c)
    for(let i=0;i<5;i++)k.box([s*1.645,1.175+i*.057,-1.785],[.563,.061,.431],i%2?cream:0x91c4c2,.03)
    f.rod([s*1.331,.214,-.507],[s*1.331,.274,-.507],.256,teal)
    for(const z of [-.294,-.705])for(const x of [-.244,.244]){
      k.hardware.rod([s*1.334+x,.088,z],[s*1.334+x,.416,z],.021,steel)
      f.oval([s*1.334+x,.067,z],[.062,.063,.041],iron)
    }
    for(let j=0;j<8;j++)k.hardware.box([s*1.334,.409+j*.046,-.501],[.743,.014,.542],steel)
    k.box([s*1.334,.72,-.501],[.624,.221,.425],k.finish(s>0?0xab6453:0x876a55,'cloth'),.087)
  }
}

function shoes(k:RoomKit){
  const f=k.carpentry
  const r=seeded(741)
  const add=(x:number,y:number,z:number,c:number)=>{
    const shoe=new Form()
    shoe.oval([.009,.031,0],[.196,.033,.093],cream)
    shoe.oval([.038,.064,0],[.168,.041,.083],c)
    shoe.oval([-.071,.084,0],[.106,.075,.084],c)
    shoe.oval([-.103,.139,0],[.059,.025,.056],iron)
    for(let n=0;n<5;n++)shoe.rod([.061-.014*n,.105+.009*n,.048],[.061-.014*n,.105+.009*n,-.048],.006,cream)
    for(const side of [-1,1])shoe.line(12,t=>[.033-.155*t,.068+.045*t*t,.08*side],.007,cream)
    const a=k.mesh(shoe)
    a.position.set(x,y,z);a.rotation.y=.4-r()*.571
  }
  const shelf=(x:number,z:number,n:number,base:number,h:number,rows:number)=>{
    const w=n*.513
    for(const s of [-1,1])f.box([x+s*w*.5,base+h*rows*.5,z],[.052,h*rows+.064,.398],dark)
    for(let j=0;j<rows;j++){
      const y=base+j*h
      f.box([x,y,z],[w,.047,.41],oak)
      for(let i=0;i<n;i++)add(x+(i-(n-1)/2)*.517,y+.024,z,colors[Math.floor(r()*10)])
    }
  }
  shelf(0,-3.724,8,.151,.362,6)
  notice(k,.096,2.584,-3.894,2.764,.375,'SHOE REPAIR','#4c2119')
  k.prop('chair',[.303,.008,-2.407],-.517,1.173)
  counter(k,-.936,-1.711,2.284,0x704330)
  till(k,-1.456,1.02,-1.731,pi+.337)
  k.prop('task',[-.095,1.02,-1.772],-.515,.643)
  shelf(.943,-.683,4,.171,.378,4)
  for(let j=0;j<3;j++)f.box([-1.823,.09+j*.168,-.647],[.466,.164,.336],j%2===0?0xaa6c3e:cream)
}
function florist(k:RoomKit){
  const r=seeded(5365),f=k.carpentry
  for(const s of [-1,1]){
    const p=s*1.416
    k.prop('fern',[p,.007,-3.236],.728,1.943)
    k.prop('bush',[p-s*.618,.004,-3.191],.215,1.576)
    for(let j=0;j<4;j++){
      const x=p+.16*s,z=-.432-j*.594,h=.036+j*.339
      f.box([x,h/2,z],[1.488,h,.583],0x825538)
      f.box([x,h,z],[1.494,.053,.604],0xaa7743)
      for(let i=-1;i<=1;i++)bucket(f,r,[x+i*.473,h+.012,z],blooms[Math.floor(r()*6)],j%2?0x7c6352:0x708484,.916+r()*.26)
    }
    f.rod([s*1.928,2.99,-.682],[s*1.928,1.945,-.682],.007,dark)
    k.prop('bush',[s*1.928,1.868,-.682],-.122,.981)
  }
  counter(k,0,-2.241,1.949,teal)
  k.prop('milk',[.262,1.014,-2.24],.516,1.326)
  bucket(f,r,[-.406,1.017,-2.247],blooms[1],cream,1.072)
  notice(k,0,2.021,-3.969,1.661,.529,'FLOWERS','#1d402f')
}
function tea(k:RoomKit,live=false){
  const f=k.carpentry,m=k.hardware,r=seeded(8721)
  for(let i=0;i<4;i++){
    const x=(i-1.5)*1.127
    k.box([x,1.779,-3.872],[.89,1.368,.072],dark)
    k.decal([x,1.779,-3.821],.822,1.297,g=>{
      g.fillStyle='#eac991';g.fillRect(0,0,399,646)
      g.fillStyle='#7c281a'
      g.beginPath();g.arc(190,215,126,0,tau);g.fill()
      for(let j=0;j<4;j++){
        g.fillStyle=['#30483c','#875934','#172e22','#4e5d41'][j]
        g.beginPath();g.moveTo(0,630);g.lineTo(0,301+j*80)
        for(let n=0;n<8;n++)g.lineTo(n*60,327+j*79-r()*153)
        g.lineTo(401,643);g.fill()
      }
      g.fillStyle='#ffdb9d';g.font='bold 68px serif';g.textAlign='center';g.fillText(['春','夏','秋','冬'][i],198,576)
    },[0,0,0],k.static,398,641)
  }
  for(const s of [-1,1]){
    for(const z of [-2.602,-.937]){
      const x=s*1.289
      k.prop('round',[x,0,z],.312,.844)
      for(const q of [-1,1]){
        k.prop('chair',[x+q*.752,0,z],-q*quarter+r()*.207,.934)
        cup(k,x+q*.391,.853,z,cream,1.342)
      }
      if(!live||s<0||z< -2)k.prop('kettle',[x,.846,z],r()*pi,.773)
    }
    f.box([s*2.257,1.504,-2.057],[.073,2.42,3.744],0x943920)
    for(let n=0;n<21;n++)m.box([s*2.196,1.45,-3.764+.178*n],[.032,2.117,.028],brass)
  }
}


const exhibits=[bookshop,groceries,wash,shoes,florist,tea,vinyl,bakeshop,salon,diner,noodles,vintage]
function vinyl(k:RoomKit){
  const f=k.carpentry,r=seeded(48)
  for(let i=0;i<12;i++){
    const w=.583,x=(i%6-2.5)*.694,y=1.363+Math.floor(i/6)*.671
    f.box([x,y,-3.879],[w+.059,w+.059,.047],iron)
    k.decal([x,y,-3.849],w,w,g=>{
      const title=['Long Weekend','Body Heat','SUNDOWN','Presidio','HEAR ME','Ruth','MINT','BIRD','Late Set','Birdsong','Loop','Machinery'][i]
      const a='#'+colors[(i+3)%10].toString(16),b=i%2?'#ffdead':'#221a17'
      g.fillStyle=a;g.fillRect(0,0,272,272)
      for(let n=0;n<6;n++){
        g.fillStyle=n%2?a:b
        g.beginPath();g.arc(136,151,116-n*19,.083*i,pi*1.914);g.fill()
      }
      g.fillStyle=a;g.fillRect(0,0,272,48)
      g.fillStyle=b;g.font='bold 38px Georgia';g.textAlign='center';g.fillText(title,136,40,248)
    },[0,0,0],k.static,272,272)
  }
  notice(k,.13,2.636,-3.984,2.886,.269,'SOUL   /   JAZZ   /   ROCK','#321c1a')
  for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const z=-.574-j*.867,x=s*1.68
      counter(k,x,z,1.047,dark,.792)
      for(let d=-1;d<=1;d++){
        const u=x+.339*d
        for(let n=0;n<26;n++)f.box([u,.913,z+.312-.023*n],[.314,.308,.021],colors[Math.floor(r()*10)],[-.156+.14*r(),0,0])
        f.box([u,1.075,z-.079],[.169,.087,.021],cream)
        for(let n=0;n<6;n++)f.box([u-.051+.017*n,1.081,z-.068],[.011,.031,.004],iron)
      }
    }
    const x=s*.819
    f.box([x,.439,-3.38],[.47,.877,.333],iron)
    for(const y of [.286,.652]){
      f.rod([x,y,-3.297],[x,y,-3.181],.176,steel,24)
      f.rod([x,y,-3.163],[x,y,-3.178],.133,dark,24)
      f.oval([x,y,-3.16],[.068,.067,.041],iron)
    }
  }
  counter(k,0,-2.231,1.725,oak)
  for(const x of [-.42,.42]){
    k.box([x,1.061,-2.201],[.671,.096,.536],steel)
    f.rod([x-.051,1.103,-2.191],[x-.051,1.142,-2.191],.201,iron,36)
    f.rod([x-.051,1.142,-2.191],[x-.051,1.153,-2.191],.066,red,24)
    k.hardware.rod([x+.156,1.194,-2.362],[x+.131,1.158,-2.064],.017,brass)
  }
  k.prop('task',[.615,1.036,-2.527],.316,.948)
}
function bakeshop(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const pane=k.own(new T.MeshPhysicalMaterial({transparent:true,color:0xceecdb,roughness:.2,opacity:.127,depthWrite:false,metalness:.3}))
  chalk(k,[.164,1.859,-3.871],0,2.081,1.371,'From the oven',[['Morning bun','$4'],['Seed loaf','$8'],['Baguette','$5']])
  for(const s of [-1,1]){
    k.box([1.767*s,1.163,-3.662],[.978,2.329,.613],oak,.017)
    for(let n=0;n<5;n++){
      f.box([1.767*s,.306+n*.39,-3.28],[.89,.361,.14],dark)
      f.box([1.767*s,.143+n*.39,-3.162],[.929,.033,.411],0xd7aa68)
      for(let i=-1;i<=1;i++)f.oval([1.767*s+i*.285,.252+n*.39,-3.111],[.106,.103,.344],i===0?0xbf7034:0xe8b35e,[-.264,.077*i,0])
    }
    const x=s*.871
    counter(k,x,-1.601,1.713,0x93432b,.567)
    k.box([x,1.085,-1.602],[1.719,1.04,.823],pane,.036)
    for(const p of [-1,1])for(const t of [-1,1])m.box([x+.833*p,1.082,-1.6+.386*t],[.037,1.081,.036],brass)
    for(let j=0;j<4;j++){
      const y=.589+j*.327
      f.box([x,y,-1.601],[1.717,.051,.829],j===3?oak:cream)
      m.box([x,y,-1.179],[1.698,.062,.022],brass)
      if(j===3)continue
      for(let n=0;n<5;n++){
        const xx=x+(n-2)*.299
        if(s>0&&j===1)k.prop('cake',[xx,y+.031,-1.539],-.24,1.026)
        else for(const a of [-1,1])k.prop('pastry',[xx,y+.034,-1.607+.181*a],n*.38-.179,.99)
        f.box([xx,y+.079,-1.258],[.191,.092,.011],cream,[-.246,0,0])
      }
    }
  }
  k.prop('milk',[1.32,1.603,-1.461],.17,1.083)
  k.prop('bush',[-1.336,1.61,-1.628],.045,.711)
}
function salon(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  for(let i=-1;i<=1;i++){
    const x=i*1.474
    k.box([x,1.636,-3.851],[1.248,1.926,.094],dark,.056)
    k.box([x,1.627,-3.786],[1.099,1.816,.069],k.finish(0x60757a,undefined,[1,1],.092),.03)
    for(const s of [-1,1])for(let n=0;n<6;n++)k.lightbulbs.oval([x+.553*s,1.301+n*.229,-3.699],[.049,.054,.054],cream)
    k.box([x,.964,-3.527],[1.426,.072,.593],k.finish(0x672c1b,'oak'),.014)
    for(const dir of [-1,1])k.prop('milk',[x+.465*dir,1.002,-3.498],1.28,.699)
    const z=-1.686
    m.rod([x,.018,z],[x,.089,z],.408,steel,32,.338)
    m.rod([x,.03,z],[x,.622,z],.141,steel,19)
    for(const s of [-1,1]){
      for(const q of [-1,1])m.rod([x+.373*s,.574,z+.188*q],[x+.373*s,.914,z+.188*q],.028,steel,10)
      k.box([x+.373*s,.903,z],[.089,.095,.616],dark,.039)
    }
    k.box([x,.651,z],[.712,.189,.718],red,.088)
    k.box([x,1.071,z-.352],[.733,.764,.179],red,.087)
    m.box([x,1.4,z-.352],[.083,.389,.065],steel)
    k.box([x,1.523,z-.34],[.392,.185,.207],red,.084)
    m.rod([x,.59,z],[x,.21,z+.573],.039,steel)
    f.box([x,.217,z+.641],[.564,.058,.29],iron)
    k.shade([x,.004,z],1.417,1.737,.813)
  }
  const x=-1.992,z=-.502
  for(const y of [.78,2.068])m.rod([x,y,z],[x,y+.124,z],.173,steel,22)
  for(let j=0;j<16;j++){
    const a=j/16
    f.grid(5,28,(u,v)=>[x+Math.sin((u/16+a+v*.934)*tau)*.14,.895+v*1.18,z+Math.cos((u/16+a+v*.934)*tau)*.14],j%4===0?red:j%4===2?slate:cream)
  }
  k.lightbulbs.oval([x,2.274,z],[.174,.167,.174],cream)
}


function diner(k:RoomKit,live=false){
  const f=k.carpentry,m=k.hardware
  const upholstery=shopColor(k,9)??red
  const kind=k.shop&&kitchen(k.shop.slot,k.shop.listing)
  const title=kind==='pizzeria'?'By the slice':kind==='taqueria'?'Taquería':kind==='diner'?'From the grill':'Hot sandwiches'
  const items=menuFor(9,k.shop?.listing).slice(0,2).map(([label,price])=>[label,String(price)])
  k.box([0,.459,-3.484],[4.284,.918,.88],upholstery)
  k.box([0,.932,-3.484],[4.354,.067,.941],k.finish(0xece4d4,'stone'),.024)
  espresso(k,-.095,.968,-3.502)
  for(const s of [-1,1]){
    chalk(k,[s*1.083,2.047,-3.876],0,1.595,.843,s>0?title:'Coffee counter',s>0?items:[['Coffee','3'],['Tea','2']])
    k.prop('cake',[s*1.705,.969,-3.369],.372,1.327)
  }
  counter(k,0,-1.807,3.79,upholstery)
  m.rod([-1.872,.265,-1.204],[1.872,.265,-1.204],.039,steel,16)
  for(let j=-2;j<=2;j++){
    const x=j*.774
    m.rod([x,.012,-.83],[x,.129,-.83],.296,steel,28,.124)
    m.rod([x,.084,-.83],[x,.724,-.83],.061,steel,18)
    m.rod([x,.692,-.83],[x,.718,-.83],.263,steel,28)
    f.oval([x,.771,-.83],[.268,.088,.268],upholstery)
    if(live&&!j)continue
    cup(k,x+.207,1.015,-1.671,cream)
    k.shade([x,0,-.83],1.021,.942,.787)
    if(j%2)k.prop('bowl',[x-.086,1.016,-1.617],.618)
    else k.prop('milk',[x-.048,1.016,-1.86],-.728,.884)
  }
}
function noodles(k:RoomKit,live=false){
  const f=k.carpentry,m=k.hardware
  k.box([0,1.627,-3.805],[3.11,2.548,.013],0x261b18)
  notice(k,0,2.525,-3.759,2.685,.537,'NOODLE BAR','#831816')
  for(let i=-2;i<=2;i++){
    const x=i*.628
    f.box([x,1.808,-3.733],[.605,.866,.044],0x2d3946)
    k.decal([x,1.841,-3.702],.542,.534,c=>{
      c.beginPath();c.lineWidth=9;c.strokeStyle=c.fillStyle='#fcdfb9'
      c.arc(166,166,148,0,tau);c.stroke();c.textAlign='center';c.font='bold 176px serif';c.fillText(['手','打','ち','蕎','麦'][i+2],166,224)
    },[0,0,0],k.static,332,332)
  }
  for(const s of [-1,1]){
    for(let j=0;j<3;j++){
      const z=-.929-j*1.112
      f.box([s*1.746,.39,z],[1.117,.744,.847],oak)
      m.box([s*1.754,.769,z],[1.204,.027,.909],brass)
      if(!live||s<0||j!==0)k.prop('bowl',[s*1.484,.79,z],.533)
      for(const d of [-1,1])f.rod([s*1.383,.877,z+d*.018],[s*1.683,.891,z+d*.018],.007,red)
      k.prop('chair',[s*.906,0,z],s*quarter,.901)
      k.prop('kettle',[s*1.954,.784,z-.096],.127,.749)
      k.shade([s*1.633,.003,z],2.155,1.819,.684)
    }
    for(let n=0;n<22;n++)f.box([s*2.253,1.226,-n*.182],[.034,2.378,.073],dark)
  }
}
function vintage(k:RoomKit){
  const f=k.carpentry,r=seeded(96)
  k.prop('settee',[.017,.006,-2.604],.059,1.17)
  const wall=0x5f3220
  for(let j=-2;j<=2;j++){
    const x=j*.755
    const h=.946+r()*.59
    f.box([x,2.108,-3.782],[.708,h,.038],brass)
    f.box([x,2.108,-3.753],[.658,h-.053,.031],wall)
    k.decal([x,2.108,-3.725],.585,h-.136,c=>{
      c.fillStyle='#ebd5a9';c.fillRect(0,0,301,519)
      for(let n=0;n<7;n++){
        c.beginPath();c.fillStyle='#'+colors[Math.floor(r()*10)].toString(16)
        c.arc(143+r()*113,92+n*74,r()*125+34,0,tau);c.fill()
      }
    },[0,0,0],k.static,302,519)
  }
  for(const s of [-1,1]){
    k.prop('lamp',[s*1.897,.002,-2.911],-s*.52,1.796)
    k.prop('easy',[s*1.417,.004,-.981],-.946*s,1.067)
    k.prop('cushion',[s*.861,.461,-2.354],.211*s,.92)
  }
  k.prop('coffee',[-.093,.003,-1.408],-.031,.909)
  k.prop('plant',[.156,.48,-1.356],-.391,1.682)
  k.prop('books',[-.374,.48,-1.431],-1.192,1.147)
  k.box([0,.012,-1.537],[3.664,.023,2.215],k.finish(0xefd8b5,'rug',[1,1]),0)
}

// The exterior photographs and the walk-in scenes share their furniture.
export const displayCount=exhibits.length
export function furnishShop(k:RoomKit,i:number,live=false){
  room(k,i)
  if(i===5)tea(k,live)
  else if(i===10)noodles(k,live)
  else if(i===9)diner(k,live)
  else exhibits[i](k)
}
