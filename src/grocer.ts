import {marketHall} from './market-hall'
import {simready,type Props,type Placement} from './simready'
import * as T from 'three'
import {RoomKit,pi,quarter,cup} from './room-kit'
import {seeded} from './terrain'
import {shop,pendant,chalk} from './retail'
import {crate,flowers,priceTag,produceStand,loaves} from './goods'
import {bags,paperBag,till,dryStore} from './shop-goods'
import {shopScale} from './scale'
import {stockroom} from './stockroom'
import {guests} from './guests'
import {orchard,type Pick} from './orchard'
import {canLetter} from './world'
import {drawF,lettering} from './lettering'

const pine=0x8b582e,brass=0xc49b57,green=0x21443b,ivory=0xffe9be

function bench(k:RoomKit,x:number,z:number,w:number,d:number,h:number,wood=0x834429){
  const f=k.carpentry
  k.box([x,h-.039,z],[w,.078,d],k.finish(0xd5a970,'oak',[w*.67,d*.65]),.011)
  f.box([x,h*.496,z],[w-.103,h-.092,d-.107],wood)
  f.box([x,.084,z],[w-.065,.164,d-.063],0x54392c)
  for(const s of [-1,1]){
    for(let u=-w*.5+.102;u<w*.5-.081;u+=.165)f.box([x+u,h*.512,z+s*(d*.5-.053)],[.015,h-.132,.014],0x4a352a)
    for(let u=-d*.5+.109;u<d*.5-.099;u+=.152)f.box([x+s*(w*.5-.052),h*.512,z+u],[.018,h-.132,.015],0x4f392a)
    f.box([x,h-.114,z+s*(d*.5-.048)],[w-.086,.043,.037],brass)
  }
  k.shade([x,.002,z],w*1.588,d*1.688,.812)
  k.block(x,z,w,d)
}

function display(k:RoomKit,assets?:Props<'market'>){
  const f=k.carpentry,r=seeded(1983)
  bench(k,.462,.103,2.853,1.31,.756)
  const bins=orchard(k,!!assets)
  const trays:Placement[]=[]
  const kinds:Pick[]=['pear','orange','lemon','peach','lemon','avocado','peach','apple']
  const tags=['Pears','Oranges','Meyers','Peaches','Meyers','Avocados','Peaches','Apples']
  const prices=['$3 / lb','3 for $2','$1 ea.','$2 / lb','$1 ea.','$2 ea.','$2 / lb','$2 / lb']
  for(let j=0;j<4;j++)for(const s of [-1,1]){
    const x=-.556+j*.674,z=.106+.313*s
    const n=s===1?j:4+j
    bins.add(x,.759,z,kinds[n])
    trays.push([[x,.758,z],[.646,.164,.581],0,[0x26604a,0x254c58,0xae4727,0x287258][n%4]])
    if(j===1||j===3)priceTag(k,x,.896,.1+.669*s,tags[n],prices[n],s===1?0:pi)
  }
  bins.finish()
  if(assets){
    for(const [x,z,hue,count] of [[3.49,-2.95,0x337457,4],[3.54,-2.43,0x255575,2]]){
      for(let i=0;i<count;i++)trays.push([[x,i*.228,z],[.628,.241,.455],-.05,hue])
      k.block(x,z,.63,.46)
      k.shade([x,.003,z],1.02,.84,.8)
    }
    assets.place(k.static,'crate',trays)
    assets.place(k.static,'truck',[[[3.396,0,-1.791],[.505,1.35,.481],-.62]])
    k.shade([3.396,.003,-1.791],.87,.84,.8)
    k.block(3.396,-1.791,.505,.48,-.62)
  }
  priceTag(k,1.887,.882,-.152,'Apples','$2 / lb',quarter)
  k.mark('boxes',[1.291,1.07,.149],'Sort the fruit crates',['@peaches'],[2.16,1.591,-.058],4.06)
  const high=.511
  bench(k,.322,-3.065,5.686,1.256,high,green)
  for(let j=0;j<8;j++){
    const x=-2.017+j*.664
    const a=(j+5)%6
    crate(f,x,high,-2.83,.623,.571,a,r)
    f.box([x,.677,-3.411],[.655,.358,.559],0x67412f)
    crate(f,x,.851,-3.412,.623,.53,(j+1)%6,r)
    if(j%2===0)priceTag(k,x,.67,-2.476,['Mushrooms','Lemons','Oranges','Shiitakes'][j>>1],['$6 / lb','4 for $3','3 for $2','$5 / lb'][j>>1])
  }
  f.box([.338,1.412,-3.641],[5.774,.064,.523],pine)
  for(let j=-2;j<=2;j++){
    const x=.346+j*1.117
    k.prop(j%2?'plant':'bush',[x,1.461,-3.564],r()*pi,j%2?1.67:.656)
    f.rod([x,1.407,-3.682],[x,1.226,-3.787],.022,green)
  }
  chalk(k,[.31,assets?2.858:2.638,-3.776],0,2.27,1.244,'Fruit this week',[['Apricots','3.25 lb'],['Peaches','2.00 lb'],['Strawberries','4.50']],undefined)
}

function windowGoods(k:RoomKit){
  const f=k.carpentry,r=seeded(137)
  for(const s of [-1,1]){
    const z=s*2.378,x=5.186
    bench(k,x,z,.665,2.742,.704,green)
    f.box([x,1.037,z],[.51,.079,2.621],pine)
    for(const t of [-1,1])f.box([x,1.014,z+t*1.23],[.512,.58,.064],pine)
    if(s===1){
      for(let j=-2;j<=2;j++)flowers(f,x,1.08,z+j*.429,r,.692,14)
    }else{
      produceStand(k,x,z,1.073,1,3)
      for(let j=-1;j<=1;j++)k.prop('bananas',[x-.061,.713,z+.514*j],r()*.6,1.286)
    }
  }
  const x=4.324,z=-2.917
  k.prop('bush',[x,.019,z],.24,1.426)
  k.block(x,z,.648,.624)
  k.shade([x,.006,z],1.48,1.48,.616)
}
function counter(k:RoomKit){
  const f=k.carpentry,r=seeded(666)
  const X=-.198,Z=2.259,h=.952
  bench(k,X,Z,4.549,.812,h,green)
  till(k,.118,h,Z,pi)
  bags(f,.702,h,Z-.178,r,7)
  paperBag(f,.694,h,2.429)
  f.box([-.874,h+.251,Z],[.997,.49,.567],0x44372a)
  for(const y of [.042,.287]){
    f.box([-.874,h+y,Z-.151],[.955,.037,.449],0xb18856)
    loaves(f,-.847,h+y+.021,Z-.147,r,8)
    k.lightbulbs.box([-.874,h+y+.187,Z-.296],[.891,.024,.021],0xffe4a6)
  }
  for(const s of [-1,1])f.box([-.874+s*.459,h+.271,Z-.313],[.041,.471,.038],brass)
  f.box([-.874,h+.508,Z-.078],[1.02,.049,.719],pine)
  priceTag(k,-.893,h+.067,Z-.449,'Baguettes','$4.50',pi)
  k.prop('plant',[-.587,h+.54,Z-.075],.6,.711)
  k.prop('kettle',[-1.935,h,Z],.33,.77)
  cup(k,-1.647,h,Z)
  cup(k,-1.473,h,Z+.123,0xa3492d)
  k.scale=shopScale(k,1.446,h,2.245)
  k.prop('pastry',[.708,h+.252,2.41],1.446,.84).rotation.z=.914
  const apron=k.own(new T.MeshStandardMaterial({color:0xcbe0dc,transparent:true,opacity:.132,roughness:.218,metalness:.32}))
  k.box([-.861,1.224,Z-.392],[.967,.476,.008],apron,.003)
  const menu=2.709
  chalk(k,[-.808,menu,3.835],pi,2.214,.991,'Breakfast',[['Egg & cheddar','6.50'],['With bacon','9.00'],['Coffee & roll','4.00']])
  dryStore(k,1.625,3.56,2.272,pi,32)
  dryStore(k,-1.131,3.614,2.477,pi,14)
  k.mark('sando',[.708,1.283,2.41],'Breakfast counter',['eat','street:coffee'],[1.311,1.49,1.309],4.91)
  k.mark('register',[.095,1.255,2.032],'Behind the till',['job1','job0'],[-.444,1.536,3.074],5.254)
  k.mark('friends',[-.755,1.315,1.916],'Around the counter',['@events'],[.423,1.484,1.343],6.537)
}

function signTable(k:RoomKit){
  const f=k.carpentry
  const x=-2.527,z=.551,h=.848
  bench(k,x,z,.764,2.244,h)
  const cardX=x-.141
  f.box([cardX,h+.304,z],[.024,.619,.962],green,[0,0,.211])
  const sample=k.decal([cardX+.019,h+.307,z],.918,.589,g=>{},[0,quarter,.0],k.static,924,588)
  sample.rotation.x=-.211
  let current=''
  k.animation.push((_,w)=>{
    const style=lettering(w)
    if(current===style)return
    current=style
    const map=sample.material.map!
    const g=(map.image as HTMLCanvasElement).getContext('2d')!
    g.fillStyle='#153b33';g.fillRect(0,0,924,588)
    g.strokeStyle='#dbb874';g.lineWidth=5;g.strokeRect(14,14,896,560)
    g.save();g.translate(54,91);g.scale(2.1,2.1)
    drawF(g,style==='blue'?'blue':style==='gilded'?'gilded':'cream')
    g.restore()
    g.fillStyle='#ead2a1';g.font='italic 76px Georgia'
    g.fillText('Haight St.',465,218,396)
    g.font='bold 43px Georgia';g.fillText('BEA   /   2015',479,341)
    g.font='italic 38px Georgia'
    g.fillText(style==='missing'?'Original proof':'Fresh paint',484,423)
    map.needsUpdate=true
  })
  f.box([x-.066,h+.039,z],[.071,.072,.986],pine)
  k.prop('plant',[x,.858,z+.838],0,1.312)
  const b=k.porcelain
  b.rod([x,h,z-.76],[x,h+.176,z-.76],.078,0x565349,21)
  b.rod([x,h+.173,z-.76],[x,h+.186,z-.76],.081,brass,21)
  b.oval([x,h+.183,z-.76],[.075,.009,.075],0x342721)
  for(let i=0;i<5;i++){
    const a=i*2.39,dx=Math.cos(a),dz=Math.sin(a)
    f.rod([x+.024*dx,h+.112,z-.76+.024*dz],[x+.108*dx,h+.346,z-.76+.108*dz],.0063,0x814932,7)
    k.hardware.rod([x+.093*dx,h+.309,z-.76+.093*dz],[x+.112*dx,h+.351,z-.76+.112*dz],.011,brass,7)
    f.rod([x+.113*dx,h+.352,z-.76+.113*dz],[x+.123*dx,h+.39,z-.76+.123*dz],.01,0x442719,8,.0041)
  }
  k.exhibit('proof',[x-.019,1.162,z],'Bea’s original proof',[-1.496,1.364,.509],{
    label:'Look at the lettering',
    text:w=>lettering(w)==='missing'?'Bea painted the sign when the store opened. Last night the F blew away. Two hooks are still sticking out of the wood.':w.flags.grove,
    extra:w=>canLetter(w)?'Paint the missing F':'',
    select:(w,a)=>a.id==='letter:deposit'||w.lead===9&&a.id.startsWith('story2-')
  },4.4)
}
export async function grocer(k:RoomKit){
  const assets=await simready('market')
  if(k.aborted){assets?.dispose();return}
  if(assets)k.disposal.push(assets.dispose)
  shop(k,{id:'grove',depth:5.82,width:3.91,height:3.655,trim:green,wall:0xffedc9,floor:'floor',wainscot:0x5c7156,shades:[ivory,green]})
  k.start={x:4.921,y:1.577,z:.019,yaw:1.585,tilt:-.072}
  if(assets)marketHall(k)
  stockroom(k)
  display(k,assets)
  counter(k)
  windowGoods(k)
  signTable(k)
  for(const a of [-1.6,.803,3.158]){
    pendant(k,a,2.501,-1.648,green,.872)
    pendant(k,a,2.618,1.806,green,.854)
  }
  k.prop('clock',[-2.941,2.819,1.698],quarter,1.57)
  k.decal([-2.978,2.155,.592],2.469,1.04,g=>{
    g.fillStyle='#1d473b';g.fillRect(0,0,1200,514)
    g.strokeStyle='#b6a676';g.lineWidth=4;g.strokeRect(17,16,1166,481)
    g.font='italic bold 246px Georgia';g.fillStyle='#ffebcd';g.textAlign='center'
    g.fillText('Pilar’s',600,286,982)
    g.font='bold 73px Georgia';g.fillStyle='#e0bc81';g.fillText('F R U I T   &   F L O W E R S',600,421,1098)
  },[0,quarter,0],k.static,1200,514)
  guests(k,[
    {at:[-.23,0,3.064],yaw:2.933,reserve:[9],occupant:-6,job:'counter'},
    {at:[-1.661,0,-.819],yaw:-.856,reserve:[19],footprint:[.276,.272]},
    {at:[2.313,0,1.266],yaw:-.819,reserve:[17],footprint:[.282,.293]},
    {at:[1.55,0,-1.823],yaw:-2.651,occupant:-4,footprint:[.25,.264]},
    {at:[3.883,0,2.647],yaw:1.939,footprint:[.273,.289]},
  ])
}
