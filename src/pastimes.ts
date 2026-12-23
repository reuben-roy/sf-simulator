import * as T from 'three'
import {Form,tau} from './workshop'
import type {XY} from './terrain'
import type {makeFigure} from './figures'

export type Pastime='photo'|'cup'|'binoculars'|'phone'
type Spot=[x:number,z:number,facing:number,thing:Pastime]

// Set residents at the ends of sight lines rather than flanking the new
// arrival. Every location has a straight approach to the conversation.
const spots:Record<string,Spot[]>={
  mission:[[168.56,1957.38,1.98,'photo'],[173.63,1959.81,3.076,'cup'],[165.94,1956.153,1.81,'photo']],
  ferry:[[2254.99,-2760.07,2.344,'photo'],[2244.31,-2765.27,.604,'cup'],[2251.78,-2750.5,2.419,'cup']],
  square:[[204.45,-1052.72,-1.407,'photo'],[202.98,-1054.9,-.449,'cup'],[194.29,-1049.75,1.523,'cup']],
  field:[[-3213.31,-3938.7,-2.257,'photo'],[-3220.146,-3929.306,2.863,'cup'],[-3215.6,-3942.63,-.837,'cup']],
  pier:[[-175.14,-4121.19,-2.614,'binoculars'],[-191.86,-4120.46,2.474,'cup'],[-174.2,-4120.14,-2.126,'photo']],
  shore:[[-7995.8,1017.62,-.94,'photo'],[-7994.49,1016.37,-2.75,'cup'],[-7993.21,1030.28,-1.84,'cup']],
  picnic:[[-603.77,1190.36,.53,'cup'],[-608.51,1188.72,2.1,'photo'],[-604.2,1191.48,2.44,'cup']],
}
export function pastime(key:string,index:number){
  const slot=spots[key]?.[index]
  if(!slot)return
  const [x,z,angle,item]=slot
  return {pos:[x,z] as XY,angle,item}
}

const black=0x161a1d,metal=0x6c716e,silver=0xc4bfb3,glass=0x153343
function lens(f:Form,x:number,r:number,length:number){
  for(const [k,w,c] of [[0,.84,black],[.17,.97,metal],[.24,1,black],[.56,1.02,metal],[.61,.96,black],[.83,1,silver],[.88,1,black]]){
    f.rod([x,0,k*length],[x,0,(k+.19)*length],w*r,c,20)
  }
  f.oval([x,0,1.028*length],[.923*r,.924*r,.09*length],glass)
  f.oval([x-r*.31,r*.283,1.11*length],[.22*r,.18*r,.016*length],0x77aeb4)
}
function instrument(item:Pastime){
  const f=new Form()
  if(item==='cup'){
    f.rod([0,-.071,0],[0,.061,0],.0326,0xffefd7,24,.0469)
    f.rod([0,-.047,0],[0,.017,0],.0357,0x245545,24,.0438)
    f.rod([0,.059,0],[0,.069,0],.049,0x202223,24,.0486)
    f.rod([0,.069,0],[0,.077,0],.046,black,24,.041)
    f.oval([0,.076,0],[.041,.003,.041],0x302c29)
    f.oval([0,-.07,0],[.033,.002,.033],0xebe5d7)
    for(let j=0;j<3;j++)f.line(13,t=>[j*.008-.008+.0023*Math.sin(t*tau),-.031+t*.031,.041+t*.0038],.00132,0xe8be87,4)
  }else if(item==='phone'){
    f.box([0,0,0],[.078,.153,.013],0x27483d)
    f.box([0,0,-.007],[.072,.141,.001],0xb1bdbc)
    f.box([-.018,.057,.008],[.033,.032,.004],0x557372)
    for(const a of [-.026,-.011])f.rod([a,.061,.009],[a,.061,.012],.0064,black,10)
  }else if(item==='photo'){
    f.box([0,0,0],[.148,.094,.049],black)
    f.box([.034,.049,0],[.081,.017,.043],silver)
    f.box([-.052,.05,0],[.042,.021,.042],metal)
    f.rod([.052,.057,0],[.052,.07,0],.012,black,12)
    f.box([0,0,-.026],[.094,.06,.004],glass)
    f.box([-.014,.055,-.006],[.038,.024,.054],black)
    lens(f,-.012,.041,.126)
  }else{
    for(const s of [-1,1]){
      lens(f,s*.035,.03,.129)
      f.rod([s*.035,0,-.031],[s*.035,0,.013],.021,black,13)
      f.oval([s*.035,0,-.031],[.021,.021,.004],metal)
    }
    f.box([0,0,.04],[.081,.028,.045],black)
    f.rod([0,.012,.028],[0,.012,.054],.014,metal,12)
  }
  return f.mesh(new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),item)
}

export function onTheBeach(fig:ReturnType<typeof makeFigure>,id:number,angle:number,thing:Pastime){
  const prop=instrument(thing)
  const pos=new T.Vector3()
  prop.visible=false
  fig.root.add(prop)
  let attention=0,ready=false
  fig.ready.then(()=>{prop.visible=true;ready=true}).catch(()=>{})
  return {
    update(t:number,dt:number,bearing:number,range:number){
      if(!ready)return
      const phone=thing==='phone'
      const survey=thing!=='cup'&&!phone
      const phase=t*(.72+.046*Math.sin(id*3.862))+id*5.283
      attention+=(Number(range<2.97)-attention)*(1-Math.exp(-dt*3.4))
      const sway=Math.sin(phase*.664)*(survey?.212:.076)
      const look=angle+sway
      fig.root.rotation.y=look+attention*Math.atan2(Math.sin(bearing-look),Math.cos(bearing-look))
      const up=phone?.37+.21*Math.sin(phase-.2):(survey?T.MathUtils.smoothstep(Math.cos(phase-.62),-.38,.17):T.MathUtils.smoothstep(Math.sin(phase),.748,.971))*(1-attention)
      fig.observe(t,up,survey,pos)
      prop.position.copy(pos)
      prop.rotation.x=phone?.512-up*.345:survey?.171-up*.27:-up*.563
      if(phone){prop.position.x-=.015;prop.position.y+=.044}
      prop.rotation.z=.041*Math.sin(phase*1.711)+.009
    },
    dispose(){
      prop.removeFromParent()
      prop.geometry.dispose()
      prop.material.dispose()
    }
  }
}
