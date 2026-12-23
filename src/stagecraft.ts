import * as T from 'three'
import {RoomKit,quarter,revolved} from './room-kit'
import {Form,tau} from './workshop'
import type {V} from './geometry'
import {seeded} from './terrain'
import {dedication,marigolds} from './last-dance'
import {person} from './people'
import {marigoldBunch} from './blooms'
import {texture} from './geometry'

// Pleat the fabric in three dimensions. A tieback gathers the folds
// without lifting the hem or moving the hooks along the rail.
export function drape(k:RoomKit,at:V,width:number,height:number,yaw:number,tie=0,color=0x9f3829){
  const [x,y,z]=at
  const cloth=k.finish(color,'cloth',[width*2.6,height*2.2],.94)
  const f=new Form()
  const folds=Math.max(4,Math.round(width/.118))
  const edge=(u:number,v:number):V=>{
    const pinch=Math.exp(-Math.pow((v-.386)*5.1,2))*tie
    const a=(u-.5)*width*(1-.669*Math.abs(pinch))+width*pinch*.228
    const phase=(u*folds+.106*Math.sin(u*42+v*4)+.091*Math.sin(v*8+u*13))*tau
    const b=(.049*Math.sin(phase)+.023*Math.sin(.553*phase))*(1.46-.596*v-.78*Math.abs(pinch))
    return [x+Math.cos(yaw)*a+Math.sin(yaw)*b,y+v*height+.019*Math.cos(phase)*(1-v),z+Math.cos(yaw)*b-Math.sin(yaw)*a]
  }
  f.grid(8*folds,26,edge,0xffffff)
  k.mesh(f,cloth)
  if(tie!==0){
    const center=edge(.5,.386)
    const cord=(t:number,h:number):V=>{
      const u=.031+width*.195,a=u*Math.cos(t*tau),b=.066*Math.sin(t*tau)
      return [center[0]+Math.cos(yaw)*a+Math.sin(yaw)*b,center[1]-.036*Math.sin(t*tau)+h,center[2]+Math.cos(yaw)*b-Math.sin(yaw)*a]
    }
    for(const v of [-.01,0,.01])k.hardware.line(24,t=>cord(t,v),.009,0xdaad55)
  }
}
export function festoon(k:RoomKit,from:V,to:V,sag=.42,pitch=.316){
  const length=Math.hypot(to[0]-from[0],to[2]-from[2])
  const n=Math.ceil(length/pitch)
  const wire=(t:number):V=>[from[0]+(to[0]-from[0])*t,from[1]+(to[1]-from[1])*t-4*t*(1-t)*sag,from[2]+(to[2]-from[2])*t]
  k.carpentry.line(n,wire,.0057,0x312927)
  for(let i=1;i<n;i++){
    const [x,y,z]=wire(i/n)
    k.carpentry.rod([x,y+.007,z],[x,y-.053,z],.016,0x312727,7,.021)
    k.lightbulbs.oval([x,y-.077,z],[.029,.042,.029],i%3===0?0xffdc93:0xffedb9,undefined,false)
  }
}

// The worn, patterned weave is generated once, including the straight
// selvages, alternating borders and abrasions by the feet of the chairs.
let kilim:T.CanvasTexture|undefined
function weave(){
  const r=seeded(991)
  return kilim??=texture(g=>{
    const w=1536,h=1024
    const colors=['#993627','#d5a462','#284848','#742f25','#16373b','#ebc689','#2d494c','#bb5735']
    g.fillStyle=colors[0];g.fillRect(0,0,w,h)
    const line=(margin:number,size:number,tone:number)=>{
      g.strokeStyle=colors[tone];g.lineWidth=size;g.strokeRect(margin,margin,w-2*margin,h-2*margin)
    }
    const lozenge=(x:number,y:number,dx:number,dy:number,color:number)=>{
      g.fillStyle=colors[color]
      g.beginPath();g.moveTo(x-dx,y);g.lineTo(x,y-dy);g.lineTo(x+dx,y);g.lineTo(x,y+dy);g.fill()
    }
    const medal=(x:number,y:number,d:number,scale:number,seed:number)=>{
      const ring=[seed,5,1,4,7,1,4]
      for(const [i,a] of [1,.936,.866,.672,.483,.314,.161].entries())lozenge(x,y,d*a,d*a*scale,ring[i])
      for(let i=0;i<4;i++){
        const a=1-i%2*2,b=i<2?1:-1
        lozenge(x+.362*d*a,y+.362*d*scale*b,.122*d,.122*d*scale,2)
        lozenge(x+.362*d*a,y+.362*d*scale*b,.048*d,.048*d*scale,5)
      }
    }
    for(let i=0;i<12;i++)for(let j=0;j<8;j++){
      const x=i*128+64,y=j*128+64
      for(const [d,c] of [[64,3],[56,0],[21,7],[13,1],[8,2]])lozenge(x,y,d,d,c)
    }
    for(const [a,s,c]of [[82,165,4],[18,21,7],[32,6,1],[54,7,5],[137,9,1],[153,8,7]])line(a,s,c)
    for(let j=0;j<2;j++){
      for(let i=0;i<16;i++)medal(117+i*86.8,j===0?94:930,39,.93,i%2===0?7:1)
      for(let i=0;i<9;i++)medal(93+j*1350,177+i*84,34,1.146,i%2===0?1:7)
    }
    for(const s of [-1,1]){
      for(const t of [-1,1]){
        medal(768+s*459,512+t*223,99,.994,4)
        medal(768+s*208,512+t*237,76,.998,5)
      }
      medal(768+s*385,512,191,.956,6)
      medal(768,512+s*282,54,1,2)
    }
    medal(768,512,205,1.045,4)
    for(let i=0;i<173000;i++){
      g.fillStyle=r()<.48?'#170f0e26':'#ffebc426';g.fillRect(r()*w,r()*h,2+r()*6,.5+r()*3)
    }
    for(let j=0;j<h;j+=3){g.fillStyle='#17142041';g.fillRect(0,j,w,1)}
    for(let i=0;i<w;i+=3){g.fillStyle='#ffe5c117';g.fillRect(i,0,1,h)}
  },1536,1024)
}
export function stageRug(k:RoomKit,x:number,z:number,w:number,h:number,yaw=0){
  const mat=k.own(new T.MeshStandardMaterial({map:weave(),roughness:.975}))
  const pad=k.box([x,.002,z],[w,.008,h],mat,.002,yaw)
  pad.castShadow=false
  const rand=seeded(93506)
  for(let s=-1;s<=1;s+=2)for(let i=0;i<h;i+=.016){
    const ox=(w*.499+.022)*s,oz=i-h*.499
    k.carpentry.box([x+ox*Math.cos(yaw)+oz*Math.sin(yaw),.003,z+oz*Math.cos(yaw)-ox*Math.sin(yaw)],[.046+rand()*.051,.004,.009+rand()*.006],rand()<.61?0xb18b61:0xdfbc95,[0,yaw+rand()*.275-.132,0])
  }
}

export function flowerJar(k:RoomKit,where:'mission'|'hall',at:V,eye:V){
  const [x,y,z]=at
  const handbill=new T.Group()
  k.static.add(handbill)
  const jar=0x478583
  revolved(k.porcelain,x,y,z,[[0,.001],[.069,.001],[.073,.013],[.073,.162],[.062,.179],[.049,.184],[.05,.203],[.05,.207],[.046,.207],[.046,.188],[.031,.094],[0,.055]],jar,36)
  for(const h of [.184,.19,.2])revolved(k.porcelain,x,y+h,z,[[.05,-.003],[.054,0],[.05,.003]],0x8db7a4,32)
  k.shade([x,y+.003,z],.328,.279,.756)
  const fresh=new Form()
  marigoldBunch(fresh,x,y+.101,z)
  k.mesh(fresh,k.bare,handbill)
  const band=new Form()
  revolved(band,x,y+.127,z,[[.074,0],[.074,.036]],0xe6c997)
  const name=k.own(texture(()=>{},512,160))
  const strip=new Form()
  strip.grid(21,2,(u,v)=>[x+Math.sin((u-.5)*1.54)*.0745,y+.128+v*.034,z+Math.cos((u-.5)*1.54)*.0745],0xffffff)
  k.mesh(strip,k.own(new T.MeshLambertMaterial({map:name,side:T.DoubleSide})),handbill,false)
  k.mesh(band,k.bare,handbill)
  let update=-1
  k.animation.push((t,w)=>{
    if(update===w.step)return
    update=w.step
    const d=dedication(w,where)
    handbill.visible=!!d?.fresh
    if(!d?.fresh)return
    const g=(name.image as HTMLCanvasElement).getContext('2d')!
    g.fillStyle='#e6c997';g.fillRect(0,0,512,160)
    g.fillStyle='#273b48';g.font='italic bold 107px Georgia';g.textAlign='center'
    g.fillText(person(d.giver).name,254,115,462)
    name.needsUpdate=true
  })
  k.exhibit('flowers',[x,y+.305,z],'The green jar',eye,{
    label:'Read the note',select:(_,a)=>a.id==='vase:'+where,
    text:w=>{
      const d=dedication(w,where)
      if(d?.fresh)return (d.giver===w.lead?'You':person(d.giver).name)+' left six marigolds from the plaza. A strip of paper around the jar says “A little water every morning, please.”'
      if(w.people[w.lead].items.includes(marigolds))return 'Six stems, just enough to fill the jar. There’s a pen and some brown paper for your name.'
      if(d)return 'The last of the petals went into a book. The paper sleeve still says “'+person(d.giver).name+'.”'
      return 'A scrap of paper under the jar says “If you’re by the station at 24th and Mission, the flower stand has marigolds.”'
    }
  })
}
