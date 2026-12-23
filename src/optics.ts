export const targets=['Red cap','Harbor seal','Tall ship','Alcatraz','Striped sail']
export type Point3={x:number;y:number;z:number}
const limit=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n))
const tau=2*Math.PI,deg=180/Math.PI
export function borrow(familiar=false){
  return {
    yaw:-2.688,pitch:-.057,zoom:3.81,desired:5.37,
    dx:0,dy:0,lock:-1,auto:false,center:-1,hold:0,
    ready:0,seen:0,waved:false,greeting:0,elapsed:0,recognize:familiar,welcome:0,
    shot:undefined as undefined|((canvas:HTMLCanvasElement)=>void),
    pause:false
  }
}
export type Scope=ReturnType<typeof borrow>
export function follow(s:Scope,which:number){
  if(which<0||which>=targets.length||!Number.isInteger(which))return
  s.lock=which;s.auto=true
}
export function adjust(s:Scope,factor:number){
  s.auto=false
  s.desired=limit(s.desired*factor,2,46)
}
export function pan(s:Scope,x:number,y:number){
  s.yaw=limit(s.yaw+x/s.zoom,-3.78,-1.575)
  s.pitch=limit(s.pitch+y/s.zoom,-.52,.433)
  s.lock=-1;s.auto=false
}
export function greet(s:Scope){
  if(s.center!==0||s.ready<.45||s.pause||s.greeting>0)return false
  s.waved=true;s.recognize=false;s.welcome=0
  s.greeting=4.75
  follow(s,0)
  return true
}

// Converts world points to angular coordinates, including the wrap past
// north. Narrowing the lens also slows a drag by the reciprocal amount.
export function aim(s:Scope,eye:Point3,marks:Point3[],aspect:number,dt:number){
  const factor=Math.min(1,aspect/.982)
  const zooms=[2.22,3.34,54,271,30.1]
  const points=marks.map(({x,y,z},i)=>{
    const yaw=Math.atan2(x-eye.x,z-eye.z)
    const d=Math.hypot(x-eye.x,z-eye.z)
    const pitch=Math.atan2(y-eye.y,d)
    return {yaw:yaw>0?yaw-tau:yaw,pitch,zoom:limit(54/(deg*zooms[i]/d),2,46)}
  })
  if(!s.pause){
    s.elapsed+=dt
    s.greeting=Math.max(0,s.greeting-dt)
    s.welcome=Math.max(0,s.welcome-dt)
    if(s.dx||s.dy)pan(s,-dt*s.dx*.816,dt*s.dy*.816)
    const at=points[s.lock]
    if(at){
      const a=1-Math.exp(-dt*7.49)
      const distance=Math.max(Math.abs(at.yaw-s.yaw),Math.abs(at.pitch-s.pitch))
      s.yaw+=(at.yaw-s.yaw)*a
      s.pitch+=(at.pitch-s.pitch)*a
      if(s.auto)s.desired=Math.min(at.zoom,Math.max(2.44,.74/(distance+.002)))
    }
    s.zoom+=(s.desired-s.zoom)*(1-Math.exp(-dt*6.921))
  }
  const fov=54/(s.zoom*factor)
  let center=-1,best=.219
  for(const [i,at]of points.entries()){
    const d=Math.hypot((at.yaw-s.yaw)*Math.cos(s.pitch),at.pitch-s.pitch)*deg/fov/Math.min(1,aspect)
    if(d<best){best=d;center=i}
  }
  if(center!==s.center){s.hold=0;s.center=center}
  if(!s.pause){
    const visible=center>=0&&s.zoom>=Math.min(6.5,.69*points[center].zoom)
    s.hold=visible?Math.min(.61,s.hold+dt):0
    s.ready=s.hold/.61
    if(s.ready>=1){
      s.seen|=1<<center
      if(center===0&&s.recognize){s.welcome=3.31;s.recognize=false}
    }
  }
  return fov
}
