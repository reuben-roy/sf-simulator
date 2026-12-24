import {type Station,stations,forecourtY} from './fuel'
import {type Batch,type V} from './geometry'
import {type Paving} from './paving'
import {type SignWriter,ink} from './local-signs'
import {type XY,seeded} from './terrain'

const ivory=0xece9da, aluminum=0xa4a5a2, black=0x27292a, rubber=0x181b1d, danger=0xe2af27
const colorways=[
  [0x154578,0x2885ab],[0x93322c,0xf2c448],[0x17635a,0x88b647],[0x25405c,0xd16b29],
]
function paint(a:Station){
  const name=a.site.label.toLowerCase()
  return colorways[/shell/.test(name)?1:/valero|biofuel/.test(name)?2:/chevron|arco/.test(name)?0:/76/.test(name)?3:parseInt(a.code.slice(0,3),16)%4]
}
function gasSign(name:string,main:number,accent:number){
  return (g:CanvasRenderingContext2D)=>{
    g.fillStyle=ink(main);g.fillRect(0,0,768,128)
    g.fillStyle='#fffdf2'
    g.textAlign='center';g.textBaseline='middle'
    g.font='italic 800 97px Arial'
    g.fillText(name,384,67,718)
    g.fillStyle=ink(accent)
    g.fillRect(0,115,768,7)
  }
}
function priceLine(kind:string,value:string){
  return (g:CanvasRenderingContext2D)=>{
    g.fillStyle='#151d20';g.fillRect(0,0,768,128)
    g.font='bold 71px Arial';g.textBaseline='middle'
    g.fillStyle='#eeeed8';g.fillText(kind.toUpperCase(),28,66,338)
    g.textAlign='right';g.fillStyle='#e1f4c6'
    g.font='bold 115px monospace';g.fillText(value,731,66,365)
  }
}

function gradeStrip(g:CanvasRenderingContext2D){
  g.fillStyle='#222423';g.fillRect(0,0,768,128)
  g.textAlign='center';g.textBaseline='middle'
  for(const [i,color] of ['#e8b032','#d05331','#277558'].entries()){
    const x=124+i*260
    g.fillStyle=color;g.fillRect(x-111,8,222,112)
    g.fillStyle='#111b1d';g.fillRect(x-101,15,202,29)
    g.fillStyle='#ffffff';g.font='bold 22px Arial'
    g.fillText(['REGULAR','PLUS','PREMIUM'][i],x,32)
    g.fillStyle='#ffeb43';g.fillRect(x-58,51,116,63)
    g.fillStyle='#1a1e1b';g.font='900 60px Arial'
    g.fillText(['87','89','91'][i],x,85)
  }
}
function stationScreen(g:CanvasRenderingContext2D){
  const glare=g.createLinearGradient(10,0,690,120)
  glare.addColorStop(0,'#2c4654')
  glare.addColorStop(.4,'#4a7382');glare.addColorStop(1,'#20384a')
  g.fillStyle=glare;g.fillRect(0,0,768,128)
  g.fillStyle='#e5fff2';g.textAlign='center';g.textBaseline='middle'
  g.font='bold 57px Arial';g.fillText('PAY AT PUMP',384,49)
  g.font='29px Arial';g.fillText('TAP   OR   INSERT   CARD',384,99)
}
function meterZero(g:CanvasRenderingContext2D){
  g.fillStyle='#b6c49e';g.fillRect(0,0,768,128)
  g.fillStyle='#1d2825';g.textBaseline='middle'
  g.font='bold 34px Arial';g.fillText('SALE   $',26,37);g.fillText('GALLONS',26,95)
  g.fillRect(21,63,726,2)
  g.font='bold 55px monospace';g.textAlign='right'
  g.fillText('0.00',728,37);g.fillText('0.000',728,95)
}
export function forecourts(m:Batch,p:Paving,signs:SignWriter,x:number,z:number){
  for(const a of stations){
    const d=Math.hypot(x-a.x,z-a.z)
    if(d>370)continue
    const start=m.count
    if(signs.parts)signs.owner=a
    forecourt(a,m,p,signs,d)
    if(signs.parts){m.mark(a,signs.parts,start);signs.owner=undefined}
  }
}
function forecourt(a:Station,m:Batch,p:Paving,signs:SignWriter,distance:number){
  const {at,half,back,drive,price,islands}=a
  const [main,accent]=paint(a)
  const close=distance<120
  const [px,pz]=price
  const pavement=(u:number,v:number)=>forecourtY(...at(u,v),a)
  const spot=(u:number,v:number,h:number):V=>{
    const [x,z]=at(u,v)
    return [x,h,z]
  }
  const floor=(u:number,v:number,lift=0)=>spot(u,v,pavement(u,v)+lift)
  const box=(u:number,v:number,h:number,w:number,l:number,depth:number,c:number)=>{
    m.box(...spot(u,v,h),w,l,depth,c,a.c,-a.s)
  }
  const rim=(u:number,v:number,h:number,height:number,r:number,c:number,n=12)=>{
    m.rod(spot(u,v,h),spot(u,v,h+height),r,c,n)
  }
  const sign=(name:string,paint:(g:CanvasRenderingContext2D)=>void,u:number,v:number,h:number,du:number,dv:number,height:number)=>{
    signs.add(name,paint,spot(u-du,v-dv,h),spot(u+du,v+dv,h),spot(u+du,v+dv,h+height),spot(u-du,v-dv,h+height))
  }

  // Grade follows the street survey. A shallow lip eases into the road.
  const near=drive+.82
  const step=2*half/Math.ceil(half/1.8)
  for(let u=-half;u<half-.01;u+=step){
    for(let v=-back;v<near-.01;){
      const next=Math.min(v+2.11,v<drive-1.35?drive-1.35:near)
      p.walk.quad(floor(u,v),floor(u+step,v),floor(u+step,next),floor(u,next),0xbdb9b0,step/8,(next-v)/4,v/4,u/8)
      v=next
    }
  }
  function stripe(u:number,v:number,du:number,dv:number,color:number){
    m.quad(floor(u,v,.015),floor(u+du,v,.015),floor(u+du,v+dv,.015),floor(u,v+dv,.015),color)
  }
  if(close){
    for(const dir of [-1,1])for(let n=0;n<6;n++)stripe(dir*(half-.32),-back+.21+n*1.36,.111,1.25,0xe1dbbe)
    for(const d of [-2.7,2.7]){
      for(let n=0;n<6;n++)stripe(-half+.18+n*(2*half-.55)/6,d+1.39,(2*half-.55)/6-.08,.074,0xd8d5c1)
    }
    const random=seeded(parseInt(a.code.slice(0,6),16))
    // Oil marks at either side of the service islands.
    for(const pos of islands)for(const side of [-1,1]){
      for(let j=0;j<24;j++){
        const vx=pos+random()*1.8-.9,vz=side*(1.7+random()*.79)
        const r=.015+random()**4*.104
        for(let k=0;k<6;k++){
          const vertex=(i:number)=>floor(vx+r*Math.cos(i*Math.PI/3)*1.39,vz+r*Math.sin(i*Math.PI/3),.012)
          m.tri(floor(vx,vz,.012),vertex(k),vertex(k+1),0x938e82)
        }
      }
    }
  }
  const high=Math.max(...islands.map(u=>pavement(u,0)))+4.26
  const span=half-.13,depth=Math.min(back-.12,4.39)
  box(0,0,high-.17,span*2-.12,.18,2*depth-.12,0xc0bdb3)
  box(0,0,high-.021,span*2,.688,2*depth,main)
  box(0,0,high+.667,span*2+.023,.091,2*depth+.024,0xb7b8b4)
  box(0,0,high-.049,span*2+.038,.073,2*depth+.039,accent)
  box(0,0,high+.036,span*2+.024,.018,2*depth+.024,ivory)
  const fascia=gasSign(a.site.label,main,accent)
  const branding=a.code+'-fuel'
  for(const side of [-1,1]){
    sign(branding,fascia,0,(depth+.017)*side,high-.055,Math.min(span-.11,Math.max(2.56,a.site.label.length*.182))*side,0,.704)
    sign(branding,fascia,(span+.019)*side,0,high-.055,0,-side*(depth-.53),.704)
  }
  if(close){
    for(let u=-span+.24;u<span-.13;u+=.533)box(u,0,high-.177,.023,.036,depth*2-.28,0x74797b)
    for(const u of [-span*.71,0,span*.71])for(const v of [-2.39,2.39]){
      box(u,v,high-.218,.49,.047,.49,0x777d7c)
      box(u,v,high-.231,.388,.027,.388,0xfff4cf)
      if(!u)m.lights.push(spot(u,v,high-.256))
    }
  }

  for(const [index,u] of islands.entries()){
    const y=pavement(u,0)
    box(u,0,y-.126,2.77,.26,1.057,0x7e7c73)
    box(u,0,y+.086,2.779,.115,1.063,0xd1a027)
    box(u,0,y+.15,2.72,.073,1.017,0xb8b5ad)
    const offset=index===0?1:-1
    const column=u+offset*.94
    box(column,0,y+.222,.411,high-y-.383,.473,ivory)
    box(column,0,y+.222,.427,1.176,.481,0x7d7c76)
    box(column,0,y+1.398,.429,.113,.483,main)
    for(const dir of [-1,1]){
      rim(u+dir*1.231,0,y+.21,.847,.084,danger)
      rim(u+dir*1.231,0,y+.921,.057,.087,ivory)
      rim(u+dir*1.231,0,y+1.047,.023,.084,0x554e3e)
    }
    const mid=u-offset*.249
    box(mid,0,y+.201,1.074,.266,.641,black)
    box(mid,0,y+.447,1.044,.664,.613,main)
    box(mid,0,y+1.092,1.078,.933,.63,aluminum)
    box(mid,0,y+2.006,1.072,.218,.617,main)
    box(mid,0,y+2.214,1.09,.042,.636,accent)
    if(!close)continue
    box(mid,0,y+.823,1.056,.073,.626,accent)
    for(const side of [-1,1]){
      const face=(u:number,d:number,lift:number,w:number,h:number,c:number)=>box(mid+u*side,d*side,y+lift,w,h,.027,c)
      face(0,.315,1.128,.957,.837,black)
      face(.018,.334,1.685,.742,.232,0x606458)
      sign('pump-zero',meterZero,mid+.018*side,.352*side,y+1.696,.356*side,0,.21)
      face(-.093,.336,1.372,.448,.276,0x141617)
      sign('station-screen',stationScreen,mid-.093*side,.354*side,y+1.397,.204*side,0,.231)
      for(const s of [-1,1])for(let k=0;k<4;k++)face(-.093+s*.259,.346,1.407+.062*k,.047,.028,0x9b9c93)
      face(.275,.332,1.343,.171,.303,aluminum)
      face(.275,.35,1.569,.147,.052,rubber)
      face(.275,.368,1.592,.112,.008,0x81807b)
      face(.341,.368,1.581,.005,.009,0x8bcb52)
      for(let k=0;k<3;k++)for(let l=0;l<4;l++)face(.228+k*.047,.348,1.366+l*.045,.036,.031,l===0?[0xac2f28,danger,0x458748][k]:0x303638)
      face(0,.334,1.155,.805,.164,0x59594f)
      sign('octane',gradeStrip,mid,.359*side,y+1.16,.394*side,0,.153)
      sign('fuel-no-'+index+'-'+main,gasSign('PUMP   0'+(index+1),main,accent),mid,.317*side,y+2.015,.474*side,0,.197)
      const spool=mid+side*.551
      const hose:XY[]=[[0,2.093],[.101,2.061],[.154,2.008],[.193,1.87],[.219,1.658],[.281,.758],[.272,.601],[.244,.479],[.2,.412],[.144,.38],[.088,.392],[.055,.44],[.041,.512],[.043,.627],[.089,1.113]]
      const pt=([d,h]:XY)=>spot(spool+side*d,.241*side,y+h)
      const tube=(a:XY,b:XY,r:number,c:number)=>m.rod(pt(a),pt(b),r,c,9)
      for(let j=1;j<hose.length;j++)tube(hose[j-1],hose[j],.022,rubber)
      tube([0,2.093],[.053,2.075],.039,aluminum)
      tube([.084,1.064],[.096,1.16],.031,aluminum)
      tube([.095,1.122],[.112,1.312],.036,0x267753)
      tube([.107,1.279],[.079,1.377],.057,0x309359)
      tube([.078,1.377],[-.021,1.461],.031,aluminum)
      tube([-.021,1.461],[-.12,1.525],.023,aluminum)
      tube([.109,1.143],[.013,1.178],.014,black)
      tube([.013,1.178],[.013,1.345],.014,black)
      tube([.013,1.345],[.095,1.344],.016,black)
      tube([.085,1.316],[.042,1.211],.009,aluminum)
      box(spool-side*.024,.241*side,y+1.149,.056,.361,.138,rubber)
      box(spool-side*.019,.241*side,y+1.481,.061,.047,.167,0x3d403e)
    }
  }
  const level=pavement(px,pz)
  box(px,pz,level-.223,.858,.432,1.635,0x9b9891)
  box(px,pz,level+.172,.861,.084,1.639,0xddd5c6)
  // Where a short driveway puts the sign under the canopy its pedestal
  // is shorter. Keep the lettering and the fuel grades at full size.
  const cap=pz-1.01<depth?Math.max(.758,high-level-3.49):1.92
  box(px,pz,level+.201,.386,cap+2.65,.775,main)
  box(px,pz,level+cap,.55,2.77,1.928,main)
  box(px,pz,level+cap+.2,.315,2.658,.38,main)
  box(px,pz,level+cap+2.705,.629,.159,2.011,accent)
  for(const dir of [-1,1]){
    sign(branding,fascia,px+.286*dir,pz,level+cap+1.873,0,-dir*.934,.831)
    const grades=[['Regular','5.00'],['Plus','5.19'],['Premium','5.39']]
    for(const [i,[name,value]] of grades.entries()){
      sign('price-'+i,priceLine(name,value),px+.296*dir,pz,level+cap+1.265-i*.572,0,-dir*.861,.498)
    }
  }
}
