import * as T from 'three'
import {texture,type V} from './geometry'
import {cablePosition} from './rail'
import {makeFigure} from './figures'
import {Form,type Finish,type Finishes,bulb,steel,trim,tau} from './workshop'

const burgundy:Finish=[0x6f1617,.28],ribbon:Finish=[0x941d1e,.34],oak:Finish=[0xb77943,-1.2]
const black:Finish=[0x1c1e20,.17],cream:Finish=[0xffedc9,.27],brass:Finish=[0xbc8b42,.74]
const timber:Finish=[0x613320,-1.2],bronze:Finish=[0x594b39,.48],glazing:Finish=[0x20303b,.35]
const rail=0x323436
const varnish:Finish[]=[0xba7746,0xba7344,0xbc7544,0xc6813b,0xaf7140].map(c=>[c,-1.2])

function enamel(n:number){
  return texture(c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    const panel=(y:number,h:number,col:string)=>{
      const stain=c.createLinearGradient(0,y,0,y+h)
      stain.addColorStop(0,'#341d1c')
      stain.addColorStop(.15,col)
      stain.addColorStop(.73,col)
      stain.addColorStop(.99,'#401513')
      c.fillStyle=stain
      c.fillRect(0,y,2048,h)
    }
    panel(0,768,'#791b1a')
    const gold='#eabe76'
    c.strokeStyle=gold
    const band=(top:number,base:number,left:number,right:number,k:number)=>{
      c.beginPath()
      c.moveTo(left+56,top)
      c.lineTo(right-56,top)
      c.quadraticCurveTo(right-54,top+52,right,top+59)
      c.lineTo(right,base-59)
      c.quadraticCurveTo(right-53,base-54,right-56,base)
      c.lineTo(left+56,base)
      c.quadraticCurveTo(left+54,base-54,left,base-59)
      c.lineTo(left,top+59)
      c.quadraticCurveTo(left+53,top+51,left+56,top)
      c.lineWidth=k
      c.closePath();c.stroke()
    }
    band(35,729,59,1989,8)
    band(52,712,76,1972,3)
    function letters(words:string,y:number,size:number,col:string,limit=1800,x=1024,font='Georgia'){
      c.font='bold '+size+'px '+font
      c.fillStyle='#2b1d19'
      c.fillText(words,x+4,y+4,limit)
      c.fillStyle=col
      c.fillText(words,x,y,limit)
    }
    letters('C A L I F O R N I A',202,200,'#ffe3a4')
    letters('MARKET   ·   CHINATOWN   ·   VAN NESS',367,75,'#fff4d0',1575)
    for(const x of [430,1618]){
      c.strokeStyle=gold;c.lineWidth=5
      c.beginPath();c.ellipse(x,549,218,100,0,0,tau);c.stroke()
      letters(String(n),567,178,gold,330,x)
    }
    panel(768,128,'#731b18')
    letters('M A R K E T   S T.      ·      C H I N A T O W N      ·      N O B   H I L L      ·      V A N   N E S S      v i a      C A L I F O R N I A',836,78,'#ffe7a0',1988)
    panel(896,360,'#661919')
    band(911,1240,30,2018,6)
    letters('SAN FRANCISCO',1037,159,'#edc179')
    letters('M U N I C I P A L     R A I L W A Y',1164,72,'#ffeccd')
    c.fillStyle='#e3e6d8';c.fillRect(0,1256,2048,136)
    letters('S A N    F R A N C I S C O    M U N I C I P A L    R A I L W A Y',1332,83,'#263646')
    c.fillStyle='#161a20';c.fillRect(0,1392,2048,298)
    letters('CALIFORNIA   &   MARKET',1550,164,'#ffe9b6')
    panel(1690,358,'#771c1a')
    for(let j=0;j<4;j++)letters(String(n),1885,278,gold,460,256+j*512)
  },2048,2048)
}
function bogies(m:Form){
  for(const s of [-1,1]){
    const z=s*3.13
    m.box([0,.365,z],[1.52,.19,2.24],black)
    for(const k of [-1,1]){
      for(const ahead of [-1,1]){
        const x=k*.547,t=z+ahead*.59
        const p=(r:number,off:number,u:number):V=>[x+k*off,.286+Math.sin(u*tau)*r,t+Math.cos(u*tau)*r]
        m.grid(32,1,(u,v)=>p(.284,v*.141-.07,u),steel)
        m.grid(32,3,(u,v)=>p(.284*v,.071,u),black)
        m.grid(32,1,(u,v)=>p(.25+.024*v,.076,u),bronze)
        m.rod([x,.29,t],[k*.844,.29,t],.094,black,12)
        m.box([k*.855,.304,t],[.087,.236,.225],rail)
        m.rod([k*.89,.31,t],[k*.93,.31,t],.075,steel,11)
        for(const v of [-1,1])m.rod([k*.864,.19,t+v*.139],[k*.864,.533,t+v*.139],.029,trim)
      }
      for(let j=0;j<5;j++)m.box([k*.84,.264+.035*j,z],[.113,.022,.64+.083*j],bronze,[0,0,0])
      for(const h of [.178,.482])m.box([k*.826,h,z],[.105,.063,1.9],trim)
    }
  }
  for(const s of [-1,1])for(let k=0;k<28;k++){
    const z=-1.642+k*.113
    for(const t of [-1,1])m.rod([s*.994,.197,z],[s*.994,.655,z+.27*t],.008,steel,4)
  }
  for(const t of [-1,1]){
    m.box([0,.587,4.535*t],[2.24,.141,.15],trim)
    m.box([0,.512,4.559*t],[2.29,.028,.17],steel)
    m.box([0,.433,4.46*t],[1.99,.056,.156],black)
    for(let j=-7;j<=7;j++)m.rod([j*.132,.421,t*4.576],[j*.132,.422,t*4.59],.022,steel,6)
    for(const s of [-1,1])m.rod([s*.831,.19,t*4.04],[s*.831,.439,t*4.392],.036,trim)
  }
}

export function cableCar(palette:Finishes,id=52){
  const root=new T.Group()
  const timberwork=new Form(),glass=new Form(),panels=new Form()
  const m=timberwork
  const seal=enamel(id)
  const paint=new T.MeshLambertMaterial({map:seal,side:T.DoubleSide})
  const label=(row:number,h:number,p:(u:number,v:number)=>V,w=1)=>{
    panels.grid(32,2,p,0xffffff,(u,v)=>[.001+.998*u*w,1-(row+1+(1-v)*(h-2))/2048])
  }
  bogies(m)
  m.box([0,.638,0],[2.11,.122,8.757],trim)
  m.box([0,.719,0],[2.06,.05,8.726],timber)
  for(let j=-10;j<=10;j++)m.box([.095*j,.754,0],[.091,.026,8.729],varnish[(j+11)%5])
  // Long roof and glazed clerestory, with squared canvas gutters.
  for(const s of [-1,1]){
    m.box([s*1.042,2.686,0],[.093,.147,9.17],burgundy)
    m.box([s*1.091,2.757,0],[.043,.027,9.193],brass)
    m.box([s*1.096,2.615,0],[.025,.021,9.178],cream)
    m.box([s*.74,2.928,0],[.053,.194,7.74],oak)
    m.box([s*.767,2.928,0],[.012,.126,7.71],0x26343b)
    label(768,128,(u,v)=>[s*1.091,2.622+v*.128,s*(3.57-7.14*u)])
    for(const end of [-1,1])label(1690,358,(u,v)=>[s*1.093,2.618+v*.132,end*4.032+s*(.116-.232*u)],.25)
    for(let j=-9;j<=9;j++)m.box([s*.777,2.93,j*.419],[.04,.193,.033],brass)
    m.grid(12,8,(u,v)=>[s*(.71+.425*u),2.86-.093*u*u,-4.63+9.26*v],0x343136)
    for(const z of [-2.98,-1.45,0,1.45,2.98]){
      m.rod([.996*s,2.658,z],[.61*s,2.815,z],.026,timber)
      m.rod([s*.59,2.786,z],[-s*.59,2.786,z],.019,brass)
    }
  }
  m.grid(22,7,(u,v)=>[(2*u-1)*.87,3.088-.065*(2*u-1)**2,7.97*(v-.5)],0x3b3832)
  m.box([0,2.786,0],[2.069,.058,9.14],oak)
  for(let j=-9;j<=9;j++)m.box([j*.104,2.747,0],[.099,.022,9.05],varnish[(j+11)%5])
  for(const z of [-3.81,-2.39,-1.27,0,1.27,2.39,3.81]){
    m.rod([0,2.678,z],[0,2.742,z],.114,brass,16)
    m.oval([0,2.67,z],[.089,.039,.089],bulb)
  }
  for(const s of [-1,1]){
    // Closed centre salon and the two rows of open-air bench seats.
    m.box([s*1.001,1.129,0],[.086,.748,3.57],burgundy)
    m.box([s*1.038,.828,0],[.035,.15,3.55],0xa0bcc6)
    label(896,360,(u,v)=>[s*1.052,.922+v*.538,s*(1.72-3.44*u)])
    label(1256,136,(u,v)=>[s*1.059,.758+v*.139,s*(1.569-3.138*u)])
    for(const h of [.742,.901,1.46,1.495,2.517,2.589])m.box([s*1.046,h,0],[.062,.033,3.605],h===1.495?brass:oak)
    m.box([s*.725,1.143,0],[.448,.078,3.37],timber)
    for(let j=0;j<7;j++){
      m.box([s*(.534+j*.063),1.195,0],[.059,.034,3.38],varnish[j%5])
      m.box([s*(.876+j*.012),1.171+j*.061,0],[.036,.056,3.38],varnish[(j+2)%5],[0,0,-s*.17])
    }
    for(const j of [-1,0,1]){
      m.box([s*.815,.911,j*1.41],[.099,.361,.054],black)
      m.rod([s*.87,.739,j*1.41],[s*.553,1.087,j*1.41],.019,brass)
      m.rod([s*.695,2.7,j*1.41],[s*.695,2.464,j*1.41],.015,brass)
    }
    m.rod([s*.695,2.459,-1.41],[s*.695,2.459,1.41],.018,brass)
    for(let j=-2;j<=2;j++){
      const z=.54*j+.074
      for(const k of [-1,1])m.rod([s*.696,2.471,z],[s*.696,2.252,z+k*.082],.012,0xa47749,7)
      m.rod([s*.696,2.252,z-.086],[s*.696,2.252,z+.086],.016,cream,10)
    }
    for(let j=-2;j<=2;j++){
      const z=j*.873
      m.box([s*1.021,2.024,z],[.078,1.158,.076],oak)
      m.box([s*1.067,2.024,z],[.022,1.159,.036],cream)
      if(j===2)continue
      glass.face([s*1.022,1.5,z],[s*1.022,1.5,z+.873],[s*1.022,2.55,z+.873],[s*1.022,2.55,z],glazing)
      m.line(17,t=>[s*1.044,2.473+.053*Math.sin(Math.PI*t),z+.873*t],.033,brass)
      m.box([s*1.052,1.77,z+.437],[.032,.034,.864],oak)
    }
    for(const end of [-1,1]){
      const z=end*3.295
      m.box([s*.466,1.029,z],[.394,.556,2.17],oak)
      m.box([s*.755,.713,z],[.235,.133,2.071],timber)
      m.box([s*.864,.789,z],[.245,.017,2.064],steel)
      for(let k=0;k<7;k++){
        m.box([s*(.279+.057*k),1.309,z],[.055,.043,2.106],varnish[k%5])
        m.box([s*(.274-.009*k),1.328+.062*k,z],[.045,.057,2.13],varnish[(k+2)%5],[0,0,s*.136])
        m.box([s*.674,.807+k*.067,z],[.041,.059,2.082],varnish[(k+2)%5])
      }
      m.box([s*.248,1.75,z],[.073,.052,2.154],brass)
      m.box([s*1.07,.47,z],[.277,.091,2.137],timber)
      for(let k=0;k<4;k++)m.box([s*(.965+k*.062),.518,z],[.057,.013,2.117],varnish[k])
      for(const a of [2.328,3.48,4.391]){
        m.rod([s*.995,.509,end*a],[s*.995,2.675,end*a],.027,brass,10)
        m.rod([s*.995,1.087,end*a],[s*.995,2.098,end*a],.032,timber,10)
        for(const h of [.742,1.093,2.1,2.519])m.rod([s*.995,h,end*a],[s*.995,h+.059,end*a],.038,brass,9)
        for(const k of [-1,1]){
          if(a===4.391&&k===1)continue
          m.line(11,t=>[s*1.002,2.243+.354*Math.sin(1.571*t),end*(a+k*.354*(1.-Math.cos(1.571*t)))],.014,black,6)
        }
      }
      for(const k of [-1,1])m.box([s*.991,1.653,end*(1.728+.038*k)],[.098,1.809,.06],oak)
      m.box([s*.715,1.19,end*1.751],[.46,.859,.073],oak)
      m.box([s*.488,1.619,end*1.751],[.063,1.931,.076],timber)
      glass.face([s*.51,1.62,end*1.751],[s*.964,1.62,end*1.751],[s*.964,2.48,end*1.751],[s*.51,2.48,end*1.751],glazing)
      m.box([s*.951,1.55,end*2.3],[.058,1.616,.072],timber)
      m.box([s*.729,2.513,end*1.751],[.46,.151,.088],oak)
      for(const h of [1.62,1.919,2.423])m.box([s*.729,h,end*1.775],[.46,.029,.075],brass)
    }
  }
  for(const s of [-1,1]){
    const at=(a:number,h:number,z=0):V=>[s*a,h,s*(4.462+z-.096*a*a)]
    m.grid(20,3,(u,v)=>at(u*2-1,.686+.793*v),ribbon)
    for(const y of [.698,.756,1.438,1.503])m.line(21,t=>at(2*t-1,y,.008),.029,y===.756?bronze:oak,8)
    m.line(24,t=>at(t*2-1,1.56,.01),.021,brass)
    m.line(20,t=>at(t*2.208-1.104,2.68,.145),.063,burgundy)
    m.line(20,t=>at(t*2.21-1.105,2.758,.145),.018,brass)
    label(0,768,(u,v)=>at((u*2-1)*.983,.752+v*.699,.014))
    for(const k of [-1,1]){
      const a=.742*k
      glass.grid(4,3,(u,v)=>at(k*(.49+.47*u),1.504+1.044*v,.009),glazing)
      for(const h of [1.84,2.293,2.574])m.box(at(a,h,.021),[.441,.034,.049],oak,[0,.144*k,0])
      for(const z of [.485,.96]){
        m.box(at(z*k,2.039,.025),[.076,1.146,.082],oak)
        m.box(at(z*k,2.039,.076),[.018,1.116,.011],brass)
      }
      for(const y of [1.517,2.514])m.box(at(a,y,.04),[.411,.033,.033],brass,[0,.144*k,0])
      m.rod(at(k*.81,.807,.074),at(k*.81,.807,.133),.047,s===1?bulb:[0xa20e14,2.65],10)
    }
    m.rod(at(0,.921,.024),at(0,.921,.192),.178,black,24)
    m.rod(at(0,.921,.182),at(0,.921,.202),.162,brass,24)
    m.oval(at(0,.921,.204),[.143,.143,.043],s>0?bulb:steel)
    for(let i=0;i<10;i++){
      const a=i*tau/10
      m.oval(at(.158*Math.cos(a),.921+.158*Math.sin(a),.207),[.009,.009,.01],steel,undefined,false)
    }
    for(const h of [1.47,2.598])m.line(24,t=>at(t*1.915-.957,h,.081),.02,bronze,8)
    m.box(at(0,2.57,.019),[1.165,.148,.118],burgundy)
    label(1690,358,(u,v)=>at(.156*(u-.5),2.517+v*.12,.081),.25)
    for(let j=-2;j<=2;j++){
      m.box([j*.295,2.948,s*3.895],[.263,.172,.077],oak)
      m.box([j*.295,2.948,s*3.94],[.221,.13,.037],0x252b2c)
    }
    m.box([0,2.863,s*3.953],[1.499,.033,.065],brass)
    m.box([0,3.038,s*3.952],[1.63,.028,.073],oak)
    m.box([0,2.457,s*1.769],[1.25,.264,.076],trim)
    label(1392,298,(u,v)=>[(u-.5)*1.199*s,2.352+.20*v,s*1.81])
    for(const k of [-1,1]){
      m.rod([.164*k,.738,s*3.71],[.164*k,1.416,s*(3.659-.25*k)],.027,black)
      m.rod([.164*k,1.416,s*(3.659-.25*k)],[.164*k,1.681,s*(3.667-.32*k)],.042,timber)
    }
    m.oval([0,3.142,s*3.415],[.136,.083,.136],bronze)
    m.rod([0,3.133,s*3.415],[0,3.252,s*3.415],.026,black)
  }
  root.add(m.mesh(palette.paint,'California Street'),glass.mesh(palette.glass,'Oblique glass',false),panels.mesh(paint,'Enamel'))
  const passengers=[[-1,.46,2.91],[-8,.46,-3.91],[-6,-.46,-3.05],[-5,-.46,-3.94],[-3,-.46,2.86],[-10,.46,-2.72],[-19,0,3.155],[-9,.704,-.32],[-2,.704,.476],[-11,-.704,1.21]].map(([person,x,z])=>{
    const fig=makeFigure(person)
    fig.root.position.set(x,x===0?.762:Math.abs(x)>.6?.765:.824,z)
    fig.root.rotation.y=x===0?0:Math.sign(x)*(Math.abs(x)>.6?-1:1)*Math.PI*.5
    root.add(fig.root)
    return {fig,seated:x!==0}
  })
  function pose(x:number,dir:number,time:number){
    const {p,y,yaw,grade}=cablePosition(x,dir)
    root.position.set(p[0],y,p[1])
    root.rotation.set(-grade,yaw,.0025*Math.sin(time*4.37),'YXZ')
    for(const {fig,seated} of passengers)fig.step(time,false,false,seated)
    root.updateMatrixWorld()
  }
  return {root,pose,ready:Promise.all(passengers.map(p=>p.fig.ready)),destroy(){
    for(const {fig} of passengers)fig.dispose()
    root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    root.removeFromParent()
    paint.dispose();seal.dispose()
  }}
}
