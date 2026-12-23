import * as T from 'three'
import {hands} from './grip'
import type {V} from './geometry'
import {Form, type Finish, type Finishes, add, steel, trim, rubber, chrome, leather, marker, stop, tau} from './workshop'
import type { VehicleState } from './driving'

export const saddleEye:V=[0,1.515,-.253]
const tape:Finish=[0x16181c,-.078],ink:Finish=[0x1d252a,.45]
export function handlebars(palette:Finishes) {
  const group=new T.Group()
  const b=new Form()
  b.rod([0,.786,.34],[0,1.042,.265],.022,steel,14)
  for(const h of [.815,.832,.948,.972]){
    const z=.34-(h-.786)*.293
    b.rod([0,h,z],[0,h+.013,z-.0038],.029,h===.948?chrome:ink,16)
  }
  b.rod([-.055,.743,.382],[.055,.743,.382],.022,ink,12)
  b.rod([0,.74,.382],[0,.886,.312],.026,steel,14)
  b.rod([0,.953,.311],[0,.962,.392],.012,trim)
  b.oval([0,.957,.39],[.044,.037,.043],chrome)
  b.rod([0,.957,.423],[0,.957,.432],.032,0xd8e2dd,16)
  b.rod([0,.85,.341],[0,.896,.341],.029,ink,14)
  b.rod([0,1.041,.265],[0,1.089,.387],.024,trim,14)
  b.rod([-.049,1.089,.387],[.049,1.089,.387],.029,trim,16)
  for(const s of [-1,1]){
    const pipe=(p:number):V=>[s*(.029+p*.341),1.089+.031*Math.sin(p*1.24),.387-.071*p**1.3]
    b.line(14,t=>[s*(.046+.015*t),.743-.401*t,.382+.158*t**1.57],.019,steel,12)
    b.rod([s*.035,.704,.391],[s*.049,.706,.391],.022,trim,11)
    b.line(15,pipe,.0165,ink,14)
    b.rod(pipe(.616),pipe(.997),.021,tape,14)
    for(const t of [.618,.661,.975])b.rod(pipe(t),pipe(t+.012),.022,t===.661?steel:trim,12)
    b.rod(pipe(.487),pipe(.561),.0215,trim,14)
    b.rod(pipe(.562),pipe(.576),.022,chrome,14)
    b.path([pipe(.52),add(pipe(.52),[0,.004,.049]),add(pipe(.789),[0,.004,.063]),add(pipe(.95),[0,.007,.053])],.009,steel,9,.006)
    const lever=add(pipe(.52),[0,.004,.049])
    b.rod(add(lever,[0,-.013,0]),add(lever,[0,.012,0]),.013,trim,13)
    b.rod(add(lever,[0,.012,0]),add(lever,[0,.014,0]),.008,steel,11)
    b.box(add(lever,[0,.0146,0]),[.009,.001,.0023],ink)
    const cable=(t:number):V=>[s*(.2063-.21*t),1.118-.253*t**2,.408+.133*Math.sin(t*Math.PI)-.066*t]
    b.rod(lever,cable(.076),.0072,steel,9)
    b.line(18,cable,.0042,rubber)
    b.line(9,t=>[s*(.201-.153*t),1.098-t*.391,.353+.137*Math.sin(t*3.13)+t*.038],.0032,rubber)
    b.rod([s*.208,1.091,.359],[s*.21,1.115,.364],.009,trim,9)
    for(let j=0;j<3;j++){
      const t=.014*j
      b.rod(cable(.037+t),cable(.047+t),.008,ink,9)
    }
    b.oval(add(pipe(.95),[0,.007,.053]),[.008,.009,.009],steel,undefined,false)
    b.rod(pipe(1),add(pipe(1),[s*.007,0,0]),.0202,trim,12)
    b.rod(pipe(.08),pipe(.09),.028,steel,12)
    b.rod(pipe(.137),pipe(.146),.019,trim,12)
  }
  b.oval([-.166,1.154,.363],[.032,.025,.031],[0xa58555,.8])
  b.rod([-.166,1.12,.363],[-.166,1.142,.363],.013,trim,8)
  b.rod([-.166,1.15,.36],[-.201,1.143,.305],.006,trim,7)
  b.oval([-.201,1.143,.305],[.011,.007,.017],trim)
  b.box([0,1.12,.357],[.12,.052,.126],trim,[-.69,0,0])
  const shell=b.mesh(palette.paint,'handlebars',false)
  group.add(shell)
  const screen=document.createElement('canvas')
  screen.width=288;screen.height=224
  const c=screen.getContext('2d')!
  const map=new T.CanvasTexture(screen)
  map.colorSpace=T.SRGBColorSpace
  const unit=new T.Mesh(new T.PlaneGeometry(.101,.092),new T.MeshBasicMaterial({map}))
  unit.rotation.set(.883,Math.PI,0,'XYZ')
  unit.position.set(0,1.149,.335)
  group.add(unit)
  let last=''
  function read(speed:number,metres:number){
    const text=speed+' '+Math.floor(metres/10)
    if(last===text)return
    last=text
    c.fillStyle='#101922';c.fillRect(0,0,288,224)
    c.fillStyle='#89dfc8';c.textAlign='center';c.font='bold 19px Arial';c.fillText('C I T Y    C Y C L E',144,32)
    c.fillStyle='#f3faff';c.font='bold 104px Arial';c.fillText(String(speed),144,133)
    c.font='22px Arial';c.fillText('MPH',144,161)
    c.fillStyle='#acd9dd';c.font='24px monospace';c.fillText((metres/1609).toFixed(2)+' mi',144,202)
    map.needsUpdate=true
  }
  return {group,read,dispose:()=>{map.dispose();unit.material.dispose()}}
}

export function cycle(palette:Finishes,id:number) {
  const root=new T.Group()
  const frame=new Form()
  const alloy:Finish=[0x2a6763,.78]
  const bottom:V=[0,.328,-.112],saddle:V=[0,.952,-.277],head:V=[0,.879,.333]
  frame.rod(bottom,saddle,.028,alloy,12)
  frame.rod(bottom,head,.042,alloy,12)
  frame.rod([0,.812,-.25],head,.024,alloy,12)
  frame.rod([0,.788,.367],[0,.943,.302],.034,alloy,12)
  frame.rod([0,.880,-.26],[0,.98,-.28],.019,steel,12)
  frame.oval([0,.967,-.266],[.089,.032,.14],leather)
  for(const side of [-1,1]){
    frame.rod([side*.061,.339,-.568],bottom,.015,alloy)
    frame.rod([side*.061,.339,-.568],[0,.774,-.239],.014,alloy)
    frame.rod([side*.09,.315,-.111],[side*.094,.31,-.565],.006,trim)
    frame.rod([side*.09,.41,-.111],[side*.094,.372,-.565],.005,trim)
  }
  frame.oval([0,.896,-.355],[.037,.017,.025],stop)
  frame.rod([-.113,.338,-.116],[.113,.338,-.116],.016,steel)
  const wheels=[-.568,.54].map(z=>{
    const b=new Form()
    const p=(t:number,d:number,x=0):V=>[x,Math.cos(t*tau)*d,Math.sin(t*tau)*d]
    b.line(48,t=>p(t,.32),.022,tape,9)
    b.line(40,t=>p(t,.298),.009,steel,6)
    for(let i=0;i<24;i++)b.rod(p(i/24,.296),p((i+3)/24,0,i%2?.032:-.032),.0015,steel,3)
    b.rod([-.061,0,0],[.061,0,0],.021,trim,8)
    b.rod(p(.21,.22),p(.26,.22),.009,marker)
    const wheel=b.mesh(palette.paint,'bike wheel')
    wheel.position.set(0,.342,z)
    root.add(wheel)
    return wheel
  })
  const crank=new Form()
  for(const s of [-1,1]){
    crank.rod([s*.082,0,0],[s*.082,0,s*.157],.012,steel)
    crank.box([s*.128,0,s*.157],[.094,.019,.068],rubber)
  }
  const pedals=crank.mesh(palette.paint,'pedals')
  pedals.position.set(...bottom)
  const bars=handlebars(palette)
  const arms=hands(palette,true,id)
  root.add(arms.root)
  root.add(frame.mesh(palette.paint,'bike frame'),bars.group,pedals)
  function animate(v:VehicleState,eyes:boolean,time:number){
    arms.root.visible=eyes
    if(eyes)arms.pose(v.steer,time)
    bars.read(Math.round(Math.abs(v.speed)*2.23694),v.metres)
    bars.group.rotation.y=v.steer
    bars.group.position.set(-.34*Math.sin(v.steer),0,.34*(1-Math.cos(v.steer)))
    pedals.rotation.x=v.spin*1.34
    wheels[1].position.set(.2*Math.sin(v.steer),.342,.34+.2*Math.cos(v.steer))
    wheels.forEach((wheel,i)=>wheel.rotation.set(v.spin/.342,i?v.steer:0,0,'YXZ'))
  }
  return {root,animate,destroy:()=>{bars.dispose();root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()});root.removeFromParent()}}
}
