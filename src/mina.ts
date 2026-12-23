import * as T from 'three'
import {RoomKit,pi,quarter,revolved} from './room-kit'
import {shell,door} from './room-shell'
import {couple} from './bridal'
import {garland,weddingCake} from './wedding-table'
import {doors,lastSong} from './saturday'
import {serviceLine} from './service'
import {mahjongTable} from './tiles'
import {Form,tau} from './workshop'
import {ribbedLamp,tables,tableSet,tableHigh} from './dining'
import {cookedDish,basket,tea,condiments,pot,riceBowl,vapor} from './teahouse'
import {guests,type Seat} from './guests'
import {type V} from './geometry'
import {type World,opportunities,day} from './world'

const teal=0x254841,mahogany=0x633422,trim=0x9a6742,brass=0xba7742,rim=0xd9be82
const pass=-4.266

function lintel(k:RoomKit){
  const f=k.carpentry,z=pass+.434
  for(const side of [-1,1]){
    const x=side===1?3.86:-3.151
    f.box([x,1.364,pass],[.145,2.78,.157],mahogany)
    for(const y of [.34,2.21,2.42,2.61])f.box([x,y,pass],[.165,.043,.179],trim)
    const tx=side===1?2.81:-2.233
    k.box([tx,2.826,z-.298],[1.792,.86,.123],0x552a1d)
    k.decal([tx,2.823,z-.233],1.694,.785,c=>{
      c.fillStyle='#143633';c.fillRect(0,0,888,412)
      c.strokeStyle='#dcad62';c.lineWidth=3;c.strokeRect(11,10,865,392)
      c.fillStyle='#f8c775';c.font='italic 57px Georgia'
      c.fillText(side===1?'Tea & sweets':'From the steamer',64,91)
      const items=side===1?['Jasmine tea','Almond cookies','Custard tart','Chilled tofu']:['Pork buns','Shrimp dumplings','Scallion noodles','Chive pockets']
      c.font='bold 36px Arial'
      for(const [i,dish] of items.entries()){
        const y=175+i*60
        c.fillStyle='#ffebbc';c.fillText(dish,66,y)
        c.fillText('$'+(side===1?[2,3,4,5]:[9,9,9,8])[i],754,y)
        c.fillStyle='#dda45f'
        for(let x=91+c.measureText(dish).width;x<716;x+=19)c.fillRect(x,y-10,3,3)
      }
    },[0,0,0],k.static,888,412,true)
  }
  k.box([.361,2.86,pass],[7.138,.982,.38],teal,.004)
  for(const y of [2.358,2.42,3.274]){
    f.box([.371,y,pass+.164],[7.202,.055,.132],mahogany)
    f.box([.371,y+.033,pass+.231],[7.202,.012,.012],brass)
  }
  k.box([.352,2.826,z-.298],[2.953,.89,.131],0x582619,.007)
  k.decal([.352,2.833,z-.229],2.883,.794,c=>{
    c.fillStyle='#923327';c.fillRect(0,0,1456,401)
    c.strokeStyle='#efa858';c.lineWidth=3;c.strokeRect(14,14,1428,373)
    c.lineWidth=1;c.strokeRect(24,24,1408,353)
    c.fillStyle='#ffdd9e';c.textAlign='center';c.font='italic bold 222px Georgia';c.fillText('Mina’s',728,238)
    c.font='bold 43px Arial';c.fillText('D U M P L I N G S     &     T E A',733,337)
    for(const x of [205,1251]){
      c.beginPath();c.arc(x,188,112,0,tau);c.strokeStyle='#ffd795';c.lineWidth=5;c.stroke()
      c.beginPath();c.arc(x,188,102,0,tau);c.lineWidth=1;c.stroke()
      c.font='bold 38px Georgia';c.fillText(x===205?'EST.':'1998',x,201)
      for(const y of [134,239])for(let i=0;i<8;i++){
        c.save();c.translate(x,y);c.rotate(.25*pi*i)
        c.beginPath();c.ellipse(0,8,4,9,0,0,tau);c.fill();c.restore()
      }
    }
  },[0,0,0],k.static,1456,401,true)
  for(let i=0;i<5;i++){
    const x=-2.625+i*1.45
    ribbedLamp(k,x,1.986,pass-.151,.143,false)
    for(const d of [-1,1])f.box([x+d*.215,2.427,pass-.1],[.116,.677,.16],0x512418)
  }
}
function backLine(k:RoomKit){
  const f=k.carpentry,m=k.hardware,g=k.porcelain
  const z=-k.length
  const finish=k.finish(0xdce1db,'splash',[7.802,2.633])
  const steel=k.own(new T.MeshStandardMaterial({color:0x939798,metalness:.627,roughness:.325}))
  k.box([0,1.337,z+.036],[9.839,2.638,.056],finish,.002)
  k.box([-.071,.439,z+.535],[7.107,.874,.841],steel,.003)
  k.block(-.062,z+.526,7.216,.892)
  for(let j=0;j<5;j++){
    const x=-3.04+j*1.461
    k.prop('oven',[x,.165,z+.597],0,[1.109,1.285,.93],0)
    m.box([x,.876,z+.568],[1.412,.033,.86],0xa3acae)
    m.box([x,2.009,z+.617],[1.435,.242,.962],0x888b8a)
    m.box([x,2.35,z+.539],[1.435,.572,.82],0x868987,[.32,0,0])
    for(const a of [-1,1]){
      m.box([x+a*.41,2.731,z+.473],[.487,1.094,.48],0x777d7e)
      const u=x+a*.312
      if(j===2||j===0){
        for(let n=0;n<(a<0?5:3);n++)basket(f,u,.881+.076*n,z+.623)
        vapor(k,u,1.172,z+.627)
      }else{
        revolved(m,u,.89,z+.523,[[.132,0],[.171,.015],[.177,.267],[.18,.292],[.188,.298],[.183,.306],[.169,.302],[.169,.051]],0xa1a2a0,26)
        for(const b of [-1,1])m.rod([u+.156*b,1.125,z+.517],[u+.242*b,1.125,z+.517],.016,0x43382c)
        if(a>0)vapor(k,u,1.17,z+.534)
      }
    }
  }
  k.box([-4.242,1.134,z+.609],[1.174,2.268,1.018],steel,.019)
  for(const s of [-1,1]){
    k.box([-4.242+s*.278,1.12,z+1.13],[.549,1.929,.083],0x868c8b,.012)
    m.rod([-4.242+s*.097,1.021,z+1.231],[-4.242+s*.097,1.578,z+1.231],.024,0xc2c1ba,10)
  }
  k.block(-4.242,z+.653,1.26,1.201)
  k.prop('shelf',[4.456,0,z+1.503],pi,1.223)
  k.block(4.456,z+1.503,.49,1.34)
  const a=.32
  k.box([a,.476,pass],[7.12,.952,.787],k.finish(0xc1d3b4,'splash',[6.323,.852]),.011)
  k.block(a,pass,7.161,.881)
  k.box([a,.97,pass],[7.213,.079,.916],k.finish(0xa96139,'oak',[4.12,.591]),.012)
  k.shade([a,.003,pass+.257],12,1.233,.874)
  for(const y of [.087,.832,.924])f.box([a,y,pass+.401],[7.14,.053,.042],mahogany)
  for(let i=0;i<21;i++){
    const x=a-3.417+.342*i
    f.box([x,.447,pass+.406],[.025,.723,.023],mahogany)
    if(!(i%2))m.box([x,.842,pass+.431],[.092,.011,.022],brass)
  }
  for(const x of [-2.88,-2.509,-2.133,1.767,2.13,2.51]){
    const stacks=4+Math.floor(k.entropy()*5)
    for(let j=0;j<stacks;j++)basket(f,x,1.009+j*.076,pass)
    vapor(k,x,1.009+stacks*.076,pass,.865)
  }
  for(let i=0;i<4;i++){
    const x=-1.789+i*.218
    for(let j=0;j<5+i;j++)riceBowl(g,x,1.011+j*.026,pass-.206)
  }
  const meals=([[-1.26,0],[-.84,1],[-.39,2]] as const).map(([x,n])=>cookedDish(k,n,[x,1.012,pass+.17]))
  if(k.world.lead===2||k.world.lead===7)k.service=serviceLine(k,meals)
  f.box([.417,1.019,pass+.184],[.754,.019,.393],0x52291f)
  for(let j=0;j<3;j++)for(let i=0;i<6;i++)tea(g,.073+i*.1,1.03,pass+.085+j*.112)
  pot(g,.699,1.03,pass+.137,.61)
  for(const x of [1.081,1.387])condiments(k,x,1.011,pass+.177,.046)
  const check=3.182
  k.box([check,1.045,pass],[.578,.074,.439],0x243333,.009)
  k.box([check,1.187,pass+.057],[.354,.233,.083],0x343532,.011).rotation.x=-.215
  k.decal([check,1.19,pass+.102],.326,.201,c=>{
    c.fillStyle='#162a2b';c.fillRect(0,0,526,321)
    c.fillStyle='#d1e1c6';c.font='bold 31px Arial';c.fillText('TABLE  06',27,54)
    c.font='30px Arial';c.fillText('1   ·   Noodles',27,135)
    c.font='bold 61px monospace';c.fillText('$9.00',282,264)
  },[-.215,0,0],k.static,526,321,true)
  k.mark('cash',[check,1.196,pass+.131],'The register',['job0','job1','odd'],[check,1.349,pass+.982])
  k.mark('stove',[-.857,1.169,pass+.167],'Kitchen counter',['eat','meal'],[-.829,1.481,pass+.871])
  k.mark('tea',[.629,1.137,pass+.191],'Tea service',['item','routine'],[.646,1.426,pass+.796],2.8)
  lintel(k)
}

function woodwork(k:RoomKit){
  const f=k.carpentry
  const {halfWidth:x,length:z,ceiling:h}=k
  const base=k.finish(0x854027,'oak',[2.941,1.314])
  k.box([-x+.041,.629,.098],[.082,1.211,2*z-.258],base,.002)
  for(const y of [.148,.996,1.171,1.248])f.box([-x+.066,y,0],[.135,.042,z*2],mahogany)
  for(let j=0;j<23;j++)f.box([-x+.088,.628,-z+j*.633],[.062,1.211,.044],mahogany)
  for(let i=0;i<6;i++){
    const b=-z+1.184+i*2.399
    f.box([0,h-.119,b],[x*2,.264,.167],mahogany)
    f.box([0,h-.219,b],[x*2,.093,.213],0x4d281b)
    for(const a of [-x+.12,x-.12]){
      f.box([a,h-.411,b],[.123,.559,.168],mahogany)
      f.box([a+(a<0?.279:-.279),h-.456,b],[.751,.087,.125],trim,[0,0,a<0?.79:-.79])
    }
  }
  for(const a of [-1.844,1.413]){
    f.box([a,h-.086,0],[.124,.172,2*z],trim)
    for(let j=0;j<14;j++){
      const b=-z+.841+j*.964
      f.rod([a,h-.181,b],[a,h-.219,b],.075,0x331511,14)
      k.lightbulbs.rod([a,h-.214,b],[a,h-.223,b],.061,0xffeed3,16)
    }
  }
  for(let j=0;j<4;j++){
    const b=-2.443+j*2.318
    k.box([-x+.089,2.07,b],[.105,1.213,1.684],0x301911,.018)
    k.box([-x+.143,2.07,b],[.014,1.136,1.591],0xe1c891,.003)
    k.decal([-x+.154,2.07,b],1.492,1.051,c=>{
      const colors=['#562924','#e6d3a1','#395146','#b83d22','#47616a']
      c.fillStyle=colors[[1,2,0,4][j]]
      c.fillRect(0,0,840,590)
      c.fillStyle=j===0?'#b53b1c':'#e3b260'
      c.beginPath();c.arc(598-j*78,223,133,0,tau);c.fill()
      for(let row=0;row<5;row++){
        c.fillStyle=colors[[2,3,4,0,1][(j+row)%5]]
        c.beginPath()
        c.moveTo(0,605)
        for(let i=0;i<=842;i+=2)c.lineTo(i,306+row*67+71*Math.sin(i*.008+row+2*j)+9*Math.sin(i*.039+row+j))
        c.lineTo(842,604);c.closePath();c.fill()
      }
      c.fillStyle=j===0?'#472f18':'#efe0ba'
      c.font='italic 40px Georgia';c.fillText(['Ocean Beach','Land’s End','Baker Beach','Golden Gate'][j],54,88)
    },[0,quarter,0],k.static,840,590)
  }
  for(const u of [-4.14,-3.201,-2.256,-1.315,-.375,2.825,3.779]){
    const y=1.206
    f.box([u,y,z-.127],[.931,2.391,.218],teal)
    for(let i=0;i<7;i++)f.box([u-.387+.129*i,y,z-.249],[.035,2.351,.031],0x87492c)
    for(let i=0;i<11;i++)f.box([u,.17+.213*i,z-.248],[.875,.028,.031],0x945533)
  }
  k.prop('fern',[4.208,0,6.41],-.63,1.393);k.block(4.208,6.41,.676,.682)
  k.prop('bush',[-4.351,0,6.41],.36,1.302);k.block(-4.351,6.41,.662,.709)
  k.prop('cabinet',[-2.212,0,6.431],pi,[1.079,1.309,1.011])
  k.block(-2.212,6.431,2.638,.533)
  for(let j=0;j<5;j++){
    const a=-3.28+.452*j
    if(j===0||j===4)k.prop('plant',[a,.891,6.437],1.37,1.328)
    else k.prop('books',[a,.891,6.353],-2.96,.91)
  }
  for(let j=0;j<38;j++){
    const u=-3.732+j*.21
    f.box([x-.261,2.756,u],[.091,.029,.211],0x6a472d)
    f.box([x-.243,2.903,u],[.103,.043,.209],teal)
  }
}
function weddingDinner(k:RoomKit,seats:Seat[]){
  const x=tables[10].x,z=tables[10].z
  k.start={x:2.149,y:1.565,z:6.173,yaw:.959,tilt:-.129}
  couple(k,{first:-4,second:-6,x,z,facing:-.262,wedding:true})
  weddingCake(k,-3.499,4.265,[-2.129,1.617,5.154])
  seats.unshift({at:[-2.15,0,3.709],yaw:1.177,footprint:[.365,.397],reserve:[k.world.wedding?.photos??41],prop:'photo'})
  seats.push({at:[-1.835,0,5.295],yaw:2.212,footprint:[.359,.372],reserve:[23]})
  for(let i=0;i<3;i++)garland(k,[-4.624+i*3.084,3.126,3.161],[-1.541+i*3.084,3.126,3.161],.606,.135)
  for(let i=0;i<3;i++)garland(k,[-4.624+i*3.084,3.095,6.657],[-1.541+i*3.084,3.095,6.657],.536,.132)
  k.decal([-2.117,2.016,6.752],3.653,.78,c=>{
    c.fillStyle='#86282a';c.fillRect(0,0,1450,310)
    c.strokeStyle='#ecb562';c.lineWidth=4;c.strokeRect(18,18,1414,274)
    c.fillStyle='#fff4d1';c.textAlign='center';c.font='italic 139px Georgia'
    c.fillText('Elena & Rosario',725,199)
  },[0,pi,0],k.static,1450,310)
  k.exhibit('restaurant-waltz',[x,1.157,z],'The first dance',[1.66,1.444,5.431],{
    label:'A little more room',
    text:()=> 'Mina slides two tables against the wall and waves everyone back. Elena and Rosario have just enough room for the turn.'
  })
}
export function minas(k:RoomKit){
  k.halfWidth=4.951;k.length=7.089;k.ceiling=3.403
  k.start={x:1.316,y:1.582,z:5.89,yaw:.206,tilt:-.152}
  shell(k,'tile',0xe6d4b1,teal,3)
  door(k,1.206,0x663a23)
  woodwork(k)
  backLine(k)
  const reception=k.world.wedding?.ceremony==='restaurant'&&k.world.now>=doors&&k.world.now<lastSong
  const seats=tableSet(k,reception)
  if(reception)weddingDinner(k,seats)
  const kitchen:Seat[]=[
    {at:[-1.272,0,pass-.796],yaw:.174,reserve:[7],occupant:-7,job:'counter'},
    {at:[.842,0,pass-.742],yaw:-.203,reserve:[2],occupant:-11,job:'counter'},
  ]
  for(const s of kitchen)k.block(s.at[0],s.at[2],.357,.357)
  guests(k,[...kitchen,...seats])
  const lights=[[-2.242,2.478,-2.13,6.4],[2.884,2.619,3.325,7.414],[-.871,2.656,4.21,7.5],[.148,2.286,-5.131,10.4]] as const
  for(const [x,y,z,intensity] of lights){
    const light=new T.PointLight(0xffcc91,intensity,6.301,1.741)
    light.position.set(x,y,z)
    k.static.add(light)
  }
  k.tiles=mahjongTable(k)
  const game=tables[7]
  k.mark('mahjong',[game.x,.809,game.z],'Join a hand of mahjong',['@tiles'],[game.x,1.599,game.z+.29])
  const watch=[2.649,1.497,6.576] as V
  k.prop('clock',watch,pi,1.16)
  k.mark('shift-clock',[2.649,1.636,6.537],'Wall clock',['until','hour','rest'],[2.657,1.66,5.71])
  k.mark('table',[tables[1].x,1.021,tables[1].z],'The dinner party',['@events'],[-.19,1.344,-1.65])
}
