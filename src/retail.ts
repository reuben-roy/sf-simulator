import * as T from 'three'
import {RoomKit,pi,quarter,revolved} from './room-kit'
import {skyline} from './room-shell'
import {fronts} from './fronts'
import {Form} from './workshop'
import {type V} from './geometry'
import type {FinishMap} from './furniture'
import {seeded} from './terrain'
import {type World} from './world'
import type {Conditions} from './weather'

const brass=0xc39755,oak=0x6c432b,iron=0x303135,white=0xffedd1
type Store={
  id:string;depth:number;width:number;height:number;courtyard?:number
  trim:number;wall:number;floor:FinishMap;wainscot:number;shades?:number[]
}

// Room +X is the local street-facing normal. This makes the window, sill
// and moving pavement line up for both cross streets and sloping blocks.
export function shopWalls(k:RoomKit,s:Store){
  const {depth:x,width:z,height:h,trim,wall,wainscot}=s
  k.halfWidth=x;k.length=z;k.ceiling=h
  k.front=fronts.find(f=>f.id===s.id)
  const {carpentry:f,hardware:m}=k
  const rough=k.own(new T.MeshStandardMaterial({color:wall,roughness:.96,map:k.own(k.air.plaster.clone())}))
  rough.map!.repeat.set(2.81,1.03)
  rough.map!.needsUpdate=true
  const floor=k.finish(0xf4e3c5,s.floor,[x*.87,z*.87])
  const board=k.box([0,-.053,0],[x*2+.32,.105,z*2+.32],floor,0)
  board.castShadow=false
  const patio=s.courtyard??0
  k.box([patio*.5,h+.023,0],[x*2+.35-patio,.047,z*2+.35],k.finish(0xfff6db,'ash',[x,z]),0)
  k.box([-x-.08,h*.5,0],[.16,h,z*2+.16],rough,0)
  for(const side of [-1,1]){
    k.box([0,h*.5,(z+.081)*side],[x*2+.28,h,.163],rough,0)
    f.box([0,.61,(z-.027)*side],[x*2,1.22,.054],wainscot)
    for(let a=-x+.061;a<x;a+=.227)f.box([a,.61,(z-.055)*side],[.016,1.16,.018],trim)
    f.box([0,1.214,side*(z-.058)],[x*2,.081,.063],trim)
    f.box([0,.098,side*(z-.048)],[x*2,.179,.098],trim)
    for(const [y,d]of [[.046,.165],[.161,.083],[.263,.034]]){
      f.box([0,h-y,side*(z-y*.421)],[x*2,d,d*1.95],trim)
      f.box([side*(x-y*.421),h-y,0],[d*1.95,d,z*2],trim)
    }
    k.shade([0,.001,z*side],x*3,.544,.67)
    k.shade([x*side,.001,0],.524,z*3,.67)
  }
  for(let i=-Math.floor(x/1.585);i<=Math.floor(x/1.585);i++){
    if(i*1.577< -x+patio)continue
    f.box([i*1.577,h-.071,0],[.111,.158,2*z],s.shades?0xe3d8bb:0x815a3c)
    for(const t of [-1,1])f.box([i*1.577,h-.164,t*(z-.288)],[.149,.135,.626],trim)
  }
  m.rod([x-.09,h-.219,.021],[-x+patio+.016,h-.219,.021],.018,iron)
  return {board,floor}
}

export function shop(k:RoomKit,s:Store){
  const surface=shopWalls(k,s)
  const {depth:x,width:z,height:h,trim,wall,wainscot}=s
  const {carpentry:f,hardware:m}=k
  const paint=k.finish(wall)
  const lintel=2.478
  k.box([x+.012,(h+lintel)*.5,0],[.184,h-lintel,2*z],paint,0)
  for(const y of [lintel-.017,lintel+.122])f.box([x-.086,y,0],[.164,.127,2*z],trim)
  for(const side of [-1,1]){
    for(const a of [.764,z-.125]){
      f.box([x-.043,1.25,side*a],[.178,2.52,.163],trim)
      f.box([x-.132,1.268,side*a],[.034,2.289,.104],wainscot)
      f.box([x-.092,2.392,side*a],[.231,.176,.224],trim)
    }
    const mid=(z+.69)*.5
    f.box([x,.277,side*mid],[.194,.551,z-.684],trim)
    f.box([x-.092,.532,side*mid],[.388,.09,z-.664],oak)
    f.box([x,2.062,side*mid],[.122,.081,z-.696],trim)
    const n=Math.ceil((z-.88)/1.32)
    for(let j=1;j<n;j++){
      const u=side*(.809+j*(z-.964)/n)
      f.box([x,1.5,u],[.095,1.932,.067],trim)
      f.box([x-.02,2.24,u],[.111,.335,.033],brass)
    }
    f.box([x-.007,1.181,side*.041],[.098,2.323,.071],trim)
    m.rod([x-.181,.913,.194*side],[x-.181,1.346,.194*side],.015,brass,12)
    for(const y of [.923,1.338])m.rod([x-.172,y,.194*side],[x+.031,y,.194*side],.019,brass)
  }
  for(const y of [.103,.702,2.231])f.box([x-.038,y,0],[.091,.153,1.528],trim)
  f.box([x-.029,.386,0],[.056,.611,1.512],wainscot)
  f.box([x-.298,.008,0],[.994,.016,1.65],0x3e3934)
  for(let i=0;i<32;i++)f.box([x-.751+i*.029,.018,0],[.01,.007,1.595],0x544638)
  k.decal([x-.099,1.578,-.358],.392,.184,g=>{
    g.fillStyle='#233730';g.fillRect(0,0,396,176)
    g.strokeStyle='#efe2ba';g.lineWidth=6;g.strokeRect(12,11,372,154)
    g.fillStyle='#f0e5c7';g.textAlign='center'
    g.font='bold 77px Georgia';g.fillText('OPEN',198,113)
  },[0,-quarter,0],k.static,396,176)
  m.rod([x-.165,2.386,-.462],[x-.165,2.186,-.462],.009,brass)
  revolved(m,x-.165,2.11,-.462,[[0,.12],[.037,.097],[.053,.026],[.074,.007],[.068,0],[.052,.026],[.035,.08],[.012,.089]],brass)
  m.oval([x-.165,2.113,-.462],[.014,.023,.014],brass)
  if(s.shades){
    const n=Math.ceil(z*2/.371),w=2*z/n
    for(let i=0;i<n;i++){
      const a=-z+(i+.5)*w,c=s.shades[i%s.shades.length]
      f.box([x+.768,2.449,a],[1.615,.025,w+.003],c,[0,0,-.178])
      f.box([x+1.548,2.236,a],[.035,.185,w+.003],c)
      f.oval([x+1.548,2.155,a],[.026,.118,w*.498],c,undefined,false)
    }
  }
  k.mark('exit',[x-.14,1.308,0],'Return to the street',['@exit'],undefined,6.18)
  skyline(k)
  return surface
}

export function pendant(k:RoomKit,x:number,y:number,z:number,color:number,scale=1){
  const m=k.hardware,f=k.carpentry,l=k.lightbulbs
  f.rod([x,y+.122*scale,z],[x,k.ceiling,z],.0115,iron)
  m.rod([x,k.ceiling-.062,z],[x,k.ceiling,z],.069,iron,15,.116)
  m.rod([x,y+.126*scale,z],[x,y+.236*scale,z],.05*scale,brass,16)
  for(const h of [.147,.206,.219])m.rod([x,y+h*scale,z],[x,y+(h+.009)*scale,z],.054*scale,iron,16)
  const profile:[[number,number],...[number,number][]]=[[.001,.17],[.09,.168],[.134,.128],[.181,.055],[.251,.002],[.252,-.012],[.24,-.016],[.207,.004]]
  revolved(f,x,y,z,profile.map(([a,b])=>[a*scale,b*scale]),color)
  revolved(l,x,y,z,[[.001,.146*scale],[.12*scale,.108*scale],[.195*scale,.014*scale],[.241*scale,-.012*scale]],white)
  l.oval([x,y,z],[.074*scale,.091*scale,.074*scale],white)
}

export function chalk(k:RoomKit,at:V,yaw:number,w:number,h:number,label:string,rows:string[][],tint='#25403b'){
  const x=at[0],y=at[1],z=at[2]
  const plank=new Form()
  plank.box(at,[w+.086,h+.087,.073],0x8e5837,[0,yaw,0])
  k.mesh(plank)
  k.decal([x+.04*Math.sin(yaw),y,z+.04*Math.cos(yaw)],w,h,g=>{
    const r=seeded(label.length*17+43)
    const W=g.canvas.width,H=g.canvas.height
    g.fillStyle=tint;g.fillRect(0,0,W,H)
    g.fillStyle='#fffff115'
    for(let j=0;j<1234;j++)g.fillRect(r()*W,r()*H,r()*18,r()*1.82)
    g.strokeStyle='#ede3bf';g.lineWidth=2;g.strokeRect(14,14,W-28,H-28)
    g.fillStyle='#fff6ce'
    g.textAlign='center'
    g.font='italic bold '+Math.min(135,H*.189)+'px Georgia'
    g.fillText(label,W*.5,H*.239,W*.874)
    g.beginPath();g.moveTo(55,H*.304);g.lineTo(W-55,H*.304);g.stroke()
    const step=H*.589/rows.length
    g.font='italic '+Math.min(step*.84,66)+'px Georgia'
    for(const [i,[left,right]]of rows.entries()){
      g.fillStyle='#fff8e6'
      g.textAlign='left';g.fillText(left,55,H*.34+step*(i+.747),W*.646)
      g.fillStyle='#e8c981'
      g.textAlign='right';g.fillText(right,W-55,H*.34+step*(i+.747),W*.22)
    }
  },[0,yaw,0],k.static,1024,Math.round(1024*h/w))
}

export function retailLight(k:RoomKit,w:World,weather:Conditions,night:boolean){
  const {interior,scene,sun,fill}=k
  const cloud=weather===1||weather===2
  interior.position.set(-1.115,2.6,.45)
  interior.color.setHex(0xffd7a5)
  interior.distance=12.32
  interior.intensity=night?38:cloud?27:16
  fill.intensity=night?.95:cloud?1.238:1.592
  sun.intensity=night?.12:cloud?1.671:5.413
  sun.shadow.bias=-.00021
  scene.environmentIntensity=night?.291:.379
  sun.shadow.normalBias=.0091
  const warm=k.scene.getObjectByName('back-light') as T.PointLight|undefined
  if(warm)warm.intensity=night?24:14
}
