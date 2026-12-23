import {mirrorSet} from './mirrors'
import * as T from 'three'
import {interiorStyle,digitalDashboard,vintageDashboard,type Trim} from './instruments'
import type {Body} from './lineup'
import {fracturedGlass} from './laminate'
import {hands} from './grip'
import type { V } from './geometry'
import { Form, type Finishes, type Finish, leather, rubber, chrome, trim, steel, add, between, tau } from './workshop'
import type { VehicleState } from './driving'

const vinyl:Finish=[0x17191c,-.078], fabric:Finish=[0x34383b,-.045],black:Finish=[0x090b0c,.04]
const seam:Finish=[0x48494b,.16], smoked:Finish=[0x27292b,.42]
const driver=.379
const screenGlass:Finish=[0x27313a,.34]
export const seat:V=[driver,1.23,-.246]
const bar:V=[driver,.869,.316]

function dashPanel(f:Form,paint:Finish,style:Trim) {
  const truck=style==='utility',ev=style==='electric'
  const vintage=style==='classic'
  const accent:Finish=ev?[0xbab4a6,.09]:vintage?[0x764832,.19]:truck?[0x5b666a,.44]:vinyl
  // Piano black cowl, hood and two fender creases seen through the screen.
  const hood=(u:number,v:number):V=>{
    const k=u*2-1
    return [k*((truck?.977:.88)-.09*v**4),.926+(truck?.065:ev?-.066:0)-.086*v-.089*v**3-.056*k*k+(truck?.058:.016)*Math.exp(-((Math.abs(k)-.72)**2)*133),1.018+(truck?1.59:ev?1.02:1.23)*v-.08*k*k]
  }
  f.grid(40,16,hood,paint)
  for(const s of [-1,1]){
    f.line(17,t=>hood(.5+s*.431,t),.0024,trim,4)
    f.line(12,t=>add(hood(.5+s*.358,t),[0,.002,0]),.0022,paint,5)
    f.line(7,t=>[s*(.77+.03*t),.915-.034*t,1.1-.836*t],.024,vinyl)
    const side=(t:number):V=>[s*(.818-.174*t+.028*Math.sin(Math.PI*t)),.874+t*.633,1.118-t*.71]
    f.line(10,side,.053,vinyl,10)
    f.line(10,t=>add(side(t),[-.023*s,0,-.009]),.049,fabric,10)
    f.line(10,t=>add(side(t),[-.066*s,.005,-.022]),.006,vinyl,5)
    f.line(10,t=>add(side(t),[.021*s,-.009,-.038]),.021,black,5)
    f.box([s*.825,.756,-.177],[.116,.405,1.914],vinyl)
    f.box([s*.77,.859,-.16],[.033,.04,1.67],leather)
    f.rod([s*.765,.819,.508],[s*.756,.779,-.596],.006,steel,4)
    f.rod([s*.819,.876,-.622],[s*.71,1.504,-.61],.07,vinyl)
    f.rod([s*.68,1.466,-.794],[s*.647,1.492,.411],.044,rubber,9)
  }
  f.box([0,1.548,-.42],[1.54,.097,1.78],vinyl)
  f.rod([-.69,1.495,.422],[.69,1.495,.422],.035,black,8)
  f.rod([-.681,1.475,.373],[.681,1.475,.373],.041,leather,10)
  f.grid(28,7,(u,v)=>{
    const k=u*2-1
    return [k*.838,.905+.035*Math.sin(v*2.6)-.047*k*k,.43+.693*v-.094*k*k]
  },leather)
  f.box([0,.716,.626],[1.62,.402,.46],vinyl)
  if(truck){
    f.box([-.456,.866,.399],[.485,.145,.072],trim)
    f.rod([-.645,.871,.348],[-.275,.871,.348],.023,accent,12)
    for(const x of [-.65,-.28])f.rod([x,.871,.345],[x,.879,.429],.031,leather,9)
    f.box([.025,.941,.765],[.385,.031,.169],rubber)
  }else if(ev||vintage){
    f.box([0,.863,.397],[1.52,.119,.057],accent)
    f.rod([-.747,.88,.366],[.74,.88,.366],.007,ev?leather:chrome,6)
    if(vintage)for(let j=0;j<12;j++){
      const y=.817+.0076*j
      f.line(12,t=>[-.72+t*.53,y+.004*Math.sin(t*12+j*1.14),.368],.0016,0x513324,4)
    }
  }
  f.line(22,t=>[(t-.5)*1.6,.883-.052*(2*t-1)**2,.419-.021*Math.sin(t*3.142)],.041,leather,8)
  for(let z=0;z<3;z++)f.line(20,t=>[(t-.5)*1.44,.947-.037*(2*t-1)**2,.868+z*.012],.004,black,4)
  for(const p of [-.64,-.112,.087,.691]){
    f.box([p,.795,.413],[.15,.102,.047],trim)
    for(let k=0;k<7;k++)f.box([p,.755+k*.013,.388],[.121,.004,.016],smoked)
    f.box([p,.805,.375],[.031,.014,.019],steel)
  }
  f.rod([-.723,.72,.384],[.713,.72,.384],.0088,steel,6)
  f.rod([-.724,.709,.395],[.714,.709,.395],.006,black,6)
  f.box([-.004,.766,.378],[.045,.062,.031],rubber)
  f.face([-.016,.759,.3615],[.016,.759,.3615],[0,.785,.3615],[0,.785,.3615],0xb63830)
  // Hooded binnacle and recessed center display.
  f.oval([driver,.899,.628],[.262,.152,.197],vinyl)
  f.box([driver,.893,.497],[.482,.209,.102],rubber,[.251,0,0])
  f.grid(28,3,(u,v)=>[driver+(u-.5)*.479,.924+.118*Math.sqrt(Math.max(0,1-(u*2-1)**4))-.019*v,.455+v*.22],leather)
  f.line(32,u=>[driver+(u-.5)*.478,.924+.118*Math.sqrt(Math.max(0,1-(u*2-1)**4)),.446],.009,trim,6)
  f.box([-.082,.937,.405],[.338,.194,.053],trim,[.222,0,0])
  f.box([-.082,.937,.401],[.329,.183,.052],screenGlass,[.222,0,0])
  f.box([-.082,.856,.451],[.23,.036,.041],vinyl,[.222,0,0])
  for(const s of [-1,1]){
    f.rod([-.079+.132*s,.816,.431],[-.079+.132*s,.816,.387],.019,steel,12)
    f.rod([-.079+.132*s,.816,.422],[-.079+.132*s,.816,.385],.016,trim,12)
  }
  // Outside seals, defroster and wiper pivots.
  f.line(18,u=>[(u-.5)*1.616,.918-.023*(2*u-1)**2,1.138-.068*(u*2-1)**2],.023,vinyl,6)
}

function wheel(f:Form,style:Trim){
  const handwheel=(a:number,r:number,z:number):V=>[Math.sin(a)*r,Math.cos(a)*r,z]
  const point=(t:number,r:number,z:number)=>handwheel(t*tau,r,z)
  f.line(72,t=>point(t,.176,0),style==='classic'?.0124:style==='utility'?.022:.0188,style==='classic'?[0x673820,.22]:vinyl,12)
  if(style==='electric')f.line(48,t=>point(t,.168,-.016),.0038,[0xaaa69c,.52],4)
  f.line(52,t=>point(t,.159,-.003),.002,smoked,5)
  f.line(58,t=>point(t,.164,-.013),.0011,seam,4)
  for(let i=0;i<141;i++){
    const t=i/141
    f.rod(point(t,.166,-.0151),point(t+.0034,.161,-.0122),.00056,0x80786a,3)
  }
  for(const s of [-1,1]){
    f.box([s*.111,-.007,.002],[.132,.057,.026],trim,[0,0,-s*.069])
    f.line(8,t=>[s*(.057+t*.104),-.041+.011*t,-.012],.005,steel,6)
    f.rod([s*.027,-.032,0],[s*.017,-.169,.006],.018,smoked,7,.011)
    f.rod([s*.044,-.049,-.004],[s*.026,-.158,-.003],.004,steel,6)
    f.oval([s*.107,-.002,-.012],[.037,.024,.007],black,undefined,false)
    for(let j=-1;j<=1;j++){
      f.box([s*.111,.001+.011*j,-.0193],[.034,.009,.004],rubber)
      f.box([s*.111,.001+.011*j,-.0217],[.009,.0015,.001],0xd0d1cb)
    }
  }
  if(style==='utility')f.box([0,-.006,-.005],[.148,.106,.063],leather)
  else f.oval([0,-.008,-.006],[.083,.076,.035],leather)
  f.oval([0,.003,-.04],[.023,.023,.002],steel)
  f.oval([0,.003,-.042],[.02,.02,.0017],trim)
  f.rod([-.01,.013,-.0445],[.01,-.006,-.0445],.0028,chrome,6)
  f.rod([0,.005,-.0446],[.009,.014,-.0445],.0026,chrome,6)
}

function screen(w:number,h:number,width:number,height:number,p:V,tilt:number){
  const sheet=document.createElement('canvas')
  sheet.width=w;sheet.height=h
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.minFilter=T.LinearFilter
  map.generateMipmaps=false
  const pane=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:false}))
  pane.position.set(...p)
  pane.rotation.set(tilt,Math.PI,0,'XYZ')
  return {pane,map,c:sheet.getContext('2d')!}
}

function gauges(c:CanvasRenderingContext2D,mph:number,reverse:boolean,metres:number,rpm:number,gear:string,style:Trim){
  const truck=style==='utility'
  c.fillStyle='#090f16'
  c.fillRect(0,0,992,342)
  for(const x of [202,790]){
    c.save();c.translate(x,173)
    c.strokeStyle=truck?'#ab9570':'#343a44';c.lineWidth=truck?11:8
    c.beginPath();c.arc(0,0,151,0,tau);c.stroke()
    c.textAlign='center';c.textBaseline='middle'
    const a0=.74*Math.PI,span=1.52*Math.PI
    const dial=x<400
    for(let i=0;i<=40;i++){
      const angle=a0+span*i/40
      const cos=Math.cos(angle),sin=Math.sin(angle)
      c.strokeStyle=i>32&&dial?'#ee704a':'#d4dddc'
      c.lineWidth=i%5===0?5:2
      c.beginPath()
      const len=i%5===0?122:131
      c.moveTo(cos*len,sin*len)
      c.lineTo(cos*141,sin*141);c.stroke()
      if(i%5===0){
        c.fillStyle='#eeeeef'
        c.font='bold 21px Arial'
        c.fillText(String(dial?i/5:i*3),cos*102,sin*102)
      }
    }
    c.fillStyle='#a9b8c7'
    c.font='bold 15px Arial'
    c.fillText(dial?'RPM  ×  1000':'MPH',0,81)
    const angle=a0+span*(dial?rpm/8000:mph/120)
    c.strokeStyle='#ff5139';c.lineWidth=6
    c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(angle)*137,Math.sin(angle)*137);c.stroke()
    c.fillStyle='#7d8385'
    c.beginPath();c.arc(0,0,13,0,tau);c.fill()
    c.restore()
  }
  c.textAlign='center'
  c.fillStyle='#e3e9ee'
  c.font='bold 114px Arial';c.fillText(String(mph),494,184)
  c.font='21px Arial';c.fillText('mph',494,219)
  c.fillStyle=reverse?'#ffc648':'#81dad1'
  c.font='bold 30px Arial';c.fillText(gear,494,258)
  c.fillStyle='#e6edef';c.font='20px monospace';c.fillText((metres/1609.34).toFixed(1)+' mi',494,298)
}

function stereo(c:CanvasRenderingContext2D,street:string,route:string,clock:string,turn:string,on:boolean) {
  c.fillStyle='#101d23';c.fillRect(0,0,768,382)
  c.fillStyle='#192b33';c.fillRect(0,0,768,66)
  c.textAlign='left';c.font='bold 25px Arial';c.fillStyle='#ffcf80'
  c.fillText('S A N   F R A N C I S C O',35,45)
  c.textAlign='right';c.fillStyle='#f5efde';c.fillText(clock,733,45)
  c.fillStyle='#0b161d';c.fillRect(0,318,768,64)
  c.textAlign='left';c.font='bold 24px Arial';c.fillStyle='#9ab1b8'
  c.fillText('22°     A/C      AUTO',32,360)
  c.textAlign='right';c.fillStyle=on?'#ffcf80':'#9ab1b8'
  c.fillText(on?'♫  SUNDAY, SIDE A   ·   J':'RADIO OFF   ·   J',730,360)
  c.textAlign='left'
  c.fillStyle='#71d4bf';c.font='bold 30px Arial'
  c.fillText(route?turn||'ON ROUTE':'CURRENT STREET',34,128,700)
  c.fillStyle='#f9f9f2';c.font='bold 56px Arial';c.fillText(street,34,208,688)
  c.fillStyle='#b8c7ca';c.font='32px Arial';c.fillText(route||'Free drive',34,273,690)
}

export function cockpit(palette:Finishes,color:number,id:number,body:Body) {
  const style=interiorStyle(body)
  let fracture:ReturnType<typeof fracturedGlass>|undefined
  let severity=0
  const root=new T.Group(),dash=new Form(),ring=new Form()
  dashPanel(dash,[color,.69],style)
  const mirrors=mirrorSet(root,dash,[color,.69],body)
  const panel=dash.mesh(palette.paint,'dashboard',false)
  panel.receiveShadow=false
  root.add(panel)
  wheel(ring,style)
  const steering=new T.Group()
  steering.position.set(...bar)
  steering.rotation.x=.291
  const rim=ring.mesh(palette.paint,'steering',false)
  rim.receiveShadow=false
  steering.add(rim)
  const arms=hands(palette,false,id)
  root.add(steering,arms.root)
  const dial=screen(992,342,.432,.148,[driver,.953,.37],.18)
  const radio=screen(768,382,.312,.153,[-.082,.937,.367],.222)
  root.add(dial.pane,radio.pane)
  panel.name='cabin'
  const blades=[-1,1].map(side=>{
    const wiper=new Form()
    wiper.rod([0,0,0],[.261,.014,.006],.006,trim,5)
    wiper.rod([.026,.02,.006],[.566,.02,.006],.009,black,6)
    const pivot=new T.Group()
    pivot.position.set(side===1?.057:-.585,.94,1.137)
    pivot.rotation.x=-.966
    pivot.add(wiper.mesh(palette.paint,'wiper',false))
    root.add(pivot)
    return pivot
  })
  let lastData='',lastDisplay=''
  function animate(v:VehicleState,time:number,wet:boolean,street:string,destination:string,clock:string,turn:string,on:boolean,minutes:number){
    steering.rotation.z=-v.steer*1.68
    arms.pose(v.steer,minutes)
    const q=v.gearbox
    const damage=q?.windshield??0
    if(damage!==severity){
      if(fracture){
        fracture.removeFromParent();fracture.geometry.dispose();fracture.material.dispose()
        fracture=undefined
      }
      severity=damage
      if(damage){fracture=fracturedGlass(damage,id);root.add(fracture)}
    }
    const mph=Math.round(Math.hypot(v.speed,v.guided?0:q?.side??0)*2.23694)
    const rpm=!v.guided&&q?q.rpm:856+Math.min(4900,mph*85)
    const reverse=v.speed<-.09
    const gear=reverse?'R':v.guided||!q||style==='electric'?'D':'D '+Math.max(1,q.gear)
    const power=Math.round((v.guided?.25:q?Math.abs(q.gas)-q.braking*.87-(!q.gas&&mph>1?.147:0):0)*20)/20
    const data=[mph,gear,Math.round(rpm/83),Math.round(v.metres/160.934),style==='electric'?power:0].join()
    if(data!==lastData){
      if(style==='electric')digitalDashboard(dial.c,mph,gear,v.metres,power)
      else if(style==='classic')vintageDashboard(dial.c,mph,gear,v.metres,rpm)
      else gauges(dial.c,mph,reverse,v.metres,rpm,gear,style)
      dial.map.needsUpdate=true
      lastData=data
    }
    const display=[clock,destination,street,turn,on].join()
    if(lastDisplay!==display){
      stereo(radio.c,street,destination,clock,turn,on)
      radio.map.needsUpdate=true
      lastDisplay=display
    }
    for(const blade of blades)blade.rotation.z=.024+(wet?.71*(1-Math.cos(time*4.89)):0)
  }
  function destroy(){
    fracture?.geometry.dispose();fracture?.material.dispose()
    mirrors.dispose()
    dial.pane.material.dispose();radio.pane.material.dispose()
    dial.map.dispose();radio.map.dispose()
    root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    root.removeFromParent()
  }
  return {root,animate,reflect:mirrors.reflect,destroy}
}
