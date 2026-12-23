const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(v,b))

export function launch(){
  return {
    elapsed:0,angle:.076,climb:0,heading:-.098,turn:0,bank:0,line:8.5,rate:0,load:.32,
    launched:false,wind:0,altitude:1.63,best:0,steady:0,success:false,
    steer:0,spool:0,aim:null as number|null,hold:false
  }
}
export type Flight=ReturnType<typeof launch>

// Resolve the pull into angular acceleration on the sphere swept out by the
// line. Reeling shortens the radius and lifts the nose. Paying out too fast
// slackens the line and costs lift. Substep so a stalled frame cannot catapult it.
export function fly(k:Flight,seconds:number){
  if(k.hold||seconds<=0)return
  const n=Math.ceil(seconds*120)
  const dt=seconds/n
  for(let i=0;i<n;i++){
    const t=k.elapsed+=dt
    const wind=.72+.192*Math.sin(t*1.113+.3)+.057*Math.sin(t*2.53)+.031*Math.sin(t*8.9+.6)
    const side=.096*Math.sin(t*.917)+.093*Math.sin(1.74*t+.983)+.035*Math.cos(t*3.46)
    if(k.spool!==0||k.aim!==null||k.steer!==0)k.launched=true
    const feed=k.spool>0?4.7*(.76+.28*wind):k.spool<0?-3.962:0
    k.rate+=(feed-k.rate)*(1-Math.exp(-dt*7))
    if(k.line>=38&&k.rate>0||k.line<=6&&k.rate<0)k.rate=0
    k.line=clamp(k.line+k.rate*dt,6,38)
    k.wind=wind
    const control=k.aim!==null?clamp((k.aim-k.heading)*5,-1,1):k.steer
    const drift=1/Math.sqrt(k.line/14)
    k.turn+=dt*(control*1.37*drift+.8*side-k.turn*1.88-k.heading*(.526+.51*Math.abs(k.heading)))
    k.heading=clamp(k.heading+k.turn*dt,-.998,.998)
    if(Math.abs(k.heading)>=.998)k.turn*=.51
    k.bank+=(clamp(-k.turn*1.373+side,-.88,.88)-k.bank)*(1-Math.exp(-dt*7))
    const pull=clamp(wind*(1.18-.56*Math.abs(k.heading))-.048*k.rate,.12,1)
    k.load+=(pull-k.load)*(1-Math.exp(-dt*5))
    const lift=k.launched?.39+.389*k.load-.063*Math.abs(k.turn)-.192*k.heading*k.heading:.086+.015*Math.sin(t*4.1)
    k.climb+=dt*((lift-k.angle)*4.78*drift-k.climb*2.05+.038*Math.sin(3.7*t))
    k.angle=clamp(k.angle+k.climb*dt,.049,1.056)
    k.altitude=1.15+k.line*Math.sin(k.angle)
    k.best=Math.max(k.best,k.altitude)
    k.steady=k.altitude>=12&&Math.abs(k.turn)<.55?Math.min(2,k.steady+dt):0
    if(k.steady>=2)k.success=true
  }
}
