import * as T from 'three'
import {handbills} from './handbills'
import {photo} from './pack'
import {Form,steel,trim,bulb,type Finish} from './workshop'
import {seeded} from './terrain'

// The side wall looks onto the plaza. Its two ends follow the bends in
// the surveyed footprint at [171,1943] and [173,1958].
export function rehearsalExterior(root:T.Group,timber:Form,glass:Form){
  const rand=seeded(20815),bill=handbills()
  const graphite:Finish=[0x293035,.527],honey:Finish=[0xffb85e,2.277]
  const stucco:Finish=[0xb26441,-.345],warm:Finish=[0xe7bb86,-.164]
  const angle=Math.atan2(-15,2)
  const side=(x:number,y:number,z:number):[number,number,number]=>[
    -4.5+Math.cos(angle)*x+Math.sin(angle)*z,y,-7.5-Math.sin(angle)*x+Math.cos(angle)*z]
  const span=Math.hypot(2,15)
  for(const dir of [-1,1]){
    timber.box([dir*2.052,1.334,.347],[2.379,1.684,.025],[0x59341b,-2])
    for(let j=0;j<8;j++){
      const row=Math.floor(j/4),column=j%4
      const y=.934+row*.766+rand()*.063
      bill.tack((j+(dir<0?1:5))%8,[dir*(1.181+column*.565),y,.368+j*.005],.528+rand()*.057,0,rand()*.101-.05)
    }
    const x=dir*3.136
    timber.box([x,2.768,.503],[.242,.346,.188],graphite)
    timber.oval([x,2.796,.638],[.073,.112,.031],bulb,undefined,false)
    for(let i=0;i<5;i++)timber.box([x,2.681+i*.053,.669],[.17,.011,.014],trim)
  }
  root.add(bill.mesh())
  timber.box([-.934,1.259,.452],[.14,.428,.044],steel)
  for(let i=0;i<5;i++){
    timber.box([-.927,1.119+.07*i,.478],[.076,.034,.005],0xd2bea0)
    timber.rod([-.98,1.122+.07*i,.47],[-.98,1.122+.07*i,.495],.012,trim,7)
  }
  timber.box([-.187,5.845,-7.61],[7.416,4.902,15.16],stucco)
  timber.box(side(0,4.038,-.858),[span,8.123,2.514],stucco,[0,angle,0])
  const panel=new Form()
  panel.grid(1,1,(u,v)=>side((u-.5)*(span-.082),.389+7.536*v,.413),0xffffff,(u,v)=>[u,1-v])
  const art=new T.MeshLambertMaterial({color:0xc4885f})
  const wall=panel.mesh(art,'After the last song',false)
  root.add(wall)
  photo('after-the-last-song').then(image=>{
    const mural=image.clone()
    mural.wrapS=mural.wrapT=T.ClampToEdgeWrapping
    art.color.setHex(0xf8f4ee)
    art.emissive.setHex(0xffffff);art.emissiveIntensity=.072
    art.map=art.emissiveMap=mural;art.needsUpdate=true
  }).catch(()=>{})
  timber.box(side(0,.148,.418),[span,.486,.11],0x52413b,[0,angle,0])
  for(const [y,w,h,tone] of [[7.99,.14,.113,warm],[8.143,.373,.177,stucco],[8.252,.433,.087,0x7e4b39]] as const){
    timber.box(side(0,y,.403),[span+.164,h,w],tone,[0,angle,0])
    timber.box([-.184,y,.047],[7.588,h,w],tone)
  }
  for(const x of [-7.408,7.415]){
    timber.rod(side(x,.178,.483),side(x,8.217,.483),.073,graphite)
    for(let i=0;i<7;i++)timber.box(side(x,.743+1.17*i,.483),[.176,.073,.194],steel,[0,angle,0])
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*2.413-.126
    timber.box([x,5.836,.012],[2.126,3.02,.176],warm)
    timber.box([x,5.799,.116],[1.933,2.772,.14],0x343733)
    for(const dir of [-1,1]){
      const xx=x+dir*.479
      timber.box([xx,5.866,.198],[.835,2.552,.019],i===2?0x463c36:0x5f4a31)
      for(let n=0;n<12;n++){
        const edge=(n<2||n>8)
        if(edge)timber.box([xx+(n-5.5)*.07,5.866,.235],[.064,2.552,.058],n%2?0x914634:0x6e3022)
      }
      if(i!==2)timber.oval([xx,6.376,.212],[.176,.09,.019],honey)
      glass.grid(1,1,(u,v)=>[xx+(u-.5)*.901,4.51+v*2.597,.273],[0x30473e,.334])
      for(let k=0;k<4;k++)timber.box([xx,4.481+.873*k,.282],[.933,.054,.049],0x313e3c)
      for(const off of [-.436,0,.436])timber.box([xx+off,5.823,.296],[.036,2.702,.028],0x353830)
    }
    timber.box([x,4.323,.169],[2.264,.115,.477],0xe2b78a)
    timber.box([x,7.336,.136],[2.261,.117,.356],warm)
    timber.box([x,7.406,.09],[2.087,.053,.249],0x9d593b)
  }
  for(let j=0;j<9;j++)timber.box([-.13,4.161,.117+.118*j],[6.961,.075,.079],graphite)
  for(let j=0;j<7;j++){
    const x=-3.454+1.095*j
    timber.box([x,4.107,.645],[.069,.145,1.236],graphite)
    timber.rod([x,3.228,.142],[x,4.114,1.145],.047,graphite)
    timber.rod([x,4.146,1.172],[x,5.233,1.172],.035,graphite)
    if(j===6)break
    for(let k=1;k<8;k++)timber.rod([x+.137*k,4.21,1.172],[x+.137*k,5.151,1.172],.012,graphite,4)
  }
  for(const h of [4.15,4.298,5.116,5.201])timber.box([-.168,h,1.172],[6.634,.044,.056],graphite)
  for(const x of [-3.458,3.124]){
    for(const h of [4.19,5.204])timber.box([x,h,.628],[.057,.062,1.157],graphite)
    for(let k=0;k<7;k++)timber.rod([x,4.18,.221+k*.139],[x,5.206,.221+k*.139],.016,graphite)
  }
  for(let i=0;i<17;i++)timber.rod([-2.063,3.617+i*.254,1.264],[-1.427,3.617+i*.254,1.264],.018,graphite)
  for(const x of [-2.063,-1.427])timber.box([x,5.667,1.267],[.054,4.221,.077],graphite)
  for(let j=0;j<9;j++){
    const x=-3.1+j*.724
    timber.box([x,7.794,.091],[.192,.327,.272],warm)
  }
}
