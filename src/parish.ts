import * as T from 'three'
import {RoomKit,pi,quarter} from './room-kit'
import {polishedStone} from './terrazzo'
import {lightInTheCourt} from './parish-light'
import {shop,chalk} from './retail'
import {stageRug,festoon,flowerJar} from './stagecraft'
import {piano} from './piano'
import {bass} from './bass'
import {duet} from './players'
import {timberRoof,courtDoors} from './parish-wall'
import {guests,type Seat} from './guests'
import {trunk} from './van'
import {weddingTable,weddingCake,garland,banquetChair} from './wedding-table'
import {Duet,partner,rehearsedBump} from './turns'
import {person} from './people'
import {couple} from './bridal'
import {bucket,bouquet} from './blooms'
import {doors,lastSong,burst} from './saturday'
import {seeded} from './terrain'
import type {V} from './geometry'
import {company} from './world'

const walnut=0x59382c,claret=0x752637,cream=0xf4d6a5,bronze=0xb28d44
function stoneGarden(k:RoomKit,ready:boolean,seats:Seat[]){
  lightInTheCourt(k)
  const x=-k.halfWidth,z=k.length,h=k.ceiling
  const f=k.carpentry,r=seeded(815)
  const tile=k.finish(0xc88d5a,'tile',[5,8])
  k.box([(x-4.824)/2,.006,0],[-4.824-x,.011,z*2],tile,0)
  for(let i=0;i<4;i++){
    const u=x+.749+i*1.811
    festoon(k,[u,h-.64,-z+.188],[u,h-.711,z-.188],1.263,.343)
  }
  // A small open roof over the court, with vines on the perimeter lattice.
  for(const s of [-1,1]){
    const side=(z-.233)*s
    for(let j=0;j<5;j++){
      const u=x+.331+j*1.406
      f.box([u,1.746,side],[.117,3.491,.129],walnut)
      if(j===4)break
      for(let g=0;g<7;g++){
        const v=u+.186+g*.169
        f.box([v,2.089,side],[.052,2.757,.057],0x774c33)
        for(let a=0;a<6;a++){
          const t=r()*2.213+.876
          f.oval([v+.136*(r()-.5),t,side-s*.067],[.154,.073,.127],r()>.51?0x405631:0x64773f,[.164,r(),r()*3],false)
        }
      }
      garland(k,[u,3.377,side-s*.153],[u+1.407,3.377,side-s*.153],r()*.264+.518,.135)
    }
    for(let j=0;j<4;j++)f.box([x+3.129,1.016+j*.832,side],[5.728,.094,.068],walnut)
    for(const u of [-10.626,-6.022]){
      k.prop('fern',[u,.019,side-s*.811],.446,1.498)
      k.block(u,side-s*.811,.696,.713)
    }
    if(ready)weddingTable(k,-8.167,s*3.132,8,s===1?7:8,1.017,seats,s===1?[-8,0,0,0,0,-2,-9,0]:[0,0,0,-3,-11,0,0,-1])
    else{
      for(let i=0;i<3;i++)banquetChair(k,-8.54+i*.633,side-s*.663,side>0?pi:0)
    }
  }
  const sign=ready?'Elena & Rosario':'Madrid Street'
  const subtext=ready?'DINNER IN THE COURTYARD':'GARDEN   •   EXCELSIOR'
  const at:V=[x+.187,2.394,.012]
  k.box([x+.133,2.394,0],[.098,1.422,3.424],0x764938)
  k.decal(at,3.287,1.29,g=>{
    g.fillStyle='#823537';g.fillRect(0,0,1380,542)
    g.lineWidth=4;g.strokeStyle='#e6ba70';g.strokeRect(22,22,1336,498)
    g.fillStyle='#fff2d2';g.font='italic 155px Georgia';g.textAlign='center';g.fillText(sign,690,276,1231)
    g.font='bold 45px Georgia';g.fillText(subtext,690,410,1175)
  },[0,quarter,0],k.static,1380,542)
  for(let j=0;j<5;j++)garland(k,[x+.321,3.44,-5+j*2],[x+.333,3.44,-3+j*2],.327,.145)
  bucket(f,r,[x+.475,.01,1.414],0xcf7532,0x366151,1.423)
  if(ready){
    couple(k,{first:-4,second:-6,x:-8.29,z:.004,facing:.349,wedding:true})
    weddingCake(k,x+1.025,0,[x+1.634,1.588,1.216])
    k.exhibit('yard-waltz',[-8.29,1.136,0],'The first dance',[-6.566,1.406,-1.403],{
      label:'Their own dance floor',
      text:()=> 'Elena and Rosario move the chairs just far enough apart to turn. Through the open door, Cora counts them in.'
    })
  }
  else{
    k.prop('table',[x+.777,.014,0],quarter)
    k.block(x+.777,0,1.117,2.056)
    k.prop('bowl',[x+.851,.81,.584])
    k.prop('plant',[x+.812,.814,-.515])
  }
  const lamp=new T.PointLight(0xffc380,31,10)
  lamp.position.set(-8.378,3.477,-.141);k.scene.add(lamp)
}
function recital(k:RoomKit,party:boolean){
  stageRug(k,-1.271,-3.469,5.172,2.947,.019)
  const x=-2.129,z=-4.117
  piano(k,x,z,0,false)
  flowerJar(k,'hall',[x+.551,1.251,z-.417],[x+.097,1.909,z+.518])
  duet(k,x,z,.397,-3.339,-2.796)
  bass(k,-3.49,1.623,quarter)
  trunk(k,-3.492,0,2.979,.782,.497,.631)
  k.block(-3.502,2.976,.782,.641)
  chalk(k,[-4.551,1.878,2.846],quarter,1.457,1.527,'Last Dance',[
    ['Cora & Company','6 pm'],['Farewell duet','6:20'],[party?'Wedding waltz':'Open floor','7 pm']
  ])
  const lamp=new T.PointLight(0xffb05c,24,10)
  lamp.name='back-light';lamp.position.set(-2.122,2.956,-2.839);k.scene.add(lamp)
}
export function parish(k:RoomKit){
  const w=k.world,b=w.wedding
  const live=w.now>=doors&&w.now<lastSong
  const party=live&&(b?.ceremony==='band'||b?.ceremony==='share')
  const yard=live&&b?.ceremony==='yard'
  const booked=w.now>=burst&&w.now<lastSong
  const audience:Seat[]=[]
  const {board,floor}=shop(k,{id:'hall',depth:11.474,width:5.46,height:5.631,courtyard:6.695,trim:walnut,wall:0xf3d7aa,floor:'floor',wainscot:0x895336})
  k.setups.push(Promise.all(k.setups.slice()).then(()=>{if(!k.aborted)polishedStone(k,board,floor)}))
  timberRoof(k,party)
  courtDoors(k)
  stoneGarden(k,yard,audience)
  recital(k,party)
  const friends=partner(w)
  if(friends)k.performance=new Duet(rehearsedBump(w))
  const attendees=company(w).map(c=>c.id)
  const both=attendees.includes(10)&&attendees.includes(28)&&b?.photos!==10
  const lead=attendees.includes(28)?28:attendees.includes(10)&&b?.photos!==10?10:-7
  const solo=both?10:-10
  const spotlight=party?{first:-4,second:-6,wedding:true}:{first:lead,second:solo}
  const regulars=party?[lead,solo]:[spotlight.first,spotlight.second]
  couple(k,{...spotlight,x:1.298,z:.231,facing:.79})
  if(party)couple(k,{first:lead,second:solo,x:4.833,z:-2.861,facing:-.609})
  if(friends){
    couple(k,{first:28,second:10,x:1.298,z:.231,facing:1.007})
    k.mark('duet',[1.217,1.115,.228],'Dance with '+person(friends).name,['@duet'],[4.589,1.426,2.312],5.5)
  }
  k.exhibit('program',[1.291,1.26,.23],party?'The first dance':'Cora’s last dance',[3.725,1.382,2.244],{
    label:party?'The wedding waltz':'One last number',
    text:()=>party?'They practiced the turn in their hallway. Tonight they get the whole floor. The band has promised them an extra chorus.':
      both?'Doreen has given someone else the camera. She and Cora get to try the turn they’ve practiced for months.':'The strip of tape is where Cora’s oldest partner has stood for every show since 1997. Tonight the company will let him peel it off.'
  })
  const seats:Seat[]=[
    {at:[-3.211,0,.599],yaw:1.338,footprint:[.348,.398],reserve:[25]},
    {at:[2.523,0,-1.964],yaw:-.466,footprint:[.374,.365],reserve:[41],prop:'photo'},
    {at:[2.976,0,3.398],yaw:-2.419,footprint:[.338,.349],reserve:[28,10]},
    {at:[-2.457,0,2.586],yaw:1.868,footprint:[.338,.362]},
    {at:[6.086,0,1.281],yaw:-1.835,footprint:[.338,.362]},
    {at:[6.627,0,-1.074],yaw:-1.019,footprint:[.338,.362]},
    {at:[8.414,0,.808],yaw:-1.539,footprint:[.338,.362]}
  ]
  if(party){
    weddingTable(k,4.966,3.541,6,4,.837,audience,[-8,-3,0,0,0,-2])
    weddingTable(k,7.874,-2.81,6,5,.837,audience,[0,-9,0,-11,0,0])
    weddingCake(k,-1.561,3.498,[-.231,1.658,2.549])
  }
  const f=k.carpentry
  for(let i=0;i<7;i++){
    const x=-1.146+i*.753
    if(party&&(i<2||i>5))continue
    banquetChair(k,x,4.581,pi-.016,i%2?bronze:walnut)
    if(!live&&booked&&i%2===0)seats.push({at:[x,.01,4.573],yaw:pi,sitting:true,occupant:[-8,-9,-3,-11][i/2],job:'floor'})
  }
  if(yard)seats.unshift(
    {at:[-9.767,0,1.273],yaw:2.163,reserve:[23],footprint:[.386,.373]},
    {at:[-6.839,0,-1.585],yaw:-.974,reserve:[22],footprint:[.381,.382]}
  )
  if(party)garland(k,[-4.216,3.443,2.377],[-4.216,3.443,-2.377],.446,.153)
  const r=seeded(194)
  for(let j=0;j<12;j++){
    const a=j*pi/6
    const x=1.298+2.031*Math.cos(a),z=.23+2.031*Math.sin(a)
    if(j===8)continue
    f.box([x,.002,z],[.139,.003,.033],j%3?cream:claret,[0,quarter-a,0])
    if(party&&j%2===0)for(let n=0;n<12;n++)f.oval([x+r()*.647-.321,.009,z+r()*.452-.231],[.016,.006,.024],n%4?cream:claret,[0,r()*6,0],false)
  }
  for(let i=0;i<3;i++){
    const x=7.446+i*.672
    f.rod([x,.004,4.958],[x,.43,4.958],.14,bronze,17,.192)
    bouquet(f,r,[x,.185,4.958],1.611,i===1?cream:0xe0743b,8)
    k.block(x,4.958,.484,.454)
  }
  guests(k,[...seats,...audience],(_,people)=>people.filter(i=>!regulars.includes(i)))
  k.start=yard&&![28,25,10].includes(w.lead)?{x:-5.36,y:1.582,z:.284,yaw:1.486,tilt:-.126}:
    {x:4.026,y:1.548,z:1.797,yaw:1.055,tilt:-.164}
}
