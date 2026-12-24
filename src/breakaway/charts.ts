import survey from '../geography.json'
import {project,streets,type XY} from '../terrain'
import type {Backlot} from './backlot'
import type {Pilot} from './pilot'
import {stops} from './backlot'

const size=1200,w=14100,h=11500,west=-8520,north=-5080

function disk(g:CanvasRenderingContext2D,x:number,y:number,r:number,fill:string){
  g.fillStyle=fill;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
export function fromMap(x:number,y:number):XY{return [x*w+west,y*h+north]}
export function cityMap(canvas:HTMLCanvasElement,x:number,z:number){
  const g=canvas.getContext('2d')!
  const ratio=size/w
  canvas.width=size;canvas.height=Math.round(h*ratio)
  g.setTransform(ratio,0,0,ratio,-west*ratio,-north*ratio)
  g.fillStyle='#183844';g.fillRect(west,north,w,h)
  function shapes(polys:number[][][],color:string){
    g.fillStyle=color
    for(const ring of polys){
      g.beginPath()
      for(const q of ring)g.lineTo(...project(q as XY))
      g.closePath();g.fill()
    }
  }
  shapes(survey.land,'#303d3f');shapes(survey.parks,'#355849');shapes(survey.water,'#183844')
  for(const main of [false,true]){
    g.strokeStyle=main?'#859292':'#526161';g.lineWidth=main?23:9
    g.beginPath()
    for(const r of streets())if(r.major===main){g.moveTo(...r.a);g.lineTo(...r.b)}
    g.stroke()
  }
  g.textAlign='center';g.textBaseline='middle'
  g.font='bold 260px "DM Sans Variable",sans-serif'
  g.shadowBlur=7;g.shadowColor='#10191b';g.fillStyle='#e4ebe3'
  for(const [text,u,v] of [
    ['Presidio',-4660,-3210],['Richmond',-5390,-1130],['Sunset',-5890,1550],
    ['Twin Peaks',-2700,1920],['Mission',200,1830],['Marina',-1730,-3600],
    ['Downtown',620,-2080],['Bayview',2320,4190],['Excelsior',-1440,5100],
  ] as const)g.fillText(text,u,v)
  g.shadowBlur=0
  for(const [i,p] of stops.entries()){
    disk(g,p.x,p.z,228,'#172125')
    disk(g,p.x,p.z,193,'#ffae50');g.fillStyle='#162127'
    g.fillText(String(i+1),p.x,p.z)
  }
  disk(g,x,z,104,'#15232b');disk(g,x,z,81,'#eefff8');disk(g,x,z,60,'#42d2e1')
}

export function compass(canvas:HTMLCanvasElement,p:Pilot,lot:Backlot){
  if(!canvas.clientWidth)return
  const g=canvas.getContext('2d')!
  const r=canvas.width*.5,s=r/Math.min(210,94+p.drop*.62),{x,z}=p.p
  g.setTransform(1,0,0,1,r,r)
  g.fillStyle='#18262c';g.fillRect(-r,-r,r*2,r*2)
  g.rotate(p.yaw-Math.PI)
  g.scale(s,s);g.translate(-x,-z)
  const range=(r/s+35)**2
  g.strokeStyle='#48565b'
  for(const road of lot.block.roads){
    const reach=r/s+road.len+12
    if(Math.abs(road.a[0]-x)>reach||Math.abs(road.a[1]-z)>reach)continue
    g.lineWidth=road.width*2.32
    g.beginPath();g.moveTo(...road.a);g.lineTo(...road.b);g.stroke()
  }
  g.fillStyle='#334249';g.beginPath()
  for(const t of lot.targets.values()){
    if(t.kind!=='building'||(x-t.x)**2+(z-t.z)**2>range)continue
    g.moveTo(...t.points[0])
    for(const a of t.points)g.lineTo(...a)
    g.closePath()
  }
  g.fill()
  for(const t of lot.targets.values()){
    if(lot.resolve(t)!==t||(x-t.x)**2+(z-t.z)**2>range)continue
    if(t.kind==='car'){
      if((x-t.x)**2+(z-t.z)**2<900)disk(g,t.x,t.z,3.45/s,'#b0c2bf')
    }else if(t.kind==='tank'||t.kind==='fuel'||t.kind==='turret'){
      const c=t.kind==='tank'?'#5ce4f2':t.kind==='fuel'?'#ff8351':'#ffd071'
      disk(g,t.x,t.z,9.62/s,'#152025');disk(g,t.x,t.z,6.7/s,c)
    }
  }
  g.setTransform(1,0,0,1,r,r)
  g.fillStyle='#fff2dd26';g.beginPath();g.moveTo(0,0);g.lineTo(-41,-88);g.lineTo(41,-88);g.closePath();g.fill()
  g.beginPath();g.moveTo(0,-21);g.lineTo(-14,13);g.lineTo(0,6);g.lineTo(14,13);g.closePath()
  g.lineWidth=6;g.strokeStyle='#121c22';g.stroke();g.fillStyle='#fff5df';g.fill()
  g.textAlign='center';g.textBaseline='middle';g.font='bold 23px Arial'
  const nx=-(r-19)*Math.sin(p.yaw),nz=(r-19)*Math.cos(p.yaw)
  disk(g,nx,nz,16,'#111c20');g.fillStyle='#fff';g.fillText('N',nx,nz+1)
}
