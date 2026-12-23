import * as T from 'three'
import {RoomKit,quarter,pi,cup} from './room-kit'
import {shopWalls,pendant,chalk} from './retail'
import {skyline} from './room-shell'
import {guests} from './guests'
import {piano} from './piano'
import {bass} from './bass'
import {trunk} from './van'
import {handbills} from './handbills'
import {flowerJar,festoon,stageRug,drape} from './stagecraft'
import {tambourine} from './tambourine'
import {duet} from './players'
import {mic} from './backline'
import {seeded} from './terrain'
import {type V} from './geometry'

const wood=0x744332,nut=0x54352c,saffron=0xdfb45b,jade=0x26433e,red=0x8b3028

function sash(k:RoomKit){
  const x=k.halfWidth,z=k.length,h=k.ceiling
  const f=k.carpentry,m=k.hardware
  const plaster=k.finish(0xf5d2a1),casing=k.finish(wood,'oak',[.129,1.883])
  k.box([x+.036,(h+2.914)*.5,0],[.276,h-2.914,2*z],plaster,0)
  k.box([x+.036,.161,0],[.276,.325,2*z],plaster,0)
  for(const y of [.253,2.993,3.081])f.box([x-.148,y,0],[.104,.082,z*2],nut)
  m.rod([x-.334,3.147,-z+.073],[x-.334,3.147,z-.073],.019,saffron,14)
  for(let j=0;j<4;j++){
    const a=2.384*(j-1.5)
    k.box([x+.029,1.58,a],[.267,2.697,.521],plaster,0)
    f.box([x-.153,1.571,a],[.105,2.665,.468],wood)
    for(const b of [-.205,.205])f.box([x-.213,1.588,a+b],[.041,2.656,.059],nut)
    if(j===3)continue
    const center=a+1.192
    f.box([x-.19,.318,center],[.437,.087,2.256],wood)
    for(let i=0;i<5;i++){
      const u=center+(i-2)*.456
      k.box([x-.09,1.608,u],[.133,2.679,i%2===0?.082:.032],casing,.005)
      if(i%2===0)f.box([x-.152,1.57,u],[.038,2.595,.055],jade)
    }
    for(let n=0;n<4;n++)f.box([x-.099,.354+n*.845,center],[.143,.05,1.883],jade)
    for(const s of [-1,1]){
      m.box([x-.181,1.234,center+s*.389],[.05,.026,.129],saffron)
      drape(k,[x-.363,.129,center+s*.941],.544,2.971,-quarter,s,red)
    }
    for(let i=0;i<2;i++)f.box([x-.311,3.148,center+(i-.5)*1.946],[.375,.053,.082],nut)
  }
  skyline(k)
  k.block(x-.187,0,.414,2*z)
}

function bills(k:RoomKit){
  const z=k.length- .158
  const paper=handbills()
  const random=seeded(5929)
  for(const s of [-1,1]){
    const yaw=s===1?pi:0
    for(const [j,x] of [-5.21,-2.178,.399,3.026,5.662].entries()){
      if((s===1&&j===0)||(s===-1&&j===3))continue
      k.box([x,1.956,s*(z+.096)],[2.075,1.386,.112],k.finish(nut,'oak',[1.137,.749]),.012)
      k.box([x,1.956,s*(z+.043)],[1.951,1.26,.038],k.finish(0x352c28,'cloth',[2.668,1.753]))
      for(let i=0;i<3;i++){
        paper.tack((j*3+i+(s>0?3:0))%8,[x+(i-1)*.588,1.939+random()*.095,z*s],.552+random()*.071,yaw,random()*.078-.039)
        k.carpentry.oval([x+(i-1)*.588,2.285,z*s],[.012,.013,.018],saffron)
      }
    }
  }
  const sheet=paper.mesh()
  k.own(sheet.geometry)
  const m=k.own(sheet.material as T.MeshLambertMaterial)
  k.own(m.map!)
  k.static.add(sheet)
}
function alcove(k:RoomKit){
  const f=k.carpentry,x=-k.halfWidth,z=k.length
  const door=-4.882
  k.box([door,1.134,z-.105],[1.336,2.277,.12],k.finish(jade,'ash',[.7,1.426]),.009)
  for(const s of [-1,1]){
    f.box([door+.662*s,1.165,z-.176],[.098,2.337,.123],nut)
    for(const y of [.42,1.098,1.792]){
      f.box([door+.285*s,y,z-.187],[.477,.584,.057],0x1a2d2c)
      f.box([door+.285*s,y,z-.211],[.429,.542,.055],jade)
    }
  }
  f.box([door,2.274,z-.232],[1.428,.124,.069],nut)
  k.hardware.rod([door+.506,.954,z-.356],[door+.506,.954,z-.12],.036,saffron)
  k.hardware.oval([door+.506,.954,z-.354],[.052,.052,.033],saffron)
  k.decal([door,2.513,z-.096],.436,.17,g=>{
    g.fillStyle='#106046';g.fillRect(0,0,448,174);g.fillStyle='#fff7df';g.font='bold 128px sans-serif'
    g.textAlign='center';g.fillText('EXIT',224,132)
  },[0,pi,0],k.static,448,174,true)
  k.mark('exit',[door,1.4,z-.261],'Stairs to 24th Street',['@exit'])
  stageRug(k,-4.566,-.291,3.278,2.638,-.087)
  k.prop('settee',[-6.431,0,-.514],quarter,.967,.72)
  k.block(-6.445,-.51,.955,2.653)
  k.prop('coffee',[-4.727,0,-.519],quarter,.786,.51)
  k.block(-4.73,-.516,.733,1.205)
  k.prop('books',[-4.638,.415,-.761],.321)
  cup(k,-4.663,.414,-.302,0xffedc3)
  k.mark('coffee',[-4.649,.529,-.331],'Coffee table',['street:seat','street:coffee','street:paper'],[-3.869,1.274,-.172])
  k.prop('easy',[-4.39,0,-2.372],.286,.971,.67)
  k.block(-4.391,-2.372,.958,1.051,.286)
  k.prop('fern',[-6.201,0,-2.667],-.132,1.34,.5)
  k.prop('bush',[-6.435,0,2.647],.862,1.345,.58)
  k.block(-6.362,-2.629,.65,.63);k.block(-6.428,2.649,.77,.798)
  k.prop('cabinet',[-6.77,.008,1.768],quarter,.674,.47)
  k.prop('kettle',[-6.709,.462,1.684],quarter,.832)
  cup(k,-6.727,.463,1.344)
  k.block(-6.837,1.737,.36,1.66)
  k.prop('plant',[-6.763,.463,2.17])
  k.prop('case',[-3.371,.008,-2.863],-.034)
  k.prop('clock',[x+.068,2.923,-.46],quarter,1.378,0)
  chalk(k,[x+.074,1.899,-.46],quarter,2.038,1.328,'The practice room',[['Keys  /  Cora','6 PM'],['Sound check','Sat 3'],['Lock up','Ray']])
  for(const s of [-1,1])drape(k,[x+.196,.04,-.421+1.814*s],1.14,3.47,quarter,-s,red)
}

export function rehearsal(k:RoomKit){
  shopWalls(k,{id:'mission',depth:7.186,width:3.463,height:3.706,trim:nut,wall:0xffdfb8,floor:'floor',wainscot:0x865839})
  sash(k)
  alcove(k)
  bills(k)
  stageRug(k,1.863,.151,5.982,4.375,.034)
  const x=3.683,z=-2.531
  piano(k,x,z,0,false)
  flowerJar(k,'mission',[x+.564,1.257,z-.443],[x+.194,1.869,z+.53])
  chalk(k,[3.343,2.283,-3.404],0,2.123,1.247,'Last Dance',[['E minor  /  3 beats','♩ 125'],['Come in after','three'],['Cora & Co.','Sat']],'#273939')
  duet(k,x,z,.642,-1.894,-2.541)
  bass(k,3.235,2.193,-2.679)
  mic(k,1.732,1.089,-.087)
  tambourine(k)
  trunk(k,1.867,0,2.833,.923,.662,.572)
  trunk(k,.729,0,2.878,1.134,.469,.721)
  trunk(k,.612,.471,2.882,.881,.243,.576)
  k.block(1.206,2.872,2.227,.792)
  k.prop('laptop',[1.858,.679,2.807],-2.987,.656)
  k.prop('books',[.711,.715,2.849],-.319)
  k.mark('shift',[1.861,.932,2.815],'Practice log',['job0','job1'],[1.642,1.353,2.26])
  k.mark('friends',[.879,.817,2.815],'Who’s around',['@events'],[.76,1.236,1.967])
  for(const s of [-1,1]){
    const tile=k.finish(0x59332c,'twill',[1.8,2.55])
    for(let i=0;i<2;i++){
      const u=1.513-i*2.359
      k.box([u,1.899,3.388*s],[.532,1.228,.113],tile,.034)
    }
    k.prop('fern',[6.242,.003,2.692*s],1.119*s,.956)
    k.block(6.252,2.689*s,.484,.503)
    for(const x of [-6.972,-2.333,2.36])festoon(k,[x,3.41,3.014*s],[x+4.535,3.437,3.033*s],.614,.302)
    festoon(k,[-2.171,3.369,2.955*s],[1.375,3.347,-2.955*s],.5,.371)
  }
  for(const a of [-4.671,-.521,4.324])pendant(k,a,2.873,0,0x28524d,1.423)
  for(const s of [-1,1])drape(k,[-2.129,.039,2.831*s],1.282,3.532,quarter,-s,red)
  k.carpentry.rod([-2.145,3.563,3.431],[-2.145,3.563,-3.431],.027,0x3d2720,9)
  for(const s of [-1,1])k.block(-2.157,2.813*s,.238,1.242)
  const warm=new T.PointLight(0xffac5d,16,9.996)
  warm.name='back-light';warm.position.set(-4.49,2.574,-.137);k.scene.add(warm)
  k.start={x:-2.746,y:1.565,z:1.597,yaw:-1.253,tilt:-.11}
  guests(k,[
    {at:[-6.287,0,.091],yaw:quarter,sitting:true,occupant:-7},
    {at:[-4.362,0,-2.286],yaw:.282,sitting:true},
    {at:[-6.301,0,-.958],yaw:quarter,sitting:true},
    {at:[5.669,0,1.819],yaw:-2.132,footprint:[.514,.489]},
    {at:[-1.472,0,2.016],yaw:2.372,footprint:[.37,.386]},
    {at:[-2.791,0,-2.391],yaw:1.207,footprint:[.364,.364]}
  ])
}
