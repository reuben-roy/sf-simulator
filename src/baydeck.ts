import {RoomKit,quarter} from './room-kit'
import {seeded} from './terrain'
import {type V} from './geometry'
import {easel} from './easel'
import {flowers} from './goods'

const mint=0x415452,linen=0xdcd5bc,rail=0x404542,bronze=0x7e6644
const signs=[
  ['BAY SIDE','Ferry slips  /  Painting table'],
  ['MARKET STREET','Embarcadero  /  Street exit'],
]
function wayfinding(k:RoomKit,side:number){
  const f=k.carpentry
  for(const x of [5.338,13.445]){
    const a=x*side
    f.box([a,2.982,0],[.09,.599,3.271],0x273837)
    for(const s of [-1,1])f.rod([a,3.249,s*1.292],[a,3.978,s*1.292],.018,rail)
    for(const s of [-1,1]){
      const [label,help]=signs[s*side<0?(side>0?0:1):1]
      k.decal([a+s*.051,2.981,0],3.239,.568,g=>{
        g.fillStyle='#16403b';g.fillRect(0,0,1024,176)
        g.fillStyle='#e7b251';g.fillRect(0,0,7,176);g.fillRect(1017,0,7,176)
        g.textAlign='center';g.fillStyle='#fff5dd'
        g.font='bold 70px Georgia';g.fillText(s*side<0?label:'MARKET HALL',512,84)
        g.font='39px Arial';g.fillStyle='#f4d492';g.fillText(s*side<0?help:'Food  /  Flowers  /  Books',512,143)
        g.font='87px Arial';g.fillText('↑',83,112)
      },[0,quarter*s,0],k.static,1024,176,true)
    }
  }
}

// Walk from the nave onto the eastern apron. The water and ferry are
// rendered by the same exterior camera that handles the walk in from Market.
export function bayDeck(k:RoomKit){
  const f=k.carpentry,b=k.hardware
  k.halfWidth=26.981
  k.block(-21.49,0,10.792,54.227)
  k.block(22.02,-19.37,11.94,21.1)
  k.block(22.02,19.37,11.94,21.1)
  const rand=seeded(2115)
  for(const s of [-1,1]){
    wayfinding(k,s)
    f.box([16.307,7.959,s*49.897],[.438,16.491,93.545],0xbfb9a9)
    f.box([16.334,10.068,0],[.472,12.246,6.457],0xcac6b6)
    for(let j=1;j<=13;j++){
      const z=7.228*s*j
      f.box([16.54,3.127,z],[.104,6.072,5.943],0x37434a)
      f.box([16.624,1.827,z],[.106,3.486,5.693],0x555e5a)
      for(let u=-2;u<=2;u++)
        f.box([16.729,3.013,z+u*1.073],[.123,5.716,.087],0x2a393b)
      for(const y of [.364,2.812,3.485,4.932,6.017])
        f.box([16.741,y,z],[.139,.105,5.931],0x30373b)
      f.box([16.673,4.232,z-s*3.651],[.568,8.472,.751],0xcac1ae)
    }
    f.box([16.682,7.851,0],[.82,.412,197],0xaea597)
    f.box([16.818,7.171,0],[.688,.294,197],0xbebbb0)
    for(let i=0;i<4;i++){
      const z=s*(4.807+5.21*i)
      f.rod([20.735,-.014,z],[20.735,4.361,z],.091,mint,10)
      f.rod([20.735,.029,z],[20.735,.515,z],.145,mint,10,.128)
      f.rod([20.735,3.16,z],[19.703,4.283,z],.066,mint,7)
      f.rod([20.735,3.379,z],[20.735,4.227,z-s*.881],.072,mint)
      f.rod([20.735,3.379,z],[20.735,4.227,z+s*.881],.072,mint)
      if(i===0)k.block(20.735,z,.23,.23)
    }
    for(const x of [17.669,25.871]){
      const z=s*6.718
      f.box([x,.287,z],[.75,.54,2.96],0x917962)
      f.box([x,.565,z],[.824,.115,3.061],0xceb48a)
      f.box([x,.636,z],[.738,.037,2.867],0x392d1f)
      for(let j=-2;j<=2;j++)flowers(f,x,.493,z+j*.516,rand,.884,8,false)
      k.block(x,z,.833,3.117)
    }
    k.prop('bush',[17.292,.009,s*3.435],0,1.07)
    k.block(17.292,s*3.435,.561,.561)
    const y=1.021
    f.rod([17.911,y,s*8.703],[27.225,y,s*8.703],.043,rail)
    for(let n=0;n<10;n++)f.rod([17.911+n,0,s*8.703],[17.911+n,y,s*8.703],.029,rail)
  }
  f.box([19.026,4.371,0],[5.311,.136,44.19],linen,[0,0,-.043])
  for(let j=-24;j<=24;j++)b.box([19.06,4.276,j*.901],[5.39,.119,.064],mint,[0,0,-.043])
  f.box([21.566,4.211,0],[.127,.285,44.367],mint)
  const paving=k.finish(0xd6ccc0,'tile',[6,25])
  k.box([22.013,-.23,0],[11.976,.442,49.194],paving,0)
  f.box([22.259,-.916,0],[11.55,1.382,149.734],0x9c9486)
  f.box([28.063,-.234,0],[.296,.487,52.018],0xcac7b7)
  for(let j=-48;j<=48;j++){
    const z=j*.541
    const pt=(h:number):V=>[27.138,h,z]
    const width=j%4===0?.051:.02
    b.rod(pt(.016),pt(1.205),width,rail,6)
    if(!(j%4))b.rod(pt(-.063),pt(.13),.113,bronze,9,.074)
  }
  for(const h of [.166,.652,1.04,1.211])b.rod([27.138,h,-26],[27.138,h,26],h>1.2?.062:.026,h>1.2?bronze:mint,9)
  for(const s of [-1,1]){
    const x=22.981,z=6.459*s
    k.prop('round',[x,0,z])
    for(let n=-1;n<=1;n+=2)k.prop('chair',[x+.212,.013,z+n*.94],n>0?3.24:.241)
    k.block(x,z,1.668,2.418)
    for(let j=0;j<2;j++)k.prop('pastry',[x+j*.317,1.009,z+.228],.645+j*.265,.957)
  }
  f.box([26.683,.111,0],[.142,.263,5.377],0x8b7a61)
  f.box([26.523,.391,0],[.433,.615,5.127],0x775b3b)
  k.box([26.524,.763,0],[.659,.146,5.442],k.finish(0xd2a471,'oak',[1,5]),.011)
  k.block(26.567,0,.821,5.579)
  k.mark('terrace',[23.1,1.191,6.453],'Sit by the boats',['rest','hour'],[22.38,1.48,5.247],8.51)
  k.easel=easel(k)
}
