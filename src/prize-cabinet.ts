import * as T from 'three'
import {Form,tau} from './workshop'
import {chute} from './claw'
import {type V,texture} from './geometry'
import {colored,enamel,panelArt,object,softBox,glint} from './tabletop'
import {seeded} from './terrain'

const porcelain=0xfff1cf,paint=0xb52821,edge=0x2a3336,brass=0xc3853a
const trims=[0x78947b,0xc42d26,0x2b5363]
function title(s:string,c:string,sub:string){
  return panelArt(1536,312,g=>{
    const wash=g.createLinearGradient(0,0,0,312)
    wash.addColorStop(0,c);wash.addColorStop(.59,c);wash.addColorStop(1,'#1a2529')
    g.fillStyle=wash;g.fillRect(0,0,1536,312)
    g.fillStyle='#ebbe6e35'
    for(let j=0;j<38;j++){
      const t=j*tau/38
      g.beginPath();g.moveTo(768,148)
      g.lineTo(768+990*Math.cos(t),148+372*Math.sin(t))
      g.lineTo(768+990*Math.cos(t+.046),148+372*Math.sin(t+.046));g.fill()
    }
    for(const [w,p] of [[9,12],[3,24]]){
      g.lineWidth=w;g.strokeStyle='#ffd779';g.strokeRect(p,p,1536-2*p,312-2*p)
    }
    for(let j=0;j<3;j++){
      g.fillStyle=['#191c27','#b5721a','#ffefbf'][j]
      g.font='bold 196px Georgia';g.textAlign='center'
      g.fillText(s,778-5*j,207-5*j,1156)
      if(j===2)break
    }
    g.fillStyle='#ffe999';g.font='bold 46px Arial';g.fillText(sub,768,268,1039)
    for(const x of [103,1433]){
      g.fillStyle='#ffe5a2';g.beginPath()
      for(let j=0;j<10;j++){
        const a=tau*j/10-Math.PI/2,r=j%2?22:61
        g.lineTo(x+r*Math.cos(a),143+r*Math.sin(a))
      }
      g.closePath();g.fill()
    }
  },true)
}
function backPanel(){
  return panelArt(1536,1104,g=>{
    const fill=g.createLinearGradient(0,0,0,1110)
    fill.addColorStop(0,'#1b5059');fill.addColorStop(.52,'#49796e');fill.addColorStop(1,'#163c4e')
    g.fillStyle=fill;g.fillRect(0,0,1536,1104)
    const r=seeded(1996)
    for(let i=0;i<151;i++){
      const x=1536*r(),y=r()*761,k=4+12*r()
      g.fillStyle=['#fff2b3','#ffc570','#ebceb5','#ffc88c'][i%4]
      g.beginPath()
      for(let n=0;n<8;n++){
        const a=tau*n/8,b=n%2?.32:1
        g.lineTo(x+b*Math.cos(a)*k,y+b*Math.sin(a)*k*1.65)
      }
      g.fill()
    }
    g.fillStyle='#ffc778';g.beginPath();g.arc(806,507,307,0,tau);g.fill()
    for(let j=0;j<32;j++){
      const w=80+r()*134,x=Math.floor(j/2)*122-39,y=437+r()*237+j%2*223
      g.fillStyle=j%2?'#244d51':'#376564'
      g.fillRect(x,y,w,700)
      for(let n=0;n<6;n++)for(let k=0;k<5;k++){
        g.fillStyle=r()>.6?'#ebb364':'#1d4651';g.fillRect(x+9+k*25,y+23+n*31,15,16)
      }
    }
    for(let n=0;n<2;n++){
      const x=291+n*871
      g.fillStyle='#a43a25'
      for(let j=0;j<2;j++)g.fillRect(x+j*96,304,34,776)
      for(let j=0;j<6;j++)g.fillRect(x,343+105*j,116,24)
      g.strokeStyle='#f07348';g.lineWidth=13
      g.beginPath();g.moveTo(x,304);g.quadraticCurveTo(x+(n?244:-234),541,x+(n?486:-539),566);g.stroke()
    }
    g.strokeStyle='#dc5732';g.lineWidth=18;g.beginPath();g.moveTo(413,301);g.quadraticCurveTo(788,907,1166,302);g.stroke()
    for(let k=0;k<24;k++){
      const t=k/24
      g.fillStyle='#f1784a';const y=312+1194*t*(1-t)
      g.fillRect(413+t*753,y,5,424)
    }
    g.fillStyle='#96372a';g.fillRect(0,711,1536,56)
    g.fillStyle='#e8794d';g.fillRect(0,708,1536,19)
    for(let j=0;j<26;j++){
      const x=r()*1536,y=816+287*r()
      g.fillStyle='#e7dcb9';g.fillRect(x,y,81*r(),5)
    }
    for(let j=0;j<58541;j++){
      g.fillStyle=r()>.5?'#fff3cf1f':'#0714212e'
      g.fillRect(1536*r(),1104*r(),1.75,1.75)
    }
  })
}
export function prizeCabinet(scene:T.Scene){
  scene.background=new T.Color(0x1b2634)
  scene.fog=new T.FogExp2(0x392b2a,.076)
  const root=new T.Group()
  scene.add(root)
  const shine=colored(.253,.781),milky=colored(.466,.12)
  const ballshell=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.246,metalness:.48,clearcoat:.874,clearcoatRoughness:.114})
  const otherCabinets=new Form()
  const paintMetal=enamel(paint,.235,.421),bone=enamel(porcelain),black=enamel(0x1d2021,.579,.241)
  const gold=enamel(0xc48a41,.266,.742),chrome=enamel(0xccd4d8,.204,.961)
  const f=new Form(),m=new Form(),l=new Form()
  const creamLamp=new T.MeshBasicMaterial({color:0xffe9ab})
  const glow=glint()
  const back=backPanel()
  const red=title('PENNY PALACE','#ae3026','F O U R T H   S T R E E T   •   S A N   F R A N C I S C O')
  const green=title('LUCKY STARS','#24665a','T R Y   Y O U R   L U C K')
  const slate=title('MOONBEAM','#203d60','T H E   B I G   D I P')
  const lamp=colored(.443,.001)
  lamp.emissive.setHex(0xffdc8c);lamp.emissiveIntensity=2.7
  const wall=panelArt(1024,640,g=>{
    const colour=g.createLinearGradient(0,0,0,640)
    colour.addColorStop(0,'#144645');colour.addColorStop(.7,'#153535');colour.addColorStop(1,'#172528')
    g.fillStyle=colour;g.fillRect(0,0,1024,640)
    for(let i=0;i<32;i++){
      g.fillStyle='#d074502b';g.fillRect(32*i,0,3,640)
      g.fillStyle='#edb1583b';g.fillRect(32*i+5,0,1,640)
    }
    for(let i=0;i<8;i++){
      for(let n=0;n<5;n++){
        const x=64+128*i,y=64+128*n
        g.beginPath();g.strokeStyle='#cc9e6588';g.lineWidth=2
        g.arc(x,y,48,0,2*Math.PI);g.stroke()
        g.lineWidth=1;g.beginPath()
        for(let j=0;j<16;j++){
          const a=j*Math.PI/8,l=j%2?12:j%4?26:42
          g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l)
        }
        g.closePath();g.stroke()
      }
    }
  })
  for(let i=-1;i<=1;i++)object(root,new T.PlaneGeometry(3.6,2.25),wall,[3.6*i,.403,-.759],false)
  for(let j=0;j<3;j++){
    f.box([0,1.141+j*.112,-.701],[9,.058,.094],j===1?0x994830:0x332327)
    m.box([0,1.135+j*.112,-.648],[9,.013,.015],brass)
  }
  for(let j=-16;j<=16;j++){
    const p:V=[j*.153,1.253,-.642]
    l.oval(p,[.022,.022,.022],0xfff0d4,undefined,false)
    glow(root,[p[0],p[1],p[2]+.019],.209,.195,0xffc672,.555)
  }
  const tiles=panelArt(768,768,g=>{
    const r=seeded(35828)
    g.fillStyle='#39312f';g.fillRect(0,0,768,768)
    for(let n=0;n<10;n++)for(let i=0;i<10;i++){
      g.fillStyle=(n+i)%2?'#924434':'#443230'
      g.fillRect(n*76.8,i*76.8,75.3,75.3)
    }
    for(let j=0;j<32767;j++){
      g.fillStyle=r()>.5?'#f7b77e18':'#0d10132e'
      g.fillRect(r()*768,r()*768,1+r()*3,1+r()*3)
    }
  })
  tiles.map!.wrapS=tiles.map!.wrapT=T.RepeatWrapping
  tiles.map!.repeat.set(4,2)
  object(root,new T.PlaneGeometry(10,5),tiles,[0,-.709,1.68],false).rotation.x=-Math.PI*.5
  const random=seeded(438535)
  for(let j=-1;j<=1;j++){
    const x=j*1.219,z=j?-.126:0
    const shell=enamel(trims[j+1],.269,.178)
    softBox(root,[x,-.351,z],[1.166,.683,.851],shell,.027)
    softBox(root,[x,.969,z],[1.168,.252,.861],shell,.023)
    softBox(root,[x,.974,z+.439],[1.119,.217,.031],gold,.009)
    object(root,new T.PlaneGeometry(1.1,.199),j===0?red:j<0?green:slate,[x,.976,z+.456],false)
    object(root,new T.PlaneGeometry(1.07,.841),back,[x,.426,z-.406],false)
    if(j)softBox(root,[x,.002,z],[1.17,.044,.858],bone)
    else softBox(root,[x,-.017,.411],[1.17,.043,.039],bone)
    softBox(root,[x,.832,z],[1.164,.04,.871],bone,.012)
    softBox(root,[x,-.167,z+.514],[1.167,.11,.221],shell,.019)
    softBox(root,[x,-.117,z+.514],[1.133,.039,.204],black,.011)
    f.box([x,.44,z-.419],[1.035,.871,.014],porcelain)
    for(const s of [-1,1]){
      for(const dir of [-1,1]){
        const q=x+s*.556,d=z+dir*.394
        softBox(root,[q,.419,d],[.064,.81,.068],bone,.008)
        softBox(root,[q,.421,d+.035],[.042,.785,.006],shell,.002)
        for(const h of [.033,.746])f.box([q,h,d],[.073,.074,.081],trims[j+1])
        if(!j){
          m.rod([q,.044,d],[q,.814,d],.011,brass,9)
          l.rod([q-.037*s,.061,d-.014*dir],[q-.037*s,.793,d-.014*dir],.007,0xffffff,9)
          for(let v=.12;v<.8;v+=.11)m.oval([q,v,d+.041],[.005,.005,.003],0xf5e2b0,undefined,false)
        }
      }
    }
    for(let k=0;k<24;k++){
      const p:V=[x-.537+k*.04665,.851,z+.441]
      m.rod([p[0],p[1],p[2]-.019],p,.0149,brass,10)
      l.oval(p,[.0099,.0099,.0112],0xfff7bc,undefined,false)
      if(!j&&!(k%3))glow(root,[p[0],p[1],p[2]+.015],.126,.096,0xffa652,.651)
    }
    if(j){
      const balls=[0xd5792b,0xf5df9e,0x4e9976,0xb94735,0x5489a0,0x74527a]
      for(let k=0;k<118;k++){
        const u=x+(k%8-3.5)*.129,v=z+(Math.floor(k/8)%5-2)*.138
        const y=.067+Math.floor(k/40)*.114+.049*random()
        const tint=balls[Math.floor(random()*6)]
        const turn=random()*2-1
        otherCabinets.oval([u,y,v],[.072,.072,.072],tint)
        otherCabinets.line(17,t=>[u+Math.cos(t*tau)*.072,y+Math.sin(t*tau)*Math.cos(turn)*.072,v+Math.sin(t*tau)*Math.sin(turn)*.072],.003,0xf2d9ac,4)
      }
      const u=x-.262*j
      m.rod([u,.644,z],[u,.811,z],.01,edge)
      m.rod([u,.552,z],[u,.649,z],.058,brass,13)
      for(const s of [-1,1])m.path([[u,.566,z],[u+.108*s,.489,z],[u+.086*s,.409,z]],.014,0xb2bdbf)
      f.box([x,-.166,z+.55],[.96,.022,.147],porcelain)
      m.rod([x,-.111,z+.55],[x,-.018,z+.55],.014,0x94837a)
      f.oval([x,-.004,z+.55],[.046,.046,.046],paint)
    }
  }
  // Leave the near left corner open for the drop.
  root.add(otherCabinets.mesh(ballshell,'capsules'))
  const floor=enamel(0x15323e,.986,.005)
  floor.bumpMap=texture(c=>{
    const d=c.createImageData(256,256)
    for(let i=0;i<d.data.length;i+=4){
      const a=255*random()
      d.data.set([a,a,a,255],i)
    }
    c.putImageData(d,0,0)
  },256,256)
  floor.bumpMap.repeat.set(5,4)
  floor.bumpScale=.0008
  const cut=-.224,line=.094
  softBox(root,[0,-.042,.002],[1.082,.084,.818],black)
  softBox(root,[0,.009,-.1575],[1.064,.029,.503],floor,.002)
  softBox(root,[(cut+.533)*.5,.009,.246],[.533-cut,.029,.306],floor,.002)
  const {x,z}=chute
  softBox(root,[x,.027,z],[.262,.006,.264],new T.MeshStandardMaterial({color:0x070907,roughness:1}),.002)
  for(const [u,d,w,h] of [[cut,z,.012,.28],[x,line,.26,.012],[-.484,z,.01,.28],[x,.36,.26,.014]]){
    softBox(root,[u,.054,d],[w,.073,h],black,.004)
    softBox(root,[u,.093,d],[w+.007,.013,h+.007],gold,.005)
  }
  // Dark inspection glass, lock, coin return and chromed hand rail.
  softBox(root,[-.282,-.387,.432],[.493,.26,.058],black,.018)
  softBox(root,[-.282,-.387,.466],[.464,.234,.012],chrome,.005)
  softBox(root,[-.282,-.387,.478],[.45,.216,.018],black,.009)
  softBox(root,[.329,-.421,.438],[.188,.31,.049],chrome,.015)
  softBox(root,[.329,-.421,.472],[.151,.281,.029],black)
  m.rod([.325,-.352,.478],[.325,-.352,.491],.047,brass,20)
  f.box([.325,-.352,.494],[.073,.016,.011],0x1a1411)
  m.rod([-.505,-.087,.503],[.505,-.087,.503],.021,0xcca878,14)
  for(let s of [-1,1]){
    m.rod([s*.512,-.113,.501],[s*.512,-.066,.501],.026,brass,16)
    for(const n of [1,2])m.rod([s*.538,-.151,.517+n*.043],[s*.538,-.099,.517+n*.043],.008,0xa59e93)
  }
  const top=new T.MeshPhysicalMaterial({roughness:.105,metalness:.643,transparent:true,opacity:.052,depthWrite:false,side:T.DoubleSide,color:0xd6f6ff,envMapIntensity:2.17})
  const pane=object(root,new T.PlaneGeometry(1.102,.75),top,[0,.423,.407],false)
  pane.renderOrder=13
  const smear=texture(g=>{
    const r=seeded(72818)
    g.clearRect(0,0,1024,1024)
    const grad=g.createLinearGradient(825,0,436,1024)
    for(const [pos,alpha] of [[0,0],[.02,.064],[.13,.051],[.138,0],[.167,.014],[.168,.059],[.175,0],[.29,.009],[1,.003]])grad.addColorStop(pos,'rgba(255,249,226,'+alpha+')')
    g.fillStyle=grad;g.fillRect(0,0,1024,1024)
    for(let j=0;j<3300;j++){
      g.fillStyle='rgba(254,240,210,'+(.036+.261*r())+')'
      g.fillRect(r()*1024,r()*1024,.91+r(),.82+r()*1.328)
    }
    g.lineWidth=.671
    for(let i=0;i<221;i++){
      const x=r()*1024,y=r()*1024
      g.strokeStyle='rgba(233,255,245,'+(.084+.132*r())+')'
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y-4,x+5+r()*43,y+r()*62-55);g.stroke()
    }
  },1024,1024)
  const surf=object(root,new T.PlaneGeometry(1.102,.75),new T.MeshBasicMaterial({map:smear,transparent:true,depthWrite:false}),[0,.423,.411],false)
  surf.renderOrder=14
  const stick=new T.Group()
  stick.position.set(-.207,-.098,.567)
  root.add(stick)
  softBox(root,[-.207,-.092,.567],[.269,.013,.103],chrome,.007)
  object(stick,new T.CylinderGeometry(.014,.016,.105,18),chrome,[0,.054,0])
  object(stick,new T.SphereGeometry(.041,34,23),paintMetal,[0,.117,0])
  object(root,new T.CylinderGeometry(.049,.054,.016,24),black,[-.207,-.079,.567])
  object(root,new T.CylinderGeometry(.073,.074,.027,32),gold,[.264,-.093,.544])
  const button=object(root,new T.CylinderGeometry(.053,.063,.028,40),paintMetal,[.264,-.074,.544])
  root.add(f.mesh(milky),m.mesh(shine),l.mesh(lamp,'arcade bulbs',false))
  const strip=object(root,new T.BoxGeometry(1.091,.016,.062),creamLamp,[0,.805,-.327],false)
  glow(root,[0,.818,-.356],1.328,.179,0xffb155,.44)
  return {root,stick,strip,button}
}
