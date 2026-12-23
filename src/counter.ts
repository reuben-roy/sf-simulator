import * as T from 'three'
import { texture, type V } from './geometry'
import { makeFigure } from './figures'
import { Form, type Finish, type Finishes, steel, chrome, rubber, bulb, trim, tau } from './workshop'
import { type XY } from './terrain'

// The painted details share a single sheet, including the menu and cup bands.
function labels(){
  return texture(c=>{
    c.textAlign='center'
    c.fillStyle='#123934'
    c.fillRect(0,0,1024,1024)
    c.strokeStyle='#ceb47f'
    c.lineWidth=2
    for(const m of [15,23])c.strokeRect(m,m,1024-2*m,416-2*m)
    c.fillStyle='#f3ddb0'
    c.font='bold 37px Georgia'
    c.fillText('S A N    F R A N C I S C O',512,98)
    c.fillStyle='#fff1ce'
    c.font='italic bold 167px Georgia'
    c.fillText('Fog & Fern',512,262,916)
    c.fillStyle='#edbc78'
    c.font='bold 43px Arial'
    c.fillText('C O F F E E    •    B A K E S H O P',512,348)
    c.fillStyle='#122923'
    c.fillRect(0,416,640,608)
    c.strokeStyle='#f7dbaf'
    c.strokeRect(15,433,610,574)
    c.fillStyle='#fbeac6'
    c.font='italic bold 94px Georgia'
    c.fillText('Coffee',320,567)
    c.font='italic 81px Georgia'
    c.fillText('& a roll',320,659)
    c.strokeStyle='#deb98b'
    c.beginPath();c.moveTo(85,706);c.lineTo(555,706);c.stroke()
    c.fillStyle='#ffbe80'
    c.font='bold 172px Georgia'
    c.fillText('$4',320,889)
    c.font='bold 33px Arial'
    c.fillStyle='#fff7d8'
    c.fillText('F R E S H    D A I L Y',320,962)
    c.fillStyle='#eedcc3'
    c.fillRect(640,416,384,170)
    c.fillStyle='#164238'
    c.font='italic bold 104px Georgia'
    c.fillText('F & F',832,547)
    c.fillStyle='#f4e4bf'
    c.font='bold 69px Georgia'
    c.fillText('TIPS',832,739)
    c.font='bold italic 94px Georgia'
    c.fillText('Thank',832,898)
    c.fillText('you',832,983)
    const data=c.getImageData(0,0,1024,1024)
    for(let i=0;i<data.data.length;i+=4){
      const d=(((i*23)^(i>>7)*7213)%43-21)*.47
      for(let k=0;k<3;k++)data.data[i+k]+=d
    }
    c.putImageData(data,0,0)
  },1024,1024)
}

export function coffeeStand(palette:Finishes){
  const root=new T.Group(),m=new Form(),words=new Form()
  const oak:Finish=[0x936341,-2],maple:Finish=[0xc8935b,-2],paint:Finish=[0x224d42,.28],pine:Finish=[0x17352e,.18]
  const copper:Finish=[0xb07446,.6],ivory:Finish=[0xecdcb9,-.035],paper:Finish=[0xfbf1d9,-.16],coffee:Finish=[0x411a10,.23]
  const sign=(x:number,y:number,z:number,w:number,h:number,left:number,top:number,width:number,height:number,angle=0)=>{
    words.grid(1,1,(u,v)=>[x+w*(u-.5)*Math.cos(angle),y+(v-.5)*h,z-w*(u-.5)*Math.sin(angle)],0xffffff,
      (u,v)=>[(left+u*width)/1024,1-(top+(1-v)*height)/1024])
  }
  const glass=new Form()
  m.box([0,.57,0],[1.74,.785,.835],pine)
  for(let i=-8;i<=8;i++){
    m.box([i*.099,.57,.436],[.096,.744,.05],i%3?oak:maple)
  }
  for(const s of [-1,1]) {
    m.box([s*.874,.576,.017],[.072,.789,.88],paint)
    for(const t of [-1,1]){
      const x=.733*s,z=t*.317
      m.box([x,.192,z],[.102,.145,.1],steel)
      m.rod([x-.047,.124,z],[x+.047,.124,z],.118,rubber,16)
      for(const a of [-1,1]){
        m.rod([x+a*.047,.124,z],[x+a*.049,.124,z],.094,rubber,16,.012)
        m.rod([x+a*.048,.124,z],[x+a*.054,.124,z],.053,steel,10,.001)
      }
      m.rod([s*.82,.957,t*.405],[s*.82,2.24,t*.405],.019,copper,9)
      m.rod([s*.82,.976,t*.405],[s*.82,1.11,t*.405],.024,steel,10)
      m.rod([s*.82,2.10,t*.405],[s*.91,2.11,t*.659],.018,steel,7)
    }
    m.rod([s*.84,2.114,-.74],[s*.84,2.114,.652],.013,steel,7)
  }
  for(const y of [.206,.925])m.box([0,y,.469],[1.744,.073,.052],paint)
  m.box([0,.979,.01],[1.902,.061,1.005],maple)
  m.box([0,1.011,.01],[1.886,.011,.987],oak)
  m.box([0,.792,.582],[1.57,.039,.267],maple)
  for(const x of [-.684,.684])m.rod([x,.562,.47],[x,.772,.631],.018,trim)
  m.box([0,.492,.488],[1.259,.502,.05],pine)
  sign(0,.492,.515,1.24,.49,0,0,1024,416)
  const canopy=(u:number,v:number):V=>[u*2.092-1.046,2.179+.19*Math.sin(v*Math.PI)-.061*v-.016*Math.sin(tau*9.5*u)**2,-1.022+1.78*v]
  for(let i=0;i<19;i++){
    const fabric=i%2?[0x26534b,-.29] as Finish:ivory
    m.grid(4,12,(u,v)=>canopy((i+u)/19,v),fabric)
    for(const side of [0,1])m.grid(6,1,(u,v)=>{
      const p=canopy((i+u)/19,side)
      p[1]-=v*(.099+.045*Math.sin(Math.PI*u))
      return p
    },fabric)
  }
  for(const s of [-1,1])m.line(15,t=>canopy(s>0?1:0,t),.015,paint)
    for(const x of [-.87,0,.87]){
      m.line(13,t=>[x,2.155+.19*Math.sin(t*Math.PI)-.061*t,-1.02+1.78*t],.009,copper)
    }
  m.rod([-.98,2.12,.463],[.98,2.12,.463],.009,trim)
  for(let i=-4;i<=4;i++){
    m.rod([i*.223,2.12,.463],[i*.223,2.066,.463],.016,trim)
    m.oval([i*.223,2.059,.463],[.028,.034,.028],bulb,undefined,false)
  }
  // Dual-group lever espresso machine, bean grinder and a paper cup stack.
  m.box([-.534,1.21,-.023],[.48,.36,.422],steel)
  m.box([-.534,1.353,-.023],[.5,.117,.462],chrome)
  m.box([-.534,1.249,.209],[.477,.21,.023],paint)
  sign(-.534,1.252,.222,.292,.113,640,416,384,170)
  m.rod([-.782,1.406,.139],[-.291,1.406,.139],.012,copper)
  m.box([-.534,1.045,-.262],[.521,.046,.303],steel)
  for(const x of [-.4,-.653]){
    m.rod([x,1.31,-.254],[x,1.242,-.254],.059,chrome)
    m.rod([x,1.248,-.253],[x-.034,1.249,-.419],.017,trim)
    m.oval([x,1.323,.23],[.021,.021,.011],copper,undefined,false)
  }
  m.box([.602,1.158,-.117],[.19,.315,.195],paint)
  m.rod([.602,1.312,-.117],[.602,1.379,-.117],.066,chrome,13,.103)
  glass.rod([.602,1.373,-.117],[.602,1.54,-.117],.108,0x758077,18)
  m.rod([.602,1.373,-.117],[.602,1.504,-.117],.096,coffee,15,.096)
  m.oval([.602,1.54,-.117],[.115,.018,.115],trim)
  for(let k=0;k<3;k++){
    const x=-.69+.114*k
    m.rod([x,1.414,.003],[x,1.55-.03*k,.003],.036,paper,12,.046)
    for(let i=0;i<10-k*2;i++){
      m.oval([x,1.538-k*.03-i*.008,.003],[.049,.005,.049],paper,undefined,false)
    }
    m.oval([x,1.555-.03*k,.003],[.041,.002,.041],0xcbb89f,undefined,false)
  }
  // Bentwood bread case. Keep the counter at the player's normal eye height.
  m.box([.205,1.063,.274],[.592,.082,.364],maple)
  glass.box([.205,1.236,.274],[.58,.288,.358],[0xc4daef,.08])
  for(const x of [-.082,.494]){
    for(const z of [.095,.453])m.rod([x,1.089,z],[x,1.391,z],.006,chrome,5)
  }
  for(const z of [.095,.453])m.rod([-.082,1.39,z],[.493,1.39,z],.007,steel)
  for(let i=0;i<6;i++){
    const x=.031+i%3*.175,z=.188+Math.floor(i/3)*.146
    m.oval([x,1.138,z],[.089,.052,.056],0xce8838,[0,i*.09,0])
    for(const a of [-1,0,1])m.oval([x+a*.038,1.181,z],[.008,.011,.033],0xffde99,[0,.39,.02],false)
  }
  for(const x of [-.56,-.376]){
    m.rod([x,1.017,.341],[x,1.158,.341],.044,paper,18,.057)
    m.rod([x,1.058,.341],[x,1.117,.341],.05,0x996d3d,18,.056)
    m.oval([x,1.162,.341],[.06,.013,.06],paper)
    m.oval([x,1.171,.341],[.049,.005,.049],coffee)
  }
  m.box([.706,1.127,.305],[.156,.213,.145],pine)
  m.box([.706,1.241,.305],[.169,.023,.151],maple)
  m.box([.706,1.254,.305],[.115,.004,.011],trim)
  sign(.706,1.12,.379,.129,.139,641,602,381,416)
  m.box([-.586,1.241,.485],[.441,.43,.037],oak)
  sign(-.586,1.241,.505,.41,.392,0,417,639,606)
  const signage=new T.MeshLambertMaterial({map:labels(),side:T.DoubleSide})
  root.add(m.mesh(palette.paint,'stand'),glass.mesh(palette.glass,'case',false),words.mesh(signage,'menu',false))
  const server=makeFigure(-4)
  server.root.position.set(-.028,0,-.716)
  root.add(server.root)
  const target=new T.Vector3()
  function tend(time:number,player:XY){
    if(!root.visible)return
    server.step(time,false)
    target.set(player[0],root.position.y,player[1])
    root.worldToLocal(target)
    server.root.rotation.y=T.MathUtils.clamp(Math.atan2(target.x,target.z+.67),-.623,.623)
  }
  return {root,tend,dispose:()=>server.dispose()}
}
