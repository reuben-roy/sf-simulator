import {RoomKit,pi,quarter,cup,revolved} from './room-kit'
import {vapor} from './teahouse'
import {seeded} from './terrain'
import {tau} from './workshop'
const steel=0xc5c0b4,iron=0x383c3b,red=0xb63621,cream=0xf9e6c8,brass=0xb38b54

export function espresso(k:RoomKit,x:number,h:number,z:number){
  const f=k.carpentry,m=k.hardware
  const enamel=k.finish(red,undefined,[1,1],.22)
  const plate=k.finish(steel,undefined,[1,1],.203)
  plate.metalness=.773
  const rnd=seeded(72381)
  k.box([x,h+.111,z],[1.122,.167,.638],enamel,.044)
  k.box([x,h+.306,z-.166],[1.073,.394,.302],enamel,.075)
  k.box([x,h+.511,z],[1.158,.203,.651],enamel,.073)
  k.box([x,h+.549,z],[1.175,.087,.666],plate,.033)
  m.box([x,h+.418,z+.046],[1.02,.025,.471],iron)
  m.box([x,h+.201,z+.109],[.993,.032,.406],iron)
  for(const d of [-1,1]){
    k.box([x+d*.531,h+.277,z],[.116,.398,.608],enamel,.046)
    m.box([x+d*.531,h+.564,z],[.116,.079,.615],steel)
    for(const p of [-1,1]){
      f.rod([x+d*.484,h+.004,z+p*.217],[x+d*.484,h+.067,z+p*.217],.046,iron,11)
      m.rod([x+d*.542,h+.603,z+p*.241],[x+d*.542,h+.69,z+p*.241],.009,steel)
    }
    m.rod([x+d*.542,h+.677,z-.241],[x+d*.542,h+.677,z+.241],.009,steel,9)
    m.rod([x-.542,h+.677,z+d*.241],[x+.542,h+.677,z+d*.241],.009,steel,9)
    const a=x+d*.372
    f.rod([a,h+.54,z+.311],[a,h+.54,z+.404],.05,iron,15,.048)
    m.rod([a,h+.54,z+.39],[a,h+.54,z+.417],.032,brass,15)
    m.path([[a,h+.411,z+.252],[a,h+.383,z+.31],[a+d*.11,h+.325,z+.354],[a+d*.11,h+.246,z+.351]],.011,steel,8)
  }
  for(let j=0;j<38;j++)m.rod([x-.465+j*.025,h+.224,z+.031],[x-.465+j*.025,h+.224,z+.29],.0064,steel)
  for(let i=-1;i<=1;i++){
    const u=x+i*.224
    m.rod([u,h+.369,z+.183],[u,h+.43,z+.183],.076,steel,16,.063)
    m.rod([u,h+.341,z+.183],[u,h+.37,z+.183],.047,brass,19,.076)
    m.rod([u,h+.348,z+.185],[u+.055,h+.339,z+.277],.021,steel)
    f.rod([u+.05,h+.339,z+.26],[u+.117,h+.333,z+.454],.021,iron,9,.028)
    for(const d of [-1,0,1])k.lightbulbs.oval([u+.039*d,h+.503,z+.333],[.012,.012,.006],d===0?0xe5bb6c:0xe5f6df)
    if(i!==1)cup(k,u,h+.23,z+.178,cream,-.59)
    for(const side of [-1,1,0]){
      const a=u+.051*side,b=z-.049*side
      m.box([u,h+.603,z],[.17,.049,.46],iron)
      revolved(k.porcelain,a,h+.626,b+.091*side,[[.06,0],[.057,.031],[.034,.079],[.028,.082],[0,.083]],cream,14)
    }
  }
  k.decal([x,h+.331,z-.327],.814,.201,g=>{
    g.fillStyle='#fff6d3';g.textAlign='center';g.font='italic bold 113px Georgia'
    g.fillText('Castro',370,126,693)
  },[0,pi,0],k.static,740,182)
  for(const y of [.207,.448])m.box([x,h+y,z-.32],[.861,.009,.013],brass)
  const u=x-.893
  k.box([u,h+.052,z],[.342,.104,.422],plate,.027)
  k.box([u,h+.247,z-.068],[.265,.381,.256],k.finish(iron),.031)
  revolved(m,u,h+.383,z-.059,[[.114,0],[.115,.101],[.09,.109],[.091,.143],[.158,.262],[.153,.445],[.08,.463]],steel,22)
  const coffee=0x4c291c
  revolved(f,u,h+.537,z-.059,[[.087,0],[.157,.112],[.157,.236],[.12,.247],[0,.246]],coffee,20)
  for(let i=0;i<222;i++){
    const a=tau*rnd(),v=i/222
    f.oval([u+.157*Math.sin(a),h+.659+v*.111,z-.059+.157*Math.cos(a)],[.012,.008,.009],i%3?coffee:0x693822,[0,a,rnd()*pi],false)
  }
  revolved(f,u,h+.807,z-.059,[[.159,0],[.171,.018],[.145,.023],[0,.029]],iron)
  k.prop('milk',[x+.966,h,z+.139],-.38,.761)
  k.prop('kettle',[x+.721,h,z-.046],.37,.793)
  vapor(k,x+.61,h+.216,z+.024,.39)
}

export function espressoShelf(k:RoomKit,x:number,y:number,z:number,w:number){
  const f=k.carpentry,m=k.hardware
  k.box([x,y,z],[w,.054,.364],k.finish(0x77442b,'oak',[5,.831]),.016)
  for(const s of [-1,1]){
    m.box([x+s*(w*.5-.186),y-.103,z+.176],[.041,.298,.031],iron)
    m.rod([x+s*(w*.5-.186),y-.23,z+.175],[x+s*(w*.5-.186),y-.038,z-.148],.013,brass,8)
  }
  for(let i=0;i<Math.floor(w/.235);i++){
    const j=x-w*.5+.149+i*.232
    if(i%6<4){
      const tint=[0xd5ba80,0x356455,0xb35535,0xc6b293][i%4]
      k.box([j,y+.178,z],[.179,.275,.144],tint,.023)
      f.box([j,y+.301,z],[.196,.035,.098],tint)
      f.box([j,y+.334,z],[.185,.036,.027],tint)
      f.box([j,y+.349,z],[.197,.021,.034],0xe4c49b)
      f.box([j,y+.187,z-.075],[.116,.146,.005],0xefe3cd)
      f.oval([j,y+.201,z-.081],[.034,.043,.004],red,undefined,false)
      f.box([j,y+.137,z-.082],[.078,.007,.004],iron)
    }else{
      const p=y+.028
      revolved(f,j,p,z,[[.073,.006],[.08,.024],[.08,.216],[.064,.236],[.06,.288],[0,.289]],0x9d6239,13)
      m.rod([j,p+.241,z],[j,p+.279,z],.067,brass,13)
      f.box([j,p+.111,z-.08],[.096,.041,.003],cream)
    }
  }
}
