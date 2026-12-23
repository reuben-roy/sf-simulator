import * as T from 'three'
import {RoomKit,pi,quarter,revolved} from './room-kit'
import {Form,tau} from './workshop'
import {glazes} from './pottery'
import {seeded,type XY} from './terrain'
import {pickupRack} from './pot-shelf'
import {pendant} from './retail'

const navy=0x1b4051,terra=0xac5536,slip=0xbc855f,linen=0xfee8c8
const gold=0xc68948,iron=0x393732,grey=0x82776b,oak=0x8b5634
const ceramic=[0x9d4f31,0xd3e1c7,0x305153,0x9aaba3,0xedefcb,0xc27648,0xac5135,0x325675,0x33645b,0xc18e4f]
const presets:XY[][]=[
  [[0,0],[.53,0],[.71,.081],[.976,.334],[1,.706],[.947,.878],[.619,1.174],[.528,1.363],[.52,1.698],[.577,1.729],[.48,1.73],[.454,.588]],
  [[0,0],[.51,0],[.54,.061],[.942,.547],[1,.73],[.946,.73],[.9,.574],[.531,.167],[.43,.123],[0,.116]],
  [[0,0],[.693,0],[.739,.09],[.844,.779],[.819,1.38],[.866,1.404],[.758,1.404],[.721,.649]],
  [[0,0],[.55,0],[.58,.05],[.936,.475],[1,.738],[.911,1.076],[.372,1.317],[.225,1.514],[.21,2.1],[.252,2.172],[.171,2.176],[.14,1.458]],
  [[0,0],[.68,0],[.712,.04],[.742,.68],[.875,.723],[.864,.779],[.719,.788],[.613,1.058],[.698,1.323],[.643,1.34],[.506,1.009]]
]
export function practicePiece(k:Pick<RoomKit,'porcelain'|'carpentry'>,x:number,y:number,z:number,radius:number,i:number,hue?:number){
  const which=i%5
  const profile:XY[]=presets[which].map(([r,y])=>[r*radius,y*radius])
  const color=hue??ceramic[(i+Math.floor(i/3))%ceramic.length]
  revolved(k.porcelain,x,y,z,profile,color,19)
  const rim=profile[Math.max(0,profile.length-(which===1?6:3))]
  const edge=profile[2]
  if(which===2){
    k.porcelain.line(12,t=>[x+.78*radius+Math.sin(pi*t)*radius*.712,y+(.79+.48*Math.cos(pi*t))*radius,z],radius*.113,color,7)
  }
  if(which===3||which===2||which===0)revolved(k.carpentry,x,y,z,[[.001,.13*radius],[rim[0]*.764,rim[1]*.64],[.001,rim[1]*.64]],0x453128,13)
  revolved(k.carpentry,x,y,z,[[0,0],[edge[0]*1.015,edge[1]]],slip,17)
  if(which!==1&&i%3===1){
    const [r,h]=profile[3]
    revolved(k.porcelain,x,y,z,[[r*1.012,h*.943],[r*1.02,h*1.069]],linen,19)
  }
}

export function dryingRack(k:RoomKit,cx:number,z:number,collect:boolean){
  const f=k.carpentry,m=k.hardware,r=seeded(4687+343*cx)
  const w=collect?3.516:3.046
  const shelf=k.finish(0xe4bc87,'ash',[3.21,.55])
  for(const s of [-1,1]){
    const x=cx+(w*.5-.031)*s
    for(const end of [-1,1]){
      m.box([x,1.284,z+.265*end],[.062,2.489,.062],navy)
      m.box([x,.061,z+.265*end],[.123,.092,.108],iron)
      for(let h=.321;h<2.389;h+=.104)m.box([x,h,z+.265*end-.031],[.021,.038,.006],0x121821)
    }
    m.rod([x,.172,z+.241],[2*cx-x,2.378,z+.241],.014,grey,7)
  }
  for(let j=0;j<5;j++){
    const h=.229+j*.482
    k.box([cx,h-.024,z],[w-.042,.048,.552],shelf,.004)
    f.box([cx,h-.071,z],[w-.027,.061,.413],navy)
    m.box([cx,h-.07,z-.244],[w-.07,.033,.018],gold)
    if(collect&&(j===2||j===3)){
      for(const s of [-1,1]){
        practicePiece(k,cx+s*1.29,h,z,.102,j*4+1)
        k.shade([cx+s*1.29,h+.001,z],.339,.33,.561)
      }
      continue
    }
    for(let n=-4;n<=4;n++){
      const x=cx+n*(w-.307)/8
      const id=Math.floor(r()*61)
      const size=.077+r()*.064
      if(j===0){
        f.box([x,h+.139,z],[.276,.28,.367],n%2?0xa98562:0xcdaf83)
        f.box([x,h+.14,z-.186],[.062,.279,.007],0xd6c69e)
        f.box([x+.072,h+.067,z-.188],[.086,.059,.006],linen)
      }else{
        practicePiece(k,x,h,z-.037,size,id)
        if(size<.1)practicePiece(k,x+.072,h,z+.142,.065,id+1)
        if(n%2===0)f.box([x,h+.026,z-.242],[.097,.05,.016],linen)
      }
      k.shade([x,h+.002,z],.416,.45,.471)
    }
  }
  const title=collect?'KILN  ·  PICKUP':'STUDENT SALE'
  k.box([cx,2.423,z-.252],[w-.062,.35,.117],k.finish(0x22514d),.01)
  k.decal([cx,2.427,z-.315],w-.18,.316,c=>{
    c.fillStyle='#ffedca';c.font='bold 118px Arial';c.textAlign='center';c.fillText(title,780,129,1440)
    c.fillRect(39,76,204,7);c.fillRect(1315,76,204,7)
  },[0,pi,0],k.static,1560,176)
  k.block(cx,z,w+.032,.629)
  k.shade([cx,.002,z],w*1.385,1.66,.81)
  if(collect)pickupRack(k,cx,.229+2*.482,z-.061)
  else k.exhibit('sale',[cx,1.68,z-.204],'Student sale',[cx-.257,1.712,z-1.117],{
    label:'Read the tags',text:()=> 'The best teapot here has four handles. The label says, “For people still learning to share.” Somebody has crossed out $40 and written “Four friends, $10 each.”'
  })
}

export function kiln(k:RoomKit,x:number,z:number,hot:boolean){
  const f=k.carpentry,m=k.hardware
  const stone=k.finish(0x837667,'stone',[1,1])
  k.box([x,.103,z],[1.364,.206,1.253],stone,.012)
  k.block(x+.108,z,1.698,1.436)
  k.shade([x,.003,z],2.333,2.684,.796)
  const peach=0xc49963,gray=0x817e75
  revolved(f,x,.209,z,[[0,0],[.521,0],[.578,.046],[.582,1.298],[0,1.298]],peach,12)
  for(const [j,y]of [.214,.633,1.074].entries()){
    revolved(m,x,y,z,[[.576,.009],[.588,.027],[.59,.407],[.568,.416]],j===1?0xa29783:gray,12)
    for(const d of [.036,.384])revolved(m,x,y+d,z,[[.583,-.006],[.6,0],[.6,.024],[.584,.029]],iron,12)
    if(hot)revolved(k.lightbulbs,x,y,z,[[.581,-.002],[.578,.019]],0xff972a,12)
    f.rod([x+.581,y+.195,z],[x+.639,y+.195,z],.049,slip,14)
    f.rod([x+.639,y+.195,z],[x+.658,y+.195,z],.035,iron,11)
    if(hot)k.lightbulbs.rod([x+.64,y+.195,z],[x+.66,y+.195,z],.023,0xff7c17,13)
  }
  revolved(f,x,1.506,z,[[.59,0],[.592,.091],[.544,.106],[0,.106]],0xd5bf9a,12)
  for(const s of [-1,1]){
    m.rod([x+.416,1.607,z+s*.18],[x+.416,1.724,z+s*.18],.019,iron)
    m.box([x-.535,.942,z+s*.18],[.141,1.55,.115],iron)
  }
  f.rod([x+.416,1.724,z-.188],[x+.416,1.724,z+.188],.026,0x313537,9)
  m.box([x+.513,.917,z+.321],[.283,.814,.185],navy)
  f.box([x+.662,1.147,z+.322],[.016,.135,.158],iron)
  k.decal([x+.671,1.155,z+.322],.142,.073,c=>{
    c.fillStyle=hot?'#ff7242':'#548476'
    c.font='bold 82px monospace';c.textAlign='center';c.fillText(hot?'1220':'OFF',135,95,238)
  },[0,quarter,0],k.static,270,136,true)
  for(let n=0;n<6;n++)for(let i=0;i<2;i++)f.box([x+.666,.704+n*.058,z+.289+i*.059],[.017,.039,.044],n===0?terra:linen)
  m.rod([x,3.455,z],[x,k.ceiling,z],.207,gray,18)
  revolved(m,x,2.248,z,[[.767,0],[.765,.076],[.737,.101],[.213,.576],[.194,1.26]],0x605d54,16)
  f.rod([x,2.256,z],[x,2.266,z],.737,0x37332d,16)
}

export function studentWheel(k:RoomKit,x:number,z:number,lead:boolean){
  const f=k.carpentry,m=k.hardware
  const h=.647
  for(const s of [-1,1])for(const j of [-1,1]){
    m.rod([x+.27*s,.023,z+.269*j],[x+.173*s,h-.1,z+.201*j],.024,navy,8)
    f.box([x+.27*s,.026,z+.269*j],[.082,.052,.078],iron)
  }
  k.box([x,h-.124,z],[.579,.136,.618],navy,.025)
  revolved(k.porcelain,x,h,z,[[.227,-.111],[.314,-.042],[.327,.016],[.319,.022],[.304,.017],[.276,-.054],[0,-.054]],linen,32)
  revolved(m,x,h,z,[[.177,-.06],[.201,-.03],[.197,.004],[0,.004]],0xac9d87,34)
  revolved(f,x,h,z,[[0,.004],[.163,.003]],slip,24)
  f.box([x+.22,h-.149,z-.325],[.119,.08,.052],iron)
  f.rod([x+.223,h-.14,z-.33],[x+.223,h-.14,z-.385],.022,terra,13)
  f.box([x+.212,.056,z-.468],[.138,.084,.329],iron,[-.118,0,0])
  f.line(17,t=>[x+.246+.164*Math.sin(t*pi),.492*Math.pow(1-t,4)+.028,z-.289-t*.134],.008,iron)
  k.shade([x,.002,z],1.168,1.204,.736)
  k.block(x,z,.629,.678)
  k.prop('stool',[x,.003,z-.649],-.094,.966)
  k.block(x,z-.649,.481,.424)
  practicePiece(k,x,h+.005,z,.123,lead?1:3,slip)
  if(lead)k.mark('wheel',[x,.792,z-.028],'Throw a clay bowl',['@wheel'],[x+.043,1.11,z-.585],5.91)
}
export function locker(k:RoomKit,x:number,z:number,n:number){
  const f=k.carpentry,green=n%2?0x325b55:0x416a60
  f.box([x,1.07,z],[.569,2.092,.521],0x243932)
  f.box([x,1.081,z-.278],[.547,2.017,.037],green)
  for(let i=0;i<6;i++){
    for(const h of [.29,1.632])f.box([x,h+i*.041,z-.3],[.34,.019,.019],0x233535)
  }
  f.box([x+.153,.972,z-.313],[.04,.2,.039],0xd2af6c)
  k.decal([x,1.413,z-.302],.24,.115,c=>{
    c.fillStyle='#edd4a5';c.fillRect(0,0,196,97)
    c.fillStyle='#142733';c.textAlign='center';c.font='bold 65px Arial';c.fillText(String(38+n),98,73)
  },[0,pi,0],k.static,196,97)
  k.shade([x,.003,z],1.063,1.4,.751)
  k.block(x,z,.582,.672)
}

export function glazeBar(k:RoomKit,x:number,z:number){
  const f=k.carpentry,m=k.hardware
  k.box([x,.416,z],[5.658,.821,.71],k.finish(0x44726a,'oak',[5.11,1]),.019)
  k.box([x,.829,z],[5.771,.077,.821],k.finish(0xb7946b,'ash',[3,.55]),.018)
  k.block(x,z,5.77,.831)
  k.shade([x,.002,z],7.983,2.051,.72)
  for(let i=-2;i<=2;i++){
    const u=x+i*1.304
    m.box([u,1.242,z+.354],[.077,2.424,.083],navy)
    m.box([u,2.457,z+.354],[.102,.068,.109],gold)
  }
  f.box([x,2.394,z+.347],[5.654,.059,.087],oak)
  k.box([x,1.563,z+.396],[5.501,1.561,.067],k.finish(0xad7550,'oak',[4.734,1.618]),.008)
  k.partitionsZ.push({z:z+.396,x1:x-2.76,x2:x+2.76})
  for(let i=-6;i<=6;i++){
    const u=x+i*.388,y=1.783+.22*Math.sin(i*5.436)
    f.box([u,y,z+.45],[.309,.367,.018],0xeed5ab,[0,0,Math.sin(i)*.134])
    f.box([u,y-.013,z+.464],[.263,.312,.017],ceramic[(i+8)%10],[0,0,Math.sin(i)*.134])
    m.rod([u,y+.144,z+.487],[u,y+.144,z+.42],.015,gold,8)
  }
  for(const h of [1.373,1.812,2.24]){
    f.box([x,h,z+.134],[5.574,.051,.376],oak)
    for(let i=-2;i<=2;i++)m.rod([x+i*1.304,h,z-.047],[x+i*1.304,h-.3,z+.381],.013,iron,6)
    for(let i=0;i<23;i++){
      const a=x+(i-11)*.228
      const tall=.139+((i*7+Math.round(h*40))%8)*.02
      const color=ceramic[(i+Math.round(h*13))%10]
      if(h===2.24||i%7===0)practicePiece(k,a,h+.025,z+.098,.088,i*31)
      else{
        f.rod([a,h+.025,z+.082],[a,h+tall,z+.082],.083,color,12,.081)
        f.rod([a,h+tall,z+.082],[a,h+tall+.031,z+.082],.086,linen,12)
        f.box([a,h+tall*.542,z],[.101,.048,.016],linen)
      }
    }
  }
  for(let j=-4;j<=4;j++){
    const u=x+j*.613
    f.box([u,.462,z-.36],[.597,.691,.036],j%2?0x4f7166:0x476f63)
    m.box([u,.671,z-.388],[.169,.031,.049],gold)
    const tint=glazes[(j+4)%4].base
    practicePiece(k,u,.871,z-.123,.131,j+9,tint)
    f.rod([u+.178,.874,z],[u+.178,1.024,z],.039,tint,11)
    for(let i=0;i<5;i++)f.rod([u+.179,.962,z],[u+.219+.04*Math.cos(i*3),1.134+.074*Math.sin(i*2),z+.015*i],.006,gold,7)
    if(j%3===0)pendant(k,u,2.834,z-.46,navy,1.112)
  }
}
