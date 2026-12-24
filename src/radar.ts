import { footpath, localDetours, type District } from './footpaths'
import survey from './geography.json'
import type {Incidents} from './structures/city'
import {paintClosures} from './structures/closure-map'
import {nearbyBuildings,footprint} from './buildings'
import {start} from './panhandle'
import {hasTracks} from './rail'
import { distance, project, type Road, type XY } from './terrain'

export class Radar {
  path: XY[] = []
  target: XY | null = null
  constructor(private canvas: HTMLCanvasElement,private city?:Incidents) {}
  private streets: XY[] = []
  private origin?: XY
  guide(
    start: XY,
    finish: XY | null,
    district?: District,
    coffee?: XY,
    encounter?: XY | null,
  ) {
    this.target = finish
    this.streets = finish ? footpath(start, finish, this.origin) : []
    this.path = this.streets
    if (this.streets.length && district)
      this.refresh(start, district, coffee, encounter)
  }
  refresh(center: XY, district: District, coffee?: XY, encounter?: XY | null) {
    if (!this.streets.length && this.target)
      this.streets = footpath(center, this.target, this.origin)
    this.path = localDetours(this.streets, center, district, coffee, encounter)
  }
  private chart?:HTMLCanvasElement
  private center:XY=[Infinity,Infinity]
  private cartography(x:number,z:number,roads:Road[]){
    const tile=this.chart??=document.createElement('canvas')
    this.center=[x,z]
    tile.width=tile.height=1032
    const ctx=tile.getContext('2d')!
    ctx.setTransform(2,0,0,2,516-x*2,516-z*2)
    const minX=x-258,minZ=z-258
    ctx.fillStyle='#30596b'
    ctx.fillRect(minX,minZ,516,516)
    const regions=(all:number[][][],color:string)=>{
      ctx.fillStyle=color
      for(const shape of all){
        ctx.beginPath()
        for(const pt of shape)ctx.lineTo(...project(pt as XY))
        ctx.closePath()
        ctx.fill()
      }
    }
    regions(survey.land,'#354448')
    regions(survey.parks,'#365e50')
    regions(survey.water,'#30596b')
    const plan=Array.from({length:3},()=>new Path2D())
    for(const b of nearbyBuildings(x,z,352)){
      const shape=plan[b[0]>35?2:b[0]>8?1:0]
      const ring=footprint(b)
      shape.moveTo(...ring[0])
      for(let k=1;k<ring.length;k++)shape.lineTo(...ring[k])
      shape.closePath()
    }
    for(const [i,group] of plan.entries()){
      ctx.fillStyle=['#495859','#546263','#61706f'][i]
      ctx.fill(group)
      ctx.lineWidth=.8
      ctx.strokeStyle='#344347'
      ctx.stroke(group)
    }
    const street=(a:XY,b:XY,w:number,color:string)=>{
      ctx.beginPath()
      ctx.moveTo(...a);ctx.lineTo(...b)
      ctx.lineWidth=w
      ctx.strokeStyle=color
      ctx.stroke()
    }
    ctx.lineCap='round'
    for(const road of roads)street(road.a,road.b,road.width*2+.71,'#243136')
    for(const road of roads){
      street(road.a,road.b,road.width*1.74,road.major?'#a6a799':'#849291')
      if(hasTracks(road))street(road.a,road.b,2.7,'#53454c')
    }
    const walk=(d:number):XY=>[start[0]+Math.sin(start[2])*d,start[1]+Math.cos(start[2])*d]
    street(walk(-290),walk(864),4.4,'#dad3b5')
    ctx.lineCap='butt'
    if(Math.hypot(x+4170,z+72)<399)street([-4271,16],[-4099,-140],8.6,'#a3a48c')
    if(this.city)paintClosures(ctx,this.city,2,true)
  }
  draw(x:number,z:number,yaw:number,roads:Road[],origin:XY,places:XY[],meeting?:XY,car?:XY,coffee?:XY) {
    this.origin=origin
    if(!this.canvas.clientWidth)return
    const c=this.canvas.getContext('2d')
    if(!c)return
    if(distance(this.center,[x,z])>56)this.cartography(x,z,roads)
    const res=this.canvas.width/288
    const scale=this.target?.86:1.31
    c.setTransform(res,0,0,res,144*res,144*res)
    c.clearRect(-144,-144,288,288)
    c.rotate(yaw-Math.PI)
    c.scale(scale,scale)
    c.translate(-x,-z)
    c.drawImage(this.chart!,this.center[0]-258,this.center[1]-258,516,516)
    const dot=([a,b]:XY,color:string,r=6)=>{
      c.beginPath()
      c.arc(a,b,r/scale,0,Math.PI*2)
      c.fillStyle=color;c.fill()
      c.lineWidth=2.15/scale;c.strokeStyle='#f3eddc';c.stroke()
    }
    for(const p of places)if(distance(p,[x,z])*scale<129)dot(p,'#58b695')
    c.lineJoin='round';c.lineCap='round'
    if(this.target){
      c.beginPath()
      this.path.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p))
      c.strokeStyle='#713c35';c.lineWidth=11/scale;c.stroke()
      c.strokeStyle='#ffc079';c.lineWidth=6.35/scale;c.stroke()
      const dx=this.target[0]-x,dz=this.target[1]-z
      const k=Math.max(distance(this.target,[x,z])*scale/119,1)
      dot([x+dx/k,z+dz/k],'#e56c42',9.7)
    }
    const indicate=(p:XY|undefined,color:string,r:number)=>{
      if(!p)return
      const d=distance(p,[x,z])*scale
      if(d>117||d<1.5)return
      const k=Math.max(1,24/d)
      dot([x+(p[0]-x)*k,z+(p[1]-z)*k],color,r)
    }
    if(!this.target){
      indicate(coffee,'#cb8e59',6.2)
      indicate(car,'#5891bb',6.5)
      indicate(meeting,'#ee763f',8)
    }
    c.setTransform(res,0,0,res,144*res,144*res)
    const ring=c.createRadialGradient(0,0,90,0,0,148)
    ring.addColorStop(0,'#101a1f00');ring.addColorStop(1,'#101a1f76')
    c.fillStyle=ring;c.fillRect(-144,-144,288,288)
    c.strokeStyle='#ede6d686';c.lineWidth=2
    for(let j=0;j<12;j++){
      const a=yaw+j*Math.PI/6
      c.beginPath();c.moveTo(Math.sin(a)*131,Math.cos(a)*131)
      c.lineTo(Math.sin(a)*140,Math.cos(a)*140);c.stroke()
    }
    const u=-Math.sin(yaw)*119,v=Math.cos(yaw)*119
    c.beginPath();c.arc(u,v,15,0,Math.PI*2);c.fillStyle='#17242c';c.fill()
    c.font='bold 20px sans-serif';c.fillStyle='#fff6de'
    c.textAlign='center';c.textBaseline='middle';c.fillText('N',u,v+.8)
    c.beginPath();c.moveTo(0,-18);c.lineTo(13,11);c.lineTo(0,5);c.lineTo(-13,11);c.closePath()
    c.lineWidth=6;c.strokeStyle='#14252b';c.stroke()
    c.fillStyle='#fff6e3';c.fill()
  }
}
