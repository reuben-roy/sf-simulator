import {studioExterior} from './studio-front'
import {displayWindow} from './display-window'
import * as T from 'three'
import {coffeeFront} from './coffee-front'
import {eventFront} from './venue-exterior'
import {innes} from './bake-street'
import {rehearsalExterior} from './loft'
import {damage} from './structures/city'
import { type Front, fronts } from './fronts'
import { drawF,lettering,type Letter } from './lettering'
import {texture,type V} from './geometry'
import { Form,tau,trim,bulb,chrome,steel,type Finish,type Finishes } from './workshop'
import {distance,ground,seeded,type XY} from './terrain'
import type {World} from './world'

const css=(n:number)=>'#'+n.toString(16).padStart(6,'0')
function paintBoard(c:CanvasRenderingContext2D,spot:Front,letter:Letter){
  const market=spot.id==='grove'
  const ink=css(spot.trim),base=css(spot.base)
  const rand=seeded(927)
  c.fillStyle=base
  c.fillRect(0,0,2048,512)
  c.textAlign='center'
  c.strokeStyle=ink
  c.fillStyle=ink
  c.lineWidth=4
  c.strokeRect(14,15,2020,274)
  c.lineWidth=1.5
  c.strokeRect(22,23,2004,258)
  c.font='bold 204px Georgia'
  if(market){
    c.fillStyle='#fff1ce'
    const letters=' RESH PRODUCE'
    const cell=149
    for(let i=1;i<letters.length;i++){
      c.save()
      c.translate(127+i*cell,231+Math.sin(i*15)*1.86)
      c.rotate(rand()*.024-.012)
      c.fillStyle='#0d2823'
      c.fillText(letters[i],3,5,144)
      c.fillStyle='#f0d7a3'
      c.fillText(letters[i],0,0,144)
      c.restore()
    }
    c.save()
    c.translate(58,63)
    c.scale(.82,.881)
    if(letter==='missing'){
      c.globalAlpha=.091
      drawF(c,'cream')
    }else if(letter==='temporary'){
      c.fillStyle='#cdab70';c.fillRect(-8,-23,184,234)
      c.fillStyle='#153636';c.textAlign='left';c.font='bold 241px Arial';c.fillText('F',1,184)
      c.fillStyle='#fdf2d9aa';c.fillRect(53,-35,62,31);c.fillRect(54,193,63,31)
    }else drawF(c,letter==='class'?'gilded':letter)
    c.restore()
  }else{
    c.font=(spot.id==='bread'?'italic bold ':'bold ')+'226px '+(['night','workshop'].includes(spot.id)?'Arial':'Georgia')
    c.fillText(spot.name,1024,224,1846)
  }
  c.fillStyle=base
  c.fillRect(0,302,2048,117)
  c.font='bold 78px Georgia'
  c.fillStyle=ink
  c.fillText(market?'P I L A R ’ S    M A R K E T     •     E S T .   2 0 1 5':spot.line,1024,390,1810)
  c.fillStyle='#f2e5c7'
  c.fillRect(0,427,515,84)
  c.fillStyle=base
  c.font='bold 53px Arial'
  c.fillText(spot.id==='mission'?'UPSTAIRS':'O P E N',254,491,460)
  c.fillStyle='#1c2a2b'
  c.fillRect(516,427,1532,85)
  c.fillStyle='#ffebb8'
  c.font='italic bold 57px Georgia'
  const local=market?['Oranges   3 / $2','Peaches   $2 / lb','Local apples   $2']:['Today','Specials',spot.line]
  for(let i=0;i<3;i++)c.fillText(local[i],772+i*510,492,471)
  // Paint rubbed down to the wood along the upper trim.
  for(let i=0;i<8200;i++){
    const x=rand()*2048,y=rand()*410
    c.fillStyle=rand()<.54?'#081d201c':'#ccad7f14'
    c.fillRect(x,y,rand()**3*23+1,1+rand()*2)
  }
}

function buildFront(f:Front,palette:Finishes) {
  const root=new T.Group()
  root.position.set(f.center[0],f.level,f.center[1])
  root.rotation.y=f.angle
  if(f.id==='cafe')return coffeeFront(f,palette,root)
  if(f.id==='hall'||f.id==='banquet')return eventFront(f,palette,root)
  const timber=new Form(),glazing=new Form(),text=new Form()
  let style:Letter='missing'
  const art=texture(c=>paintBoard(c,f,style),2048,512)
  const paint=new T.MeshLambertMaterial({map:art,side:T.DoubleSide,emissiveMap:art,emissive:0xffffff,emissiveIntensity:.136})
  const wood:Finish=[f.base,-2],gold:Finish=[f.trim,.413],oak:Finish=[0x896142,-2]
  const w=f.width-.048,h=3.13
  const label=(x:number,y:number,z:number,width:number,height:number,u:number,v:number,span:number,length:number,angle=0)=>{
    text.grid(1,1,(s,t)=>[x+width*(s-.5)*Math.cos(angle),y+(t-.5)*height,z-width*(s-.5)*Math.sin(angle)],0xffffff,(s,t)=>[(u+span*s)/2048,1-(v+length*(1-t))/512])
  }
  const rand=seeded(f.house[0]*12457)
  const market=f.id==='grove',kin=f.id==='mina',club=f.id==='night'||f.id==='jazz',plain=f.id==='mission'
  const through=market||kin||f.id==='bread'||f.id==='workshop'
  const cornice=(y:number,l:number,reach:number,c:Finish)=>timber.box([0,y,reach*.5+.007],[w,l,reach],c)
  if(!through)cornice(1,.5,.03,trim)
  cornice(-.953,2.203,.385,[0x928477,-.15])
  cornice(.26,.363,.327,wood)
  cornice(.468,.069,.375,gold)
  cornice(2.358,.127,.405,wood)
  cornice(2.421,.025,.448,gold)
  cornice(2.765,.624,.41,wood)
  cornice(3.102,.103,.52,wood)
  cornice(h+.038,.065,.549,gold)
  if(!plain)label(0,2.761,.428,Math.min(w-.204,8.82),.578,0,0,2048,300)
  if(f.id!=='grove'){
    const depth=(x:number)=>f.level-ground(f.center[0]+Math.cos(f.angle)*x+Math.sin(f.angle)*.894,f.center[1]-Math.sin(f.angle)*x+Math.cos(f.angle)*.894)
    for(const s of [-1,1]){
      const d=depth(s*1.27)
      if(d<.224)continue
      const count=Math.min(5,Math.ceil(d/.156))
      for(let a=0;a<count;a++)timber.box([s*.671,-d*(.5+a/count*.5),.39+.287*a],[1.34,d*(1-a/count),.297],a%2?0xada797:0xc0bdb3)
    }
  }
  const door=1.47
  for(const s of [-1,1]){
    const bays=Math.max(1,Math.floor((w-1.6)/4.3))
    const step=(w-door-.21)*.5/bays
    for(let i=0;i<=bays;i++){
      const x=s*(door*.5+i*step)
      timber.box([x,1.151,.246],[.146,2.303,.345],wood)
      timber.box([x,.322,.263],[.214,.67,.422],wood)
      timber.box([x,2.26,.256],[.205,.185,.418],gold)
      timber.box([x,1.433,.426],[.027,1.571,.015],gold)
      if(i===bays)break
      const mid=x+s*step*.5
      if(!through)timber.box([mid,1.406,.026],[step,1.878,.057],plain?0x222729:0x161b19)
      if(kin||f.id==='hotel'){
        const shade=kin?0x502c20:0x363031
        if(!through)timber.box([mid,1.426,.079],[step-.16,1.839,.05],shade)
        for(let j=0;j<18;j++){
          const xx=mid-step*.47+j*step*.055
          const edge=kin?j<2||j>15:j<4||j>13
          if(edge)timber.box([xx,1.47,.138],[step*.065,1.916,.05],j%2?(kin?0x9a523d:0x8d806d):0x56382c)
          else if(!through)timber.box([xx,1.422,.125],[.012,1.87,.023],0x49352e)
        }
        for(let j=0;j<2;j++){
          const xx=mid+step*(j-.5)*.346
          timber.box([xx,.827,.153],[.431,.471,.057],oak)
          timber.box([xx,.827,.19],[.321,.39,.016],kin?0x96342c:0x67736e)
        }
        timber.box([mid,.775,.228],[step*.77,.078,.152],oak)
        timber.box([mid,.689,.277],[step*.771,.157,.018],kin?0xd3b586:0xb6aea0)
        for(let j=0;j<4;j++){
          const xx=mid+(j-1.5)*.385
          timber.oval([xx,.856,.243],[.139,.053,.066],0xd8d2b5,undefined,false)
          timber.rod([xx+.07,.893,.23],[xx+.21,.919,.23],.005,oak)
        }
        timber.rod([mid,.799,.186],[mid,1.356,.186],.024,gold)
        timber.rod([mid,1.22,.189],[mid,1.383,.189],.158,[0xe7a455,2.415],14,.117)
        timber.oval([mid,1.234,.191],[.154,.038,.149],[0xfabe73,2.477])
        for(let j=0;j<8;j++)timber.box([mid,2.312-.027*j,.183],[step-.163,.013,.045],oak)
      }else if(!through)for(let j=0;j<3;j++){
        const y=.573+j*.404
        timber.box([mid,y,.147],[step-.107,.038,.245],oak)
        const n=Math.floor((step-.16)/.147)
        for(let k=0;k<n;k++){
          const pos=mid-step*.5+.158+.144*k
          const height=(.13+rand()*.153)*(club?1.07:1)
          const col=[0x7b4f32,0x92573b,0x775433,0x546044,0xb69560,0x636042,0xc4a180,0x865131,0xc0ac7e][Math.floor(rand()*9)]
          if(plain)continue
          if(club){
            timber.rod([pos,y+.012,.144],[pos,y+height,.144],.047,club&&k%2?0x314839:col,6)
            timber.rod([pos,y+height,.144],[pos,y+height+.056,.144],.034,col,5,.019)
            timber.box([pos,y+height*.48,.195],[.074,height*.416,.013],k%3?0xd8c390:0x994639)
          }else{
            timber.box([pos,y+.016+height*.5,.153],[.119,height,.121],col)
            timber.box([pos,y+.017+height*.516,.217],[.118,height*.23,.009],k%4?0xd2c68e:0x904032)
          }
        }
      }
      const panes=Math.ceil(step/1.57)
      for(let j=0;j<=panes;j++)timber.box([mid+step*(j/panes-.5),1.432,.319],[.043,1.843,.064],wood)
      timber.box([mid,1.966,.343],[step,.05,.064],wood)
      glazing.grid(2,2,(u,v)=>[mid+(u-.5)*step,.485+v*1.86,.297],[0x243a36,.29])
      for(let j=0;j<2;j++){
        const xx=mid+(j-.5)*step*.56
        timber.rod([xx,2.32,.18],[xx,2.192,.18],.009,trim)
        timber.oval([xx,2.145,.18],[.108,.086,.092],bulb,undefined,false)
      }
    }
    if(through){
      for(const u of [.033,.604])timber.box([s*u,1.252,.161],[.067,2.266,.097],wood)
      timber.box([s*.314,.298,.151],[.631,.612,.125],wood)
      timber.box([s*.314,2.228,.153],[.631,.175,.12],wood)
    }else{
      timber.box([s*.314,1.121,.14],[.614,2.29,.096],wood)
      timber.box([s*.314,1.378,.196],[.528,1.556,.026],0x142729)
    }
    glazing.box([s*.314,1.378,.216],[.527,1.555,.01],[0x1c3031,.31])
    for(const h of [1.68,1.18,.723])timber.box([s*.314,h,.224],[.53,.027,.022],wood)
    timber.rod([s*.077,.789,.31],[s*.077,1.19,.31],.013,gold)
    for(const h of [.805,1.176])timber.rod([s*.077,h,.21],[s*.077,h,.31],.012,gold)
    timber.box([s*.314,.273,.201],[.548,.281,.039],oak)
    timber.box([s*.314,.063,.209],[.615,.119,.049],steel)
  }
  label(.335,1.511,.242,.446,.119,0,427,508,83)
  timber.box([0,.012,.365],[1.462,.092,.421],steel)
  if(!plain){
    const projection=market?.97:club?.52:.822
    const awning=(u:number,v:number):V=>[(u-.5)*w,2.508-.26*v-.027*Math.sin(v*Math.PI),.388+projection*v]
    const count=2*Math.round(w/.58)+1
    for(let i=0;i<count;i++){
      const cloth:Finish=[i%2&&!club&&f.id!=='hotel'?(market?0xebe3bd:f.id==='workshop'?0xa6482c:0xdbb789):f.base,-.115]
      timber.grid(1,3,(u,v)=>awning((u+i)/count,v),cloth)
      timber.grid(4,1,(u,v)=>{
        const a=awning((u+i)/count,1)
        a[1]-=v*(.049+.054*Math.sin(u*Math.PI))
        return a
      },cloth)
    }
    timber.box([0,2.16,.405+projection],[Math.min(6.9,w*.703),.193,.024],wood)
    label(0,2.16,.419+projection,Math.min(4.8,w*.695),.183,0,302,2048,117)
    for(const s of [-1,1]){
      timber.rod([s*(w*.5-.093),1.855,.349],[s*(w*.5-.093),2.241,projection+.368],.015,steel)
      const n=Math.round(w/2)
      for(let i=1;i<=n;i++){
        const x=s*(.07+.891*i)
        if(x>=w/2)break
        timber.rod([x,3.145,.469],[x,3.205,.874],.015,trim)
        timber.oval([x,3.154,.883],[.103,.065,.103],wood,undefined,false)
        timber.oval([x,3.108,.883],[.088,.029,.088],bulb,undefined,false)
      }
    }
  }
  if(market){
    for(const s of [-1,1]){
      for(let i=0;i<3;i++){
        const x=s*(1.463+.895*i)
        const wx=f.center[0]+Math.cos(f.angle)*x+Math.sin(f.angle)*.974
        const wz=f.center[1]-Math.sin(f.angle)*x+Math.cos(f.angle)*.974
        const dy=ground(wx,wz)-f.level+.13
        const hue=[[0xe89b18,0xf6bb23,0xd97c13],[0xe86835,0xbd4122,0xe79740],[0x8aa341,0xbeca46,0x9ba83f]][s>0?i:(i+2)%3]
        for(const dir of [-1,1]){
          for(const k of [-1,1])timber.box([x+k*.351,dy+.44,.954+dir*.312],[.058,.856,.054],oak)
          for(let j=0;j<5;j++)timber.box([x,dy+.126+j*.161,.945+.327*dir],[.868,.135,.029],oak)
          for(let j=0;j<4;j++)timber.box([x+dir*.398,dy+.111+j*.209,.945],[.044,.166,.61],oak)
        }
        timber.box([x,dy+.735,.958],[.783,.08,.586],trim)
        for(let row=0;row<4;row++)for(let col=0;col<6;col++){
          const a=x+(col-2.5)*.129+rand()*.014,b=.719+row*.155
          const h=dy+.842+Math.sin(col*.63)*.059+rand()*.022
          timber.oval([a,h,b],[.068,.065,.068],hue[Math.floor(rand()*3)],undefined,false)
          if(col%2===0)timber.oval([a+.014,h+.059,b],[.037,.007,.018],0x435739,[0,rand()*3,.18],false)
        }
        timber.box([x,dy+.677,1.295],[.67,.121,.032],trim)
        label(x,dy+.677,1.315,.657,.113,517+i*510,427,510,85)
      }
    }
    for(const x of [-3.572,-3.398])timber.rod([x,3.036,.5],[x,2.91,.5],.008,chrome)
  }
  if(kin)for(const x of [-5.89,-4.41,-2.92,-1.386,1.386,2.92,4.41,5.89]){
    timber.rod([x,2.354,.978],[x,1.909,.978],.012,trim)
    timber.oval([x,1.946,.978],[.178,.241,.179],[0xb22617,2.43])
    for(const y of [1.706,2.178])timber.box([x,y,.978],[.136,.049,.147],gold)
    for(let n=0;n<7;n++){
      const y=n/3-1,r=.18*Math.sqrt(1-y*y)
      timber.line(14,t=>[x+r*Math.cos(t*tau),1.946+.234*y,.978+r*Math.sin(t*tau)],.004,wood,3)
    }
    timber.rod([x,1.71,.978],[x,1.56,.978],.014,gold)
  }
  if(club)for(let i=-w/2+.23;i<w/2;i+=.196)timber.oval([i,3.115,.518],[.031,.031,.028],bulb,undefined,false)
  if(plain)rehearsalExterior(root,timber,glazing)
  if(f.id==='workshop')studioExterior(root,timber,f,palette.air)
  root.add(timber.mesh(palette.paint,'front'),glazing.mesh(palette.glass,'display',false),text.mesh(paint,'letters',false))
  root.name=f.id
  if(through)displayWindow(root,f.id,palette,w-.115,2.346,true)
  const windowCase=f.id==='bread'?innes(root,palette):undefined
  return {
    root,
    update(w:World){
      windowCase?.(w)
      const letter=lettering(w)
      if(!market||style===letter)return
      style=letter
      paintBoard(art.image.getContext('2d')!,f,style)
      art.needsUpdate=true
    },
  }
}
export function shops(palette:Finishes){
  const layer=new T.Group()
  const visible=new Map<Front,ReturnType<typeof buildFront>>()
  function visit(x:number,z:number,w:World){
    const at:XY=[x,z]
    for(const f of fronts){
      let front=visible.get(f)
      const show=distance(f.center,at)<145&&!damage?.closed.has(f.id)
      if(show&&!front){
        front=buildFront(f,palette)
        visible.set(f,front)
        layer.add(front.root)
      }
      if(front){
        front.root.visible=show
        if(show)front.update(w)
      }
    }
  }
  return {layer,visit}
}
