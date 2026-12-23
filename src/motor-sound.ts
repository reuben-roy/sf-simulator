import type {CarState} from './handling'
import {clamp} from './suspension'

const sat=(x:number)=>clamp(x,0,1)

// A loop with a whole number of combustion cycles. The sample follows the
// crank, so the pulse train slows down at the instant the box shifts.
function running(ctx:AudioContext,electric:boolean){
  const rate=24000,duration=1.5
  const buf=ctx.createBuffer(1,rate*duration,rate),pcm=buf.getChannelData(0)
  const wave=(n:number)=>Math.PI*2*n/pcm.length
  for(let i=0;i<pcm.length;i++){
    const phase=wave(i)
    const a=phase*150+.041*Math.sin(phase*15)+.019*Math.sin(phase*7)
    const tire=.025*Math.sin(phase*49)+.023*Math.sin(phase*101)
    if(electric){
      pcm[i]=.13*Math.sin(a)+.09*Math.sin(a*3)+.048*Math.sin(5*a+.07*Math.sin(a*2))+tire
    }else{
      const irregular=.88+.055*Math.sin(a*.5)+.135*Math.sin(a)+.063*Math.cos(phase*9)
      const burble=.31*Math.cos(a*.5)+.42*Math.sin(a+.19*Math.cos(phase*75))+.221*Math.sin(a*2+.51)+.109*Math.sin(a*3+.9)
      const whirr=.081*Math.cos(4*a-.15)+.039*Math.cos(5*a)+.022*Math.cos(7*a)
      pcm[i]=Math.tanh((burble+whirr)*irregular*1.28)+tire
    }
  }
  return buf
}

// Short original foley made once at the first drive. A deep hit, sheet
// metal buckling and a randomized shower of little high-frequency ticks
// are separate layers so a curb and a sixty mph crash never sound alike.
type Sample='tire'|'scrape'|'spring'|'frame'|'glass'|'plate'|'thud'
export function impactPcm(kind:Sample,hz=24000){
  const length={tire:1.8,scrape:1.5,spring:.22,frame:.56,glass:.93,plate:.936,thud:.292}[kind]
  const pcm=new Float32Array(Math.round(length*hz))
  let seed=5619
  const noise=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
  const tau=2*Math.PI
  let f=0,b=0,h=0,l=0,r=0,y=0
  const n=kind==='scrape'?295:836
  for(let i=0;i<pcm.length;i++){
    const t=i/hz,v=noise()
    f+=.42*(v-f)
    b+=.09*(v-b)
    h+=.036*(v-h)
    l+=.006*(v-l)
    if(kind==='glass')continue
    if(kind==='plate'){
      // The pole resonates below the thin sheet. A quick second tap is
      // the edge hitting concrete after the post springs back.
      const ring=(u:number)=>u<0?0:Math.min(1,u*1800)*(
        .463*Math.sin(tau*263*u)*Math.exp(-6.51*u)+
        .327*Math.sin(tau*674*u)*Math.exp(-8.24*u)+
        .293*Math.sin(tau*1121*u)*Math.exp(-11.76*u)+
        .19*Math.sin(tau*2287*u)*Math.exp(-21.9*u)+(v-b)*.642*Math.exp(-43*u))
      pcm[i]=Math.tanh(ring(t)+.37*ring(t-.181)+.133*ring(t-.282))*Math.min(1,(length-t)*70)
    }else if(kind==='thud'){
      const hit=Math.sin(tau*(71*t+.31*(1-Math.exp(-63*t))))*.775*Math.exp(-28*t)
      pcm[i]=Math.tanh(hit+(b+.5*h)*2.12*Math.exp(-21*t))*Math.min(1,t*490,(length-t)*94)
    }else if(kind==='spring'||kind==='frame'){
      const knock=kind==='spring'
      const low=Math.sin(tau*(t*(knock?57:42)+(1-Math.exp(-93*t))*.86))
      const flex=Math.cos(tau*(t*(knock?134:97)+(1-Math.exp(-67*t))*1.7))
      const bang=(low*.728+flex*.31+(b-l)*2.4+(f-b)*.66)*Math.exp(-(knock?27:14)*t)
      const rattling=Math.sin(tau*33*t+3*Math.sin(tau*11*t))**4
      const settle=(v-b)*(.052+rattling*.16)+(h-l)*2.2+(b-h)*1.41
      const grit=(knock?.29:1.24)*settle*Math.exp(-t*(knock?22:7))
      pcm[i]=Math.tanh(bang+grit)*Math.min(1,t*1900,(length-t)*160)
    }else{
      const road=kind==='scrape'
      const hzDrift=n*(1+.034*Math.sin(17*t)+.052*Math.sin(26*t)+.11*l)
      // A narrow resonance driven by broadband friction. Pitch wanders
      // slightly under load rather than looping a constant sine.
      const g=2*Math.sin(Math.PI*hzDrift/hz)
      r+=g*y
      y+=g*(v-r-(road?.16:.041)*y)
      const volume=.95+.2*Math.sin(47*t+3*f)+.157*Math.sin(3*t)
      const hiss=road?((b-h)*1.95+f*.24+.275*r):.19*f+.286*y+.121*r
      pcm[i]=Math.tanh(hiss*volume)*Math.min(1,Math.min(t,length-t)*112)
    }
  }
  if(kind==='glass')for(let j=0;j<84;j++){
    const at=Math.floor(hz*(.024+.738*(.5+noise()*.5)**2))
    const ring=(1150+3900*(.5+noise()*.5))*tau/hz
    const a=(noise()*.117+.165)*Math.exp(-at*2.35/hz)
    for(let k=0;k<hz*.101&&at+k<pcm.length;k++){
      pcm[at+k]+=a*(Math.sin(k*ring)+.61*Math.sin(k*ring*1.648)+noise()*.57)*Math.exp(-k*119/hz)
    }
  }
  return pcm
}

export function powertrain(ctx:AudioContext,mix:AudioNode){
  const bank=new Map<Sample,AudioBuffer>()
  function buffer(key:Sample){
    const cached=bank.get(key)
    if(cached)return cached
    const data=impactPcm(key)
    const sound=ctx.createBuffer(1,data.length,24000)
    sound.getChannelData(0).set(data)
    bank.set(key,sound)
    return sound
  }
  function hit(key:Sample,gain:number,rate:number,balance=0,delay=0){
    if(gain<.004)return
    const node=ctx.createBufferSource(),amp=ctx.createGain(),pan=ctx.createStereoPanner()
    node.buffer=buffer(key)
    node.playbackRate.value=rate
    amp.gain.value=gain
    pan.pan.value=clamp(balance,-1,1)
    node.connect(amp).connect(pan).connect(mix)
    node.start(ctx.currentTime+delay)
    node.onended=()=>{node.disconnect();amp.disconnect();pan.disconnect()}
  }
  const layers=new Map<Sample|'ev'|'ice',{src:AudioBufferSourceNode;volume:AudioParam;t:number}>()
  let frame=0
  function sustain(kind:'tire'|'scrape'|'ev'|'ice',volume:number,ratio:number){
    if(volume<.0005)return
    let layer=layers.get(kind)
    const at=ctx.currentTime
    if(!layer){
      const src=ctx.createBufferSource(),amp=ctx.createGain()
      src.buffer=kind==='ev'||kind==='ice'?running(ctx,kind==='ev'):buffer(kind)
      src.loop=true
      amp.gain.value=0
      src.playbackRate.value=ratio
      src.connect(amp).connect(mix)
      src.start()
      layer={src,volume:amp.gain,t:frame}
      layers.set(kind,layer)
    }
    layer.t=frame
    layer.volume.setTargetAtTime(volume,at,kind==='ice'?.047:.021)
    layer.src.playbackRate.setTargetAtTime(ratio,at,.026)
  }
  let car:CarState|undefined,bump=0,id=0,gear=0
  return {
    update(q:CarState|undefined,speed:number,wet:boolean,cabin:boolean){
      frame++
      if(q){
        const ratio=q.rpm/3000,gas=Math.abs(q.gas)
        const big=['pickup','suv','van','truck','camper','taxi'].includes(q.body)
        const electric=q.body==='electric'
        const current=sat(speed/23)
        const power=.36+.55*gas+.31*current
        if(electric)sustain('ev',.137*power*sat(speed/3),.43+ratio*.92)
        else sustain('ice',.131*power*(cabin?.89:1)*(q.shift>.05?.63:1),Math.max(.31,ratio*(big?1.26:.997)))
        sustain('tire',.195*q.skid*sat(speed*.41)*(wet?.64:1),.85+.24*current-.085*q.hand+.047*gas)
        sustain('scrape',.251*q.scuff,.76+current*.46)
        if(car!==q){
          car=q;bump=q.bumpId;id=q.impact.id;gear=q.gear
        }
        if(gear!==q.gear){
          if(!electric&&q.shift>0)hit('spring',.028,.77+q.gear*.07,-.115)
          gear=q.gear
        }
        if(bump!==q.bumpId){
          bump=q.bumpId
          hit('spring',.086+q.bumpStrength*.153,(big?.714:.948)+.152*current,q.spring.roll*3)
        }
        const h=q.impact
        if(id!==h.id){
          id=h.id
          const energy=Math.sqrt(h.strength)
          const side=-.74*h.side
          if(h.kind==='Pedestrian'){
            hit('thud',.156+energy*.37,.876+.127*current,side)
          }else if(h.kind==='Signpost'){
            hit('frame',.067+energy*.287,1.27,side)
            hit('plate',.116+energy*.36,1.03,side,Math.max(.22,.578-.017*h.speed))
          }else{
            hit('frame',.161+energy*.57,(big?.96:1.142)-.27*energy,side)
            hit('spring',.281*energy,.71+current*.3,-side*.21,.061)
            if(h.strength>.194)hit('glass',.088+energy*.426,1.095-.17*energy,side,.018)
          }
        }
      }else car=undefined
      layers.forEach(l=>{if(l.t===frame-1)l.volume.setTargetAtTime(0,ctx.currentTime,.038)})
    },
    dispose(){layers.forEach(l=>l.src.stop());layers.clear();bank.clear()}
  }
}
