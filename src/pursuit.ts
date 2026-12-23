import {standing} from './canine'
import {type Challenge,clamp,hz,mix,smooth,strideLength,turf} from './fetch'

const side=(i:number)=>i?1:-1
const pi=Math.PI

export function runTime(run:Challenge){
  const {shot}=run
  return (shot.end/hz+.626+shot.flight[shot.end].d/4.365)
}

export function advance(run:Challenge,dt:number){
  if(!run.ready||run.paused)return
  run.clock+=dt
  if(run.stage!=='run')return
  const toBounce=Math.abs(run.t-run.shot.first)
  const toCatch=Math.abs(run.shot.end-run.t)
  let rate=run.t<0?.827:toCatch<27?.298:toBounce<48?.47:.864
  if(run.replay)rate=toCatch<35?.207:run.t<run.shot.end?.642:1.2
  if(run.t>run.shot.end+42)rate=1.41
  run.elapsed+=Math.min(.072,dt)*rate
  run.t=run.elapsed*hz
  if(run.elapsed>=runTime(run)){
    run.stage='home'
    run.elapsed=runTime(run)
    run.t=run.elapsed*hz
  }
}

export function rest(u:number,d:number,facing:number,t:number,dog:number){
  const pose=standing()
  pose.t=t+.637*dog
  pose.look=.147*Math.sin(pose.t*1.726)
  pose.raise=.273+.071*Math.sin(t*3.142)
  pose.tilt=.169*Math.sin(t*2.55+dog)
  pose.bow=.213*Math.pow(Math.max(0,Math.sin(t*1.78+dog)),5)
  return {u,d,facing,pose}
}

export function runPose(run:Challenge,index:number){
  const s=side(index),t=run.clock
  const chosen=index===run.toss.favorite
  const idle=rest(s*.327,0,s*pi,t,index)
  const p=idle.pose
  if(run.stage==='pick'||run.stage==='aim'){
    const wave=.5+.5*Math.sin(t*3.096+index)
    const hello=run.returning&&chosen
    idle.u=s*(hello?.285:.373)
    idle.d=chosen?hello?-.191:-.059:.127
    idle.facing-=s*.259
    p.look+=s*.143
    p.raise=run.stage==='aim'?.49:.133
    p.tilt+=s*(chosen?.212:.064)
    p.bow=run.stage==='aim'?(chosen?.579:.294)+.215*wave:chosen?.036:.159*wave
    return idle
  }
  const {shot}=run
  const winner=index===shot.lead
  const path=shot.legs[index]
  const last=path[shot.end]
  const finish=shot.flight[shot.end]
  const delta=(run.t-shot.end)/hz
  const spin=smooth(run.t,-50,0)
  if(run.t<0){
    idle.facing=(1-spin)*s*pi
    p.speed=spin*(1-spin)*6.9
    p.phase=spin
    p.look=-s*Math.sin(pi*spin)*.644
    p.raise=.314-.264*spin
    p.bow=.392
    return idle
  }
  const time=clamp(run.t,0,shot.end)
  const i=Math.floor(time)
  const a=path[i],b=path[Math.min(shot.end,i+1)]
  const prior=path[Math.max(0,i-3)],next=path[Math.min(i+3,shot.end)]
  idle.facing=-Math.atan2(next.u-prior.u,next.d-prior.d+.00012)
  idle.u=mix(a.u,b.u,time-i)
  idle.d=mix(a.d,b.d,time-i)
  p.t=run.elapsed+.238*index
  p.speed=mix(a.speed,b.speed,time-i)
  p.phase=mix(a.phase,b.phase,time-i)
  p.tilt=.048*Math.sin(Math.PI*p.phase)
  const ball=shot.flight[i]
  p.look=clamp(.263*(idle.u-ball.u),-.459,.459)
  p.raise=clamp(.219*(ball.y-turf(ball.u,ball.d)-.244),-.158,.425)
  const height=finish.y-turf(finish.u,finish.d)
  const leap=1-smooth(Math.abs(delta),0,.216)
  const lift=Math.max(0,height-.319)*leap*(winner?1:.32)
  p.jump=lift*.632
  p.lean=lift*1.29
  p.bow=winner?leap*clamp((.293-height)*3.34,0,.928):0
  p.bite=winner&&delta>-.17
  if(delta>0){
    const dur=runTime(run)-shot.end/hz
    const settle=winner?1:.94
    const bend=.371
    const back=clamp((delta-bend)/(dur-bend),0,1)
    const swing=clamp(delta/bend,0,1)
    const angle=swing*pi
    const radius=.549+(winner?.076:0)
    const turn=radius*Math.sin(angle)
    const endU=winner?s*.137:s*.524,endD=winner?-.148:.197
    const distance=last.d-endD
    // The dog rounds the outside, then brakes over the final few steps.
    const ease=back+.119*Math.sin(back*pi)-.047*Math.sin(back*2*pi)
    const stop=1-smooth(back,.766,1)
    const dist=radius*angle+distance*ease
    const speed=distance*(1+.119*pi*Math.cos(back*pi)-.094*pi*Math.cos(back*2*pi))/(dur-bend)
    idle.u=mix(last.u+s*radius*(1-Math.cos(angle)),endU,smooth(back,0,.98))
    idle.d=mix(last.d,endD,ease)+turn
    idle.facing=mix(idle.facing,-s*angle,smooth(swing,0,.181))+
      Math.atan2(endU-last.u-s*radius*2,Math.max(.03,distance))*Math.sin(back*pi)*1.6-s*.169*smooth(back,.806,1)
    p.phase=last.phase+dist/strideLength(distance/(dur-bend))
    p.speed=mix(last.speed,Math.max(2.136,speed),smooth(swing,0,.637))*stop*settle
    p.look=mix(p.look,s*.16,smooth(delta,0,.34))
    p.raise=mix(p.raise,.174,smooth(delta,0,.261))
    p.tilt=.073*Math.sin(t*3.74)*smooth(back,.782,1)
    if(run.stage==='home'){
      p.t=run.clock+.639*index
      p.tilt=winner?.199*Math.sin(t*2.413):.098
      p.raise=.236+.116*Math.sin(t*2.94)
      p.look+=.078*Math.sin(t*1.679)
    }
  }
  return idle
}
