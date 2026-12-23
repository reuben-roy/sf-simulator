import type {Seat} from './guests'
import {pi,quarter,revolved,RoomKit} from './room-kit'
import {bouquet,blossom} from './blooms'
import {Form,tau} from './workshop'
import {seeded} from './terrain'
import type {V} from './geometry'

const ivory=0xfff8ec, sage=0x4e644d, brassy=0xc19758, cream=0xffead4, plum=0x962e45
export function garland(k:RoomKit,start:V,end:V,sag:number,step=.18){
  const a=start,b=end,r=seeded(Math.abs(Math.round(start[0]*421+end[2]*951)))
  const at=(t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*t*(1-t)*sag,a[2]+(b[2]-a[2])*t]
  const n=Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2],a[1]-b[1])/step)
  const f=k.carpentry
  f.line(n,at,.009,sage)
  for(let i=0;i<n;i++){
    const p=at((i+r()*.6)/n)
    const ang=i*2.39
    const tip:V=[p[0]+Math.sin(ang)*.086,p[1]+.077*Math.sin(ang*1.7),p[2]+Math.cos(ang)*.085]
    for(let j=0;j<3;j++){
      const tilt=ang+j*2.085
      f.grid(4,2,(u,v)=>{
        const w=.068*(v-.5)*Math.sin(u*pi)
        return [p[0]+u*Math.cos(tilt)*.149-w*Math.sin(tilt),p[1]+Math.sin(ang*1.7+j)*.123*u+.038*Math.sin(u*pi)-Math.abs(w)*.369,
          p[2]+u*Math.sin(tilt)*.135+w*Math.cos(tilt)]
      },[0x35452e,0x657748,0x535b2c,0x819562][Math.floor(r()*4)])
    }
    if(i%2===0)blossom(f,r,p,tip,.066+r()*.033,[ivory,0xf89359,cream,0xb54238,0xea6947][Math.floor(r()*5)])
  }
}

// Vertical folds get wider toward the floor, with a narrow overhang at the hem.
export function damask(k:RoomKit,x:number,y:number,z:number,r:number,tint=ivory,drop=y-.102){
  const f=new Form()
  f.grid(160,18,(u,v)=>{
    const a=u*tau,n=23*a
    const edge=Math.pow(1-v,1.95)
    const curl=.012*Math.cos(n)+.009*Math.cos(n*2)+.004*Math.cos(n*3)
    const lip=.051*Math.sin(n)*Math.sin((1-v)*1.27)
    const w=r+edge*.062+lip+curl*Math.pow(1-v,.713)-.027*Math.pow(v,15)
    return [x+Math.cos(a)*w,y+.009-drop*(1-v)+.017*edge*Math.cos(n),z+Math.sin(a)*w]
  },0xffffff,(u,v)=>[u*tau*r,v*drop])
  k.mesh(f,k.finish(tint,undefined,[1.68,1.68],.964))
  k.carpentry.rod([x,y-.026,z],[x,y+.009,z],r-.015,tint,48)
  k.shade([x,.004,z],3.44*r,3.44*r,.763)
  k.block(x,z,r*1.69,r*1.69)
  k.block(x,z,r*1.65,r*1.65,pi*.25)
}

export function glass(k:RoomKit,x:number,y:number,z:number){
  const p=k.porcelain,m=k.hardware
  m.rod([x,y+.007,z],[x,y+.089,z],.0039,0xced8e0,7)
  p.rod([x,y+.001,z],[x,y+.006,z],.036,0xc0ccc7,15,.028)
  revolved(p,x,y,z,[[.004,.081],[.033,.102],[.038,.133],[.032,.171],[.029,.171],[.033,.125],[0,.093]],0xd6d5c3,15)
  p.rod([x,y+.111,z],[x,y+.143,z],.027,0x853a32,14,.034)
}
function teaLight(k:RoomKit,x:number,y:number,z:number){
  k.hardware.rod([x,y,z],[x,y+.069,z],.04,brassy,11)
  k.porcelain.rod([x,y+.067,z],[x,y+.074,z],.036,ivory,11)
  k.lightbulbs.oval([x,y+.091,z],[.009,.023,.009],0xffdda0)
}
export function banquetChair(k:RoomKit,x:number,z:number,yaw:number,tone=brassy){
  const f=k.carpentry,c=Math.cos(yaw),s=Math.sin(yaw)
  const at=(u:number,y:number,v:number):V=>[x+u*c+v*s,y,z+v*c-u*s]
  const rod=(a:V,b:V,r=.014)=>f.rod(a,b,r,tone,6)
  for(const i of [-1,1]){
    for(const j of [-1,1]){
      rod(at(i*.201,.001,j*.199),at(i*.177,.439,j*.179),.017)
      f.rod(at(i*.18,.371,j*.18),at(i*.183,.399,j*.18),.019,tone,9,.024)
    }
    rod(at(i*.187,.167,.189),at(i*.187,.167,-.189))
    rod(at(i*.179,.431,-.179),at(i*.189,.951,-.258),.017)
    f.oval(at(i*.189,.951,-.258),[.022,.024,.022],tone,undefined,false)
  }
  rod(at(.191,.187,-.18),at(-.191,.187,-.18))
  for(const y of [.57,.62,.79,.93])rod(at(.188,y,-.178-(y-.43)*.157),at(-.188,y,-.178-(y-.43)*.157),.014)
  for(let i=-2;i<=2;i++)rod(at(i*.064,.791,-.236),at(i*.065,.926,-.255),.008)
  f.box(at(0,.422,.011),[.413,.036,.399],tone,[0,yaw,0])
  f.box(at(0,.457,.023),[.395,.045,.383],cream,[0,yaw,0])
  k.shade([x,.003,z],.903,.857,.546)
  k.block(x,z,.391,.458,yaw)
}
export function weddingTable(k:RoomKit,x:number,z:number,n=6,number=1,r=.837,seats?:Seat[],guests:number[]=[]){
  const y=.787,f=k.carpentry,m=k.hardware,p=k.porcelain
  const rand=seeded(number*3199)
  damask(k,x,y,z,r,number%2?0xfdf5e4:0xf7ecd3,.203)
  revolved(f,x,0,z,[[0,.01],[.343,.01],[.332,.043],[.15,.089],[.089,.115],[.062,.285],[.085,.67],[.213,.744],[.326,.753]],0x59372a,24)
  m.rod([x,.091,z],[x,.117,z],.127,brassy,18)
  const h=y+.009
  {
    for(let i=0;i<n;i++){
      const a=i*tau/n+number*.047,s=Math.sin(a),c=Math.cos(a)
      const at=(u:number,t:number,v:number):V=>[x+u*c+(r+v)*s,h+t,z+(r+v)*c-u*s]
      const chair=at((rand()-.5)*.11,0,.24+rand()*.14)
      const yaw=a+pi+(rand()-.5)*.24
      banquetChair(k,chair[0],chair[2],yaw)
      if(seats&&guests[i])seats.push({at:[chair[0],.021,chair[2]],yaw,occupant:guests[i],sitting:true,job:'floor'})
      p.rod(at(0,0,-.203),at(0,.009,-.203),.152,brassy,24)
      p.rod(at(0,.006,-.203),at(0,.021,-.203),.113,ivory,28,.141)
      p.rod(at(0,.019,-.203),at(0,.024,-.203),.106,0xe0dace,26)
      f.box(at(0,.037,-.206),[.092,.024,.229],i%3===1?plum:sage,[0,a+.119,0])
      m.box(at(0,.052,-.194),[.094,.009,.022],brassy,[0,a+.119,0])
      for(const side of [-1,1]){
        m.rod(at(.182*side,.011,-.101),at(.182*side,.011,-.28),.007,0xe1ba7d,6,.0037)
        m.box(at(.182*side,.011,-.279),[.018,.009,.055],0xe6c694,[0,a,0])
      }
      glass(k,...at(.134,0,-.367))
    }
  }
  for(let j=0;j<3;j++)teaLight(k,x+.234*Math.sin(j*2.13),h,z+.23*Math.cos(j*2.13))
  const flowers=[0xf0987d,0xe68b43,0xb03f3b,0xffdfb4]
  bouquet(f,rand,[x,h+.092,z],.814,flowers[number%4],7)
  revolved(m,x,h,z,[[0,.012],[.094,.006],[.098,.099],[.049,.195],[.065,.214],[.071,.218]],brassy,15)
  m.rod([x-.17,h,z],[x-.17,h+.304,z],.005,brassy,6)
  f.box([x-.17,h+.321,z],[.111,.127,.003],ivory,[0,-quarter,0])
  k.decal([x-.173,h+.32,z],.11,.126,g=>{
    g.fillStyle='#fff2cf';g.fillRect(0,0,180,200);g.textAlign='center'
    g.fillStyle='#793227';g.font='italic 131px Georgia';g.fillText(String(number),90,142)
  },[0,-quarter,0],k.static,180,200)
}
export function weddingCake(k:RoomKit,x:number,z:number,eye:V){
  const f=k.carpentry,m=k.hardware
  const h=.847
  damask(k,x,h,z,.664,0xf5dfad)
  revolved(m,x,h+.01,z,[[0,.001],[.189,.001],[.173,.019],[.068,.089],[.101,.13],[.345,.151],[.346,.173],[0,.173]],brassy)
  const rand=seeded(321)
  let a=h+.182
  for(const [i,r]of [.282,.207,.141].entries()){
    const height=.195-i*.017
    const frost=0xffefcf
    revolved(k.porcelain,x,a,z,[[.001,0],[r-.003,.001],[r,.011],[r,height-.009],[r-.008,height],[.001,height]],frost,41)
    for(let g=0;g<10;g++){
      const t=a+.009+g*(height-.018)/10
      f.rod([x,t,z],[x,t+.008,z],r+.003,g%2?0xf8e4c0:0xffecca,44,r+.001)
    }
    for(let j=0;j<46;j++){
      const ang=tau*j/46
      f.oval([x+r*Math.sin(ang),a+.014,z+r*Math.cos(ang)],[.016,.013,.017],i%2?cream:ivory,undefined,false)
    }
    for(let j=0;j<5;j++){
      const ang=4.99-i*.697+j*.141
      blossom(f,rand,[x,a+.034,z],[x+(r+.023)*Math.sin(ang),a+.071+j*.026,z+(r+.023)*Math.cos(ang)],.046,[plum,0xf5984b,ivory][(i+j)%3])
    }
    a+=height
  }
  for(let i=0;i<6;i++)blossom(f,rand,[x,a,z],[x+.089*Math.sin(i*2.39),a+.066+rand()*.047,z+.077*Math.cos(i*2.39)],.052,i%2?plum:cream)
  k.subjects.push({subject:'sugar',points:()=>[[x,h+.34,z],[x,a+.04,z]]})
  k.exhibit('wedding-cake',[x,h+.392,z],'The last slice',eye,{
    label:'Orange blossom & almond',
    text:w=>w.wedding?.house?'The couple promised the top tier to their grandmothers. They left the rest with a stack of mismatched plates.':'Eight test batches. Elena and Rosario kept choosing the one with orange blossom, even when Luz put a different number beside it.',
    select:(_,a)=>a.id==='saturday:meal'
  })
}
