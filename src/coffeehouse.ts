import * as T from 'three'
import {RoomKit,pi,quarter,cup,revolved} from './room-kit'
import {guests,type Seat} from './guests'
import {shop,pendant,chalk} from './retail'
import {coffeeBar} from './pour-bar'
import {bookstall} from './bookstall'
import {espresso,espressoShelf} from './espresso'
import {tau} from './workshop'
import {bouquet} from './blooms'
import {seeded} from './terrain'
import {handbills} from './handbills'
import {vapor} from './teahouse'

const dark=0x482719,oak=0x754326,brass=0xc59956,teal=0x285148,rose=0xb85336,cream=0xf9ead4,iron=0x302e29
function millwork(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const walnut=k.finish(oak,'oak',[3.1,1.23]),top=k.finish(0xffebcb,'stone',[4.9,1.311],.396)
  const x=-.317,z=1.889,h=1.008,w=7.624
  k.box([x,.473,z],[w-.07,.946,.799],walnut,.027)
  k.box([x,h-.039,z],[w+.139,.078,.914],top,.026)
  k.shade([x,.001,z],w*1.437,2.14,.812)
  k.block(x,z,w+.143,.921)
  f.box([x,.517,z-.417],[w,.767,.07],teal)
  for(let i=0;i<89;i++){
    const u=x-w*.5+i*(w-.06)/88
    f.box([u,.512,z-.452],[.031,.811,.021],0x356254)
  }
  for(const y of [.109,.877,.927]){
    f.box([x,y,z-.456],[w,.074,.069],dark)
    m.box([x,y+.03,z-.495],[w,.01,.008],brass)
  }
  m.rod([x-w*.5,.193,z-.652],[x+w*.5,.193,z-.652],.022,brass,14)
  for(let n=0;n<7;n++){
    const u=x-3.69+n*1.222
    m.rod([u,.193,z-.652],[u,.04,z-.491],.017,brass,11)
  }
  k.box([x,.477,4.024],[w,.952,.722],walnut,.008)
  k.box([x,.947,4.024],[w+.112,.053,.739],top,.013)
  k.block(x,4.024,w,.736)
  const glaze=[0x326354,0x316658,0x366c5c,0x326757]
  for(let j=0;j<19;j++)for(let i=0;i<31;i++){
    f.box([x+(i-15)*.249,.862+j*.13,4.312],[.244,.126,.036],glaze[(i*57+j*63+i*j)%4])
  }
  for(const s of [-1,1]){
    const u=x+s*2.653
    espressoShelf(k,u,1.39,4.079,2.119)
    espressoShelf(k,u,1.898,4.079,2.119)
    for(const v of [-.612,0,.612]){
      revolved(k.porcelain,u+v,.978,4.017,[[0,0],[.149,.003],[.178,.245],[.149,.34],[0,.348]],cream,24)
      m.rod([u+v,1.312,4.017],[u+v,1.351,4.017],.162,brass,19)
      f.oval([u+v,1.367,4.017],[.04,.036,.04],dark)
    }
    k.prop('bush',[u+1.113*s,.97,3.998],-.83,.868)
  }
  chalk(k,[x,2.342,4.179],pi,2.717,1.678,'Coffee Window',[
    ['Batch brew & roll','$4'],['Espresso','$3'],['Latte','$5'],['Friday readings','6 pm']
  ],'#1a2925')
  for(let i=0;i<8;i++){
    const u=x+(i-3.5)*.231
    f.box([u,1.149,4.03],[.185,.357,.179],i%2?cream:0xcd8e54)
    f.box([u,1.284,3.937],[.117,.022,.012],teal)
    f.box([u,1.061,3.937],[.092,.052,.008],rose)
    m.box([u,1.336,4.03],[.179,.019,.151],brass)
  }
  espresso(k,-1.614,h,z)
  for(const u of [-3.141,-1.589,.016,1.621,3.147])pendant(k,u,2.57,z-.18,0x9c4b2b,.987)
  const tint=k.own(new T.MeshPhysicalMaterial({color:0xdbebe6,roughness:.21,metalness:.42,opacity:.138,transparent:true,side:T.DoubleSide,depthWrite:false}))
  const counter=2.189
  k.box([counter,1.352,z],[1.652,.686,.722],tint,.029)
  k.box([counter,1.709,z],[1.718,.035,.764],walnut,.013)
  for(const d of [-1,1])for(const s of [-1,1])m.box([counter+d*.828,1.351,z+s*.345],[.024,.719,.023],brass)
  for(const y of [1.042,1.339]){
    k.box([counter,y,z],[1.689,.034,.701],top,.01)
    f.box([counter,y,z-.342],[1.701,.047,.056],dark)
    for(const d of [-.537,0,.537]){
      const a=counter+d
      k.prop('board',[a,y+.016,z-.069],.063,[1.023,.733,1.293])
      if(d===.537&&y>1.1)k.prop('cake',[a,y+.045,z-.068],.66,1.269)
      else for(let i=0;i<3;i++)k.prop('pastry',[a-.148+i*.147,y+.043,z-.033],-1.404+i*.211,1.156)
      f.box([a,y+.081,z-.277],[.214,.092,.012],cream)
      f.box([a,y+.082,z-.285],[.148,.014,.006],iron)
    }
  }
  k.prop('plant',[3.264,h,1.77],1.725,1.475)
  k.mark('treats',[counter,1.372,1.458],'At the pastry case',['street:coffee','eat'],[counter+.375,1.462,.546],3.95)
  k.mark('register',[-1.538,1.395,1.522],'At the counter',['street:coffee','street:paper'],[-.917,1.571,.38],4.352)
  k.prop('kettle',[-3.75,h,2.013],.81,1.136)
  for(let i=0;i<3;i++)cup(k,-3.831+i*.185,h,1.721,cream,.71)
}

function art(k:RoomKit,x:number,y:number,z:number,w:number,h:number,i:number,turn=0){
  const s=Math.sin(turn),c=Math.cos(turn)
  k.carpentry.box([x,y,z],[w+.106,h+.106,.062],dark,[0,turn,0])
  k.decal([x+s*.035,y,z+c*.035],w,h,g=>{
    const W=g.canvas.width,H=g.canvas.height,r=seeded(315768+i*52)
    const pale='#ffdead',sun='#dd4824',sea='#173b37'
    g.scale(W/840,H/1120);g.fillStyle=pale;g.fillRect(0,0,840,1120)
    g.fillStyle=[sun,sea,'#373326'][i%3];g.fillRect(46,46,748,1028)
    g.save();g.beginPath();g.rect(46,46,748,809);g.clip();g.fillStyle=i%3?sun:pale;g.beginPath();g.arc(391,389,262,0,tau);g.fill()
    g.translate(0,11);g.rotate(i%2?.09:-.11)
    for(let j=0;j<10;j++){
      g.fillStyle=[sea,'#bb5d2d',pale][j%3]
      g.beginPath();g.ellipse(74+j*73,652+137*Math.sin(j*.62+i),336,209,1.49,0,tau);g.fill()
    }
    g.fillStyle=sea;g.fillRect(37,704,940,188)
    for(let j=0;j<5;j++)for(let m=0;m<23;m++){
      g.fillStyle=pale
      g.fillRect(43+m*39+j*6,724+j*31+Math.sin(m*.37+j)*13,r()*35,7)
    }
    g.restore()
    g.textAlign='center';g.font='bold 88px Georgia';g.fillStyle=pale;g.fillText(['CASTRO','DUBOCE','NOE VALLEY'][i%3],420,971,679)
    g.font='bold 25px Georgia';g.fillText('H I L L    &    H A R B O R    P R E S S',420,1036)
    for(let j=0;j<25203;j++){
      g.fillStyle=j%2?'#48271b21':'#ffe0b425';g.fillRect(r()*840,r()*1120,1+r()*6,1+r()*3)
    }
  },[0,turn,0],k.static,630,840)
}

function twoTops(k:RoomKit){
  const f=k.carpentry,m=k.hardware
  const seats:Seat[]=[]
  const cloth=k.finish(0x325340,'cloth',[7,1])
  const padding=k.finish(0xb67144,'twill',[6,1.02])
  k.box([-2.538,.217,-3.861],[7.169,.434,.81],dark,.026)
  k.box([-2.538,.481,-3.804],[7.215,.144,.846],cloth,.056)
  k.box([-2.538,.797,-4.121],[7.233,.722,.237],cloth,.081)
  for(let j=0;j<36;j++)k.box([-5.961+j*.195,.817,-4.037],[.195,.676,.194],padding,.051)
  f.box([-2.538,1.191,-4.16],[7.332,.087,.418],dark)
  k.block(-2.538,-3.894,7.206,.926)
  const stone=k.finish(0xfee5c5,'stone',[1,.75],.453)
  for(let j=0;j<4;j++){
    const x=-5.24+j*1.756,z=-2.884
    art(k,x,2.234,-4.231,1.136,1.529,3-j)
    const a=k.own(new T.CylinderGeometry(.552,.55,.055,42))
    const table=new T.Mesh(a,stone)
    table.castShadow=table.receiveShadow=true
    table.position.set(x,.788,z)
    k.static.add(table)
    revolved(m,x,.012,z,[[0,0],[.27,0],[.276,.032],[.197,.051],[.052,.118],[.044,.672],[.203,.704],[.202,.756],[.548,.756],[.548,.775]],brass)
    k.block(x,z,.861,.883)
    k.block(x,z,.83,.892,pi*.25)
    k.shade([x,.001,z],1.89,1.689,.873)
    k.prop('chair',[x,.004,z+.862],(j-1)*.138,.952)
    k.block(x,z+.862,.479,.602)
    if(j===1){
      k.prop('laptop',[x,.817,z+.074],pi-.276,.83)
      k.prop('books',[x+.338,.819,z-.069],.566,.612)
    }else{
      k.prop('plant',[x-.375,.821,z],.46,.782)
      k.prop('board',[x,.818,z+.09],-.406,.784)
      k.prop('pastry',[x,.85,z+.033],-.266,.934)
    }
    cup(k,x-.093,.816,z-.293,j%2?cream:0x954325,-.25)
    cup(k,x+.267,.816,z+.227,cream,pi*.86)
    if(j===3||j===0)vapor(k,x+.267,.907,z+.227,.382)
    pendant(k,x,2.156,z,teal,1.092)
    seats.push({at:[x,.076,-3.753],sitting:true,yaw:.075,occupant:[-4,-3,undefined,-2][j]})
    seats.push({at:[x,-.004,z+.819],sitting:true,yaw:pi-.11,occupant:j===0?-7:undefined})
  }
  k.mark('read',[-1.459,.974,-2.742],'By the banquette',['street:seat','street:paper'],[-1.099,1.201,-2.135],3.76)
  return seats
}

export function coffeehouse(k:RoomKit){
  shop(k,{id:'cafe',depth:6.564,width:4.369,height:3.669,trim:dark,wall:0xffdbac,floor:'floor',wainscot:teal})
  k.start={x:5.492,y:1.559,z:-.065,yaw:1.464,tilt:-.071}
  millwork(k)
  k.counter=coffeeBar(k,.404,1.011,1.777)
  k.books=bookstall(k,2.556,-4.013)
  const seats=twoTops(k)
  k.prop('fern',[4.343,.012,-3.837],.836,1.507)
  k.block(4.343,-3.837,.683,.716)
  const f=k.carpentry
  const red=k.finish(0xad4627,'cloth',[1.562,1.33])
  k.box([-6.387,1.584,.776],[.241,3.227,4.184],red,.018)
  for(let j=0;j<36;j++){
    f.box([-6.237,1.615,-1.137+j*.113],[.101,3.21,.078],j%3?0x953f25:0x702c1a)
  }
  k.prop('clock',[-6.063,2.601,.808],quarter,1.339)
  k.prop('settee',[-5.672,0,.806],quarter,1.09)
  k.block(-5.669,.793,1.032,2.91)
  k.prop('coffee',[-4.573,0,.702],quarter,.795)
  k.block(-4.573,.702,.755,1.334)
  k.prop('plant',[-4.574,.427,.912],-.571,.977)
  cup(k,-4.583,.42,.425,0xf1b575)
  for(const s of [-1,1]){
    k.prop('fern',[-5.864,.005,.806+1.992*s],-.486,1.388)
    k.block(-5.864,.806+1.992*s,.572,.638)
    const z=s*2.742
    k.box([6.221,.894,z],[.598,.105,2.817],k.finish(0x966441,'ash',[1.58,2.413]),.012)
    k.block(6.221,z,.573,2.841)
    for(let j=0;j<3;j++){
      const u=z+(j-1)*.816
      k.prop('bar',[5.592,.017,u],quarter,1)
      k.block(5.592,u,.442,.447)
      cup(k,6.12,.953,u,cream,-1.29)
    }
    k.prop('plant',[6.254,.953,z+1.199],.731,.979)
    pendant(k,5.994,2.085,z,rose,.938)
  }
  const news=handbills()
  k.box([5.031,1.918,4.207],[2.219,1.371,.096],k.finish(0x623925,'oak',[1.41,1]),.021)
  k.carpentry.box([5.031,1.918,4.155],[2.093,1.245,.016],0xb57445)
  for(let i=0;i<8;i++)news.tack([2,1,7,0,6,5,3,4][i],[5.733-i%4*.468,1.632+Math.floor(i/4)*.561,4.102],i===5?.406:.376,pi,Math.sin(i*48)*.079)
  const flyers=news.mesh()
  k.static.add(flyers);k.own(flyers.geometry)
  const sheets=flyers.material as T.MeshLambertMaterial
  k.own(sheets);k.own(sheets.map!)
  k.exhibit('notices',[5.227,2.156,4.065],'Honey’s late show',[5.116,1.918,2.814],{
    label:'Two shows. One microphone.',
    text:w=>w.lead===42?'You tuck a fresh flyer over last month’s. Somebody has already written “front row” across the bottom.':'Honey is collecting bad date stories for a late show at Half Step in SoMa. The barista says the front row is a terrible place to hide.'
  })
  art(k,5.512,1.999,-4.275,1.028,1.436,2)
  k.prop('fern',[3.962,.009,3.899],2.265,1.374)
  k.block(3.962,3.899,.523,.49)
  k.prop('plant',[5.921,.947,1.522],1.13,1.346)
  k.decal([2.529,2.823,-4.281],2.467,.811,c=>{
    c.fillStyle='#25443a';c.textAlign='center';c.font='italic bold 147px Georgia';c.fillText('Friday at Six',717,226,1322)
    c.fillStyle='#893321';c.font='bold 57px Georgia';c.fillText('S H O R T   F I C T I O N    •    F R E E',717,331,1254)
  },[0,0,0],k.static,1434,472)
  const r=seeded(83932)
  revolved(k.porcelain,3.65,2.136,-4.06,[[0,0],[.119,0],[.154,.166],[.075,.299],[.078,.374]],0x9d4b2b,23)
  bouquet(f,r,[3.65,2.355,-4.06],.795,0xd58c49)
  k.prop('plant',[1.507,2.134,-4.001],1.23,1.29)
  const light=new T.PointLight(0xffcd97,16,9.31)
  light.position.set(-3.39,2.508,-1.154);light.name='back-light';k.scene.add(light)
  guests(k,[
    {at:[.477,0,2.987],yaw:pi-.125,job:'counter',footprint:[.33,.274],occupant:-1},
    {at:[-2.334,0,2.766],yaw:pi+.195,job:'counter',footprint:[.328,.277],occupant:-6},
    {at:[-5.546,.019,.993],yaw:quarter+.153,occupant:-5,sitting:true},
    ...seats
  ])
}
