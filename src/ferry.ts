import * as T from 'three'
import {texture,type V} from './geometry'
import {Masonry,Wall,bronze,granite,iron,limestone,tau,gilt} from './masonry'

const clerestory=0x4e5d61,cap=0xe3dfd5,pewter=0x817f78
const washed=0xd7d4c9,ash=0xb9b7af,black=0x222523
const center=13.82
export function handsAt(minutes:number){
  return {hour:tau*((minutes%720)/720),minute:tau*((minutes%60)/60)}
}
function face(c:CanvasRenderingContext2D,minutes:number){
  c.save()
  c.translate(320,320)
  const aged=c.createRadialGradient(-47,-47,68,0,0,298)
  aged.addColorStop(0,'#f2efe6');aged.addColorStop(.57,'#e4ddca')
  aged.addColorStop(.96,'#b8b2a2');aged.addColorStop(1,'#706b60')
  c.fillStyle=aged;c.fillRect(-320,-320,640,640)
  const disc=(r:number,fill:string,stroke:string,w:number)=>{
    c.beginPath();c.arc(0,0,r,0,tau)
    c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=w;c.stroke()
  }
  disc(308,'#e3dfd4','#363127',4)
  disc(231,'#888679','#584f46',7)
  disc(213,'#d9d6ce','#f7f3ed',6)
  disc(167,'#c2ceca','#6e6961',6)
  c.save()
  c.strokeStyle='#514f49'
  for(let i=0;i<8;i++){
    c.fillStyle='#848279';c.fillRect(-4,0,9,168)
    c.fillStyle='#fdf9e2';c.fillRect(-1,0,4,164)
    c.rotate(tau/8)
  }
  c.restore()
  disc(110,'transparent','#fff7ef',6)
  const hours=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI']
  c.fillStyle='#191919';c.textAlign='center';c.textBaseline='middle'
  for(let j=0;j<60;j++){
    c.fillRect(j%5?-3:-6,-317,j%5?6:12,j%5?19:25)
    if(!(j%5)){
      c.save();c.font='bold 73px Georgia,serif'
      c.scale(.79,1.28);c.fillText(hours[j/5],0,-208,139);c.restore()
    }
    c.rotate(tau/60)
  }
  const {hour,minute}=handsAt(minutes)
  for(const [angle,len,w]of [[hour,184,20],[minute,269,14]]){
    c.save()
    c.rotate(angle)
    c.shadowColor='#403727a8';c.shadowBlur=8;c.shadowOffsetX=4;c.shadowOffsetY=8
    c.beginPath()
    c.moveTo(0,-len);c.lineTo(w,-.719*len)
    c.lineTo(w*.51,-.638*len);c.lineTo(w*.65,27);c.lineTo(-w*.65,27)
    c.lineTo(-w*.51,-.638*len);c.lineTo(-w,-.719*len);c.closePath()
    c.fill();c.restore()
  }
  disc(16,'#1c1d17','#42382c',4)
  disc(7,'#534f40','#a69877',2)
  c.restore()
}

function clockFaces(m:Masonry){
  const dial=texture(c=>face(c,0),640,640)
  dial.anisotropy=8
  const mat=new T.MeshLambertMaterial({map:dial,emissiveMap:dial,emissive:0xffda99,emissiveIntensity:0})
  const circle=new T.CircleGeometry(4.54,80)
  for(let j=0;j<4;j++){
    const a=tau*j/4,w=m.wall(0,center,a)
    const p=(theta:number,r:number,z:number)=>w.p(r*Math.sin(theta),39.38+r*Math.cos(theta),z)
    const mesh=new T.Mesh(circle,mat)
    mesh.position.set(...w.p(0,39.38,7.482))
    mesh.rotation.y=-a
    mesh.receiveShadow=true
    m.root.add(mesh)
    for(const [r,depth,thick,tint]of [[4.66,7.37,.121,0x756e65],[4.54,7.526,.072,black]]){
      for(let i=0;i<72;i++){
        const b=tau*i/72,c=tau*(i+1)/72
        m.ironwork.rod(p(b,r,depth),p(c,r,depth),thick,tint,5)
      }
    }
    for(let i=0;i<60;i++){
      const angle=tau*i/60
      m.ironwork.rod(p(angle,4.46,7.53),p(angle,4.766,7.53),i%5?.043:.066,black,4)
    }
  }
  let shown=-1
  return (clock:number,night:number)=>{
    mat.emissiveIntensity=.87*night
    const t=Math.floor(clock)%720
    if(t===shown)return
    shown=t
    face((dial.image as HTMLCanvasElement).getContext('2d')!,t)
    dial.needsUpdate=true
  }
}
function campanile(m:Masonry){
  const w=m.wall(0,center)
  w.box(0,10,0,14.27,35.8,14.27,washed)
  for(let j=0;j<4;j++){
    const a=tau*j/4,f=m.wall(0,center,a)
    for(let k=-1;k<=1;k++){
      const x=k*4.51
      f.panel(x,18.63,7.147,3.894,26.06,0xbfbdb2)
      f.panel(x,18.67,7.157,3.749,25.87,0xd4d2ca)
      for(const h of [20.83,26.62,32.01]){
        if(k===0&&h===32.01)continue
        f.panel(x,h,7.221,.604,1.937,iron)
        f.bar(x,h,7.296,.057,1.84,0x968e81)
        f.box(x,h-.089,7.254,.81,.12,.34,cap)
      }
    }
    for(const d of [-1,1]){
      for(const h of [7.19,7.29]){
        f.box(d*6.794,16.94,h,.795,28.35,.14,cap)
      }
      f.box(d*2.337,16.94,7.247,.534,28.35,.196,0xe1ded4)
      f.bar(d*2.657,16.94,7.272,.067,28.27,pewter)
    }
    for(let i=-3;i<=3;i++)f.panel(i*1.88,46.634,7.08,1.19,1.047,iron)
    for(let i=-2;i<=2;i++){
      f.arch(i*2.62,50.23,6.53,1.891,5.67,.169,2)
      for(const y of [50.13,50.44,50.81,51.21])f.bar(i*2.62,y,6.81,2.47,.059)
    }
    for(let i=-5;i<=5;i++)f.box(i*1.366,48.34,7.559,.46,.47,.91,washed)
    for(let i=-1;i<=1;i++)f.arch(i*2.647,60.06,4.116,1.763,3.497,.143,2)
    for(let i=-2;i<=2;i++){
      const u=i*3.21
      f.box(u,57.78,6.689,.711,1.089,.71,washed)
      f.box(u,58.858,6.689,.912,.161,.88,cap)
    }
    for(let i=0;i<18;i++)f.bar((i-8.5)*.746,57.86,6.615,.053,.868,pewter)
    f.box(0,58.73,6.62,13.85,.121,.15,cap)
  }
  for(const [y,dy,d,tint] of [
    [45.29,.27,14.57,pewter],[45.56,.34,15.12,cap],[45.91,.31,15.43,ash],
    [46.12,1.95,14.03,washed],[47.91,.59,14.77,ash],[48.55,.27,15.64,pewter],
    [48.86,.414,16.142,cap],[49.23,.9,14.29,washed],[49.91,.371,14.74,cap],
    [50,6.06,13,0x575951],[55.92,.31,13.96,cap],[56.23,.49,14.29,ash],
    [56.73,.14,14.77,pewter],[56.87,.43,15.23,cap],[57.37,.68,13.99,ash],
    [58.01,1.47,9.27,washed],[59.51,.51,9.76,cap],[59.91,3.86,8.15,0x5c5a50],
    [63.67,.581,8.94,washed],[64.293,.331,9.33,cap],
  ])w.box(0,y,0,d,dy,d,tint)
  for(const y of [50.08,60.02]){
    const small=y>56,h=small?3.96:5.91,half=small?3.957:6.431,dd=half*2/(small?3:5)
    for(let j=0;j<4;j++){
      const f=m.wall(0,center,tau*j/4)
      for(let k=0;k<(small?3:5);k++){
        const x=k*dd-half
        const p=f.p(x,y,half+.156),q=f.p(x,y+h,half+.156)
        m.ashlar.rod(p,q,.314,washed,8,.234)
        for(const o of [0,h-.33])f.box(x,y+o,half+.156,.82,.39,.78,cap)
      }
    }
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=6.551*a,z=center+6.547*b
    m.drum(58.87,59.61,.42,.381,washed,9,x,z)
    m.drum(59.61,60.56,.42,.061,pewter,9,x,z)
  }
  for(const [y,up,r1,r2,tint] of [
    [64.481,65.46,4.148,3.69,washed],[65.46,65.93,3.96,3.79,cap],
    [65.941,68.793,2.613,2.499,iron],[68.81,69.3,3.07,2.897,cap],
    [69.31,71.17,2.622,1.527,0x677a7c],[71.17,71.68,1.519,.834,0x5a6b70],
    [71.67,72.05,.99,.73,bronze],[71.983,73.1,.69,.143,gilt],[73,76.19,.076,.046,iron]
  ])m.drum(y,up,r1,r2,tint,16,0,center)
  for(let j=0;j<12;j++){
    const a=tau*j/12
    m.drum(65.93,68.87,.207,.171,cap,7,2.67*Math.cos(a),center+2.67*Math.sin(a))
  }
  m.flag(.073,76.05,center,3.82,2.156,'#aa312e',true)
  return clockFaces(m)
}

function entrance(w:Wall){
  const {m}=w
  const width=27.43,d=23.71
  w.box(0,-2,20.12,width,17.53,7.08,washed)
  for(const [y,h,l,c] of [[.75,.62,1.1,pewter],[1.37,.24,.94,cap],[8.9,.181,.81,pewter],[9.08,.311,1,washed],[13.62,.305,.61,ash],[13.91,.216,.72,cap],[14.14,.213,.934,pewter],[14.36,.314,1.37,cap],[15.39,.23,.65,0x727775]])
    w.box(0,y,d-.12,width+l*.489,h,l,c)
  for(let i=-2;i<=2;i++){
    const u=i*5.274
    w.arch(u,.82,d,4.29,7.77,.337,4)
    w.arch(u,9.44,d,3.417,3.87,.195,3)
    for(const s of [-1,1]){
      w.box(u+s*2.391,.81,d+.36,.53,5.4,.73,ash)
      w.box(u+s*2.37,1.11,d+.34,.77,.36,.87,pewter)
      w.box(u+s*2.37,6,d+.46,.72,.24,.89,cap)
      w.box(u+s*.863,.91,d+.138,1.59,2.974,.157,0x374749)
      w.panes(u+s*.863,1.55,d+.24,1.39,2.08,2,2,0x1c3534)
      w.bar(u+s*.161,2.02,d+.314,.053,.631,gilt)
    }
    for(let j=0;j<5;j++)w.panel(u-2.11+1.052*j,8.72,d+.424,.32,.24,0x7e7061)
  }
  w.lettering('FERRY BUILDING',0,14.97,d+.153,15.6,.795,'#494442')
  // Barrel-vaulted awning over the main doors. The trusses rest on
  // paired metal standards, leaving the center of the arcade open.
  const p=(x:number,t:number,offset=0):V=>w.p(x,4.568+1.21*Math.sin(Math.PI*t)+offset,23.86+9.58*t)
  for(let i=0;i<18;i++){
    const a=i/18,b=(i+1)/18
    m.ashlar.quad(p(-11.46,a),p(-11.46,b),p(11.46,b),p(11.46,a),0xc6b79d)
    for(const x of [-11.47,-6.24,0,6.24,11.47]){
      m.ironwork.rod(p(x,a,-.087),p(x,b,-.087),.057,iron,6)
      m.ironwork.rod(p(x,a,.054),p(x,b,.054),.037,0x6b5e4d,5)
    }
    if(i%2===0)m.ironwork.rod(p(-11.52,a,-.119),p(11.52,a,-.119),.044,0x554b3e,5)
  }
  for(const x of [-10.77,-5.42,5.42,10.77]){
    w.line([x,.45,32.45],[x,4.96,32.45],.098,iron,10)
    for(const s of [-1,1])w.line([x,3.42,32.45],[x+s*.846,4.96,32.45],.074,iron)
    w.line([x,1.15,32.45],[x,1.99,32.45],.144,pewter,9)
  }
  w.box(0,4.453,33.444,23.044,.253,.146,0x594b3b)
}

// Arches are built at true street scale. The west and bay elevations
// share sills and bands. Their entry canopies are different.
function hallSide(w:Wall,front:boolean){
  const {m}=w
  const d=17.76
  for(const [y,h,l,c] of [[.33,.991,.85,0x746d61],[1.309,.275,.968,ash],[7.65,.227,.657,pewter],[7.87,.333,.891,cap],[13.22,.272,.628,pewter],[13.475,.436,.808,cap],[13.91,.23,1.02,ash],[14.19,.16,1.276,cap],[15.12,.163,.73,pewter]])
    w.box(0,y,d-.09,195.819,h,l,c)
  for(let i=-15;i<=15;i++){
    if(front&&Math.abs(i)<3)continue
    const u=6.28*i
    w.arch(u,.61,d,5.17,6.616,.39,5)
    w.panel(u,1.231,d+.089,4.996,3.394,0x283233)
    w.panes(u,1.62,d+.14,4.44,2.82,4,2,iron)
    w.box(u,1.28,d+.221,4.11,.249,.084,0x314442)
    w.bar(u+.136,1.95,d+.274,.054,.77,gilt)
    w.arch(u,8.469,d,4.615,4.296,.257,4)
    w.box(u,14.622,d+.132,5.824,.048,.089,pewter)
    for(let k=-2;k<=2;k++){
      w.box(u+1.141*k,13.123,d+.291,.32,.31,.28,ash)
      w.bar(u+1.141*k,8.507,d+.082,.08,4.18-.19*k*k,0x403d35)
    }
    for(let j=0;j<8;j++)w.box(u-3.094,.929+j*.534,d+.257,.87,.513,.94,m.stone(granite))
    w.box(u-3.094,5.136,d+.28,1.121,.291,1.137,cap)
    w.box(u-3.094,5.457,d+.28,1.011,.151,1.026,ash)
    w.box(u-3.094,8.221,d+.317,.49,4.808,.676,washed)
    w.box(u-3.094,.503,d+.327,1.37,.95,1.341,pewter)
    if(front&&Math.abs(i)%4===0){
      const end=w.p(u,19.386,d+.259)
      const color=['#305978','#9a5130','#ceb458','#ddd5b0'][Math.abs(i)/4]
      w.line([u,14.741,d],[u,19.421,d+.26],.047,pewter,8)
      m.flag(...end,2.1,1.143,color)
    }
    if(front&&Math.abs(i)>=4&&Math.abs(i)<=13){
      for(const x of [-1.81,1.81]){
        w.line([u+x,3.95,d+2.32],[u+x,5.26,d+.41],.036,iron)
        w.line([u+x,3.95,d+2.32],[u+x,4.11,d+.33],.042,iron)
      }
      const color=Math.floor((i+16)*.31)%2===0?0x2e5b52:0xc8b993
      m.ashlar.quad(w.p(u-2.245,4.414,d+.315),w.p(u-2.245,3.916,d+2.352),w.p(u+2.245,3.916,d+2.352),w.p(u+2.245,4.414,d+.315),color)
      w.panel(u,3.65,d+2.352,4.49,.291,color)
    }
  }
  w.line([-97,15.282,d],[97,15.282,d],.103,iron,7)
  if(front)entrance(w)
}

export function ferryBuilding(m:Masonry){
  const f=m.wall()
  f.box(0,-4,0,195.6,19.262,35.393,0xc6c3b9)
  f.box(0,14.74,0,194,.94,33.8,0x79746c)
  for(const side of [-1,1]){
    const w=m.wall(0,0,side===1?0:Math.PI)
    hallSide(w,side===1)
    m.ashlar.quad(w.p(-96,15.477,17),w.p(96,15.477,17),w.p(92,19.071,4.17),w.p(-92,19.071,4.17),0x667673)
    for(let i=-89;i<=89;i+=2)
      w.line([i,15.531,17],[i,19.182,4.2],.046,clerestory,4)
    w.panes(0,19,4.311,184,1.492,107,2)
    for(let j=0;j<2;j++){
      const x=j?47:-47,z=4.711
      for(let i=-9;i<=9;i++){
        const a=x+i*1.673
        w.line([a,17.02,z],[a,20.97,z],.051,iron)
        w.line([a,17.02,z+3.31],[a,20.76,z],.044,pewter)
      }
      for(const h of [19.121,20.67])w.line([x-15.093,h,z],[x+15.093,h,z],.054,iron)
    }
    w.lettering('PORT OF SAN FRANCISCO',-47,19.989,4.927,30.03,2.482,'#102e39','Arial',side===1)
    w.lettering('PORT OF SAN FRANCISCO',47,19.989,4.927,30.03,2.482,'#102e39','Arial',side===1)
    const end=m.wall(97.88*side,0,-Math.PI*.5*side)
    end.box(0,.55,0,35.48,14.68,.25,m.stone(limestone))
    for(let i=-2;i<=2;i++){
      end.arch(i*6.47,.77,.173,5.17,6.68,.422,5)
      end.arch(i*6.47,8.174,.173,4.576,4.554,.363,4)
    }
    for(const h of [7.94,13.54,15.261])end.box(0,h,0,36.28,.387,.983,cap)
  }
  f.box(0,18.78,0,184,1.633,8.429,iron)
  f.box(0,20.414,0,185,.467,9.526,0x566761)
  const tick=campanile(m)
  return {root:m.finish(),tick}
}
