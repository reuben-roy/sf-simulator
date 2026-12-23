import type {CarState} from './handling'
import {powertrain} from './motor-sound'
import {ensemble} from './ensemble'
import type {SoundCheck} from './waltz'
import { cues } from './cues'
import { bytes } from './pack'
import { onLand, park, type XY } from './terrain'

type Cue = keyof typeof cues
type Traffic = { p:XY; angle:number; speed:number; length:number }
type Space = {
  spill?:{volume:number;pan:number}
  mode:'foot'|'car'|'bike'|'rail'|'room'
  speed:number
  gearbox?:CarState
  cabin:boolean
  wet:boolean
  night:boolean
  phase?:number
  talking?:boolean
  moving?:boolean
  street?: {x:number; z:number; yaw:number; traffic: Traffic[]}
  band?:SoundCheck
  reel?:boolean
  washer?:boolean
  wheel?:{speed:number;press:boolean}
  spool?:number
  record?:number
  pan?:number
}

type Layer = {
  source:AudioBufferSourceNode
  gain:GainNode
  pan:StereoPannerNode
  volume:number
  rate:number
  balance:number
  at:number
}

const clamp=(a:number)=>Math.min(1,Math.max(0,a))
const savedBuffers=new Map<string,Promise<AudioBuffer>>()
function load(ctx:AudioContext,name:string) {
  let ready=savedBuffers.get(name)
  if(!ready){
    ready=bytes(name+'.bin').then(file=>ctx.decodeAudioData(file))
    savedBuffers.set(name,ready)
    ready.catch(()=>savedBuffers.delete(name))
  }
  return ready
}

export function createStreetSound(unavailable:()=>void) {
  const ctx=new AudioContext({latencyHint:'interactive'})
  const master=ctx.createGain(), street=ctx.createBiquadFilter()
  const limit=ctx.createDynamicsCompressor()
  master.gain.value=0
  limit.threshold.value=-13
  limit.knee.value=12
  limit.ratio.value=6
  limit.attack.value=.005
  limit.release.value=.17
  street.type='lowpass'
  street.frequency.value=19000
  street.Q.value=-3
  street.connect(master)
  master.connect(limit).connect(ctx.destination)
  const roadSound=powertrain(ctx,master)
  let duo:ReturnType<typeof ensemble>|undefined
  const loops=new Map<string,Layer>()
  let fx:AudioBuffer|undefined, jazz:AudioBuffer|undefined
  let paused = false, closed = false, talking=false, asked=false
  let previous:Space['mode']|undefined, stride=-1, lastStep=-1, startTime=-10, signed=0, revs=.9
  let shore=0,green=false,px=-1e5,pz=0
  let lastUpdate=-1,frame=0,low=19000
  let doorOpen=false

  const fail=()=>{ if(!closed)unavailable() }
  load(ctx,'street-fx').then(sound=>fx=sound,fail)

  function sync(){
    if(closed)return
    if(paused||document.hidden){
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setValueAtTime(0,ctx.currentTime)
      void ctx.suspend().catch(()=>{})
    } else {
      master.gain.setTargetAtTime(talking?.41:.89,ctx.currentTime,.1)
      void ctx.resume().catch(()=>{})
    }
  }
  document.addEventListener('visibilitychange',sync)
  sync()

  function once(key:Cue,volume:number,rate=1,balance=0,delay=0,cutoff=18000){
    if(!fx||closed||paused||document.hidden||ctx.state!=='running')return
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
    const filter=ctx.createBiquadFilter()
    filter.type='lowpass'
    filter.frequency.value=cutoff
    filter.Q.value=-2
    source.buffer=fx
    gain.gain.value=volume
    pan.pan.value=balance
    source.playbackRate.value=rate
    source.connect(filter).connect(gain).connect(pan).connect(master)
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();pan.disconnect()}
    const [at,seconds]=cues[key]
    source.start(ctx.currentTime+delay,at,seconds)
  }

  let mechanism:AudioBuffer|undefined
  function projector(){
    if(mechanism)return mechanism
    const out=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate)
    const signal=out.getChannelData(0)
    let noise=0,s=10083
    for(let i=0;i<signal.length;i++){
      const t=i/ctx.sampleRate,cam=(t*18)%1
      s=(Math.imul(s,1664525)+1013904223)>>>0
      noise=noise*.47+(s/4294967296-.5)
      const gate=.28*Math.exp(-cam*29)+.14*Math.exp(-((cam+.63)%1)*46)
      const bushing=.19*Math.sin(1130.97336*t)+.1*Math.sin(2*Math.PI*60*t)
      signal[i]=noise*(.024+gate)+bushing*(.084+gate)+.085*Math.sin(cam*6.283*31)*Math.exp(-cam*42)
    }
    mechanism=out
    return out
  }
  let motor:AudioBuffer|undefined
  function clayWheel(){
    if(motor)return motor
    motor=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
    const channel=motor.getChannelData(0)
    let hiss=0
    for(let i=0;i<channel.length;i++){
      const sec=i/ctx.sampleRate,theta=Math.PI*sec
      hiss=.917*hiss+.083*(Math.random()-.5)
      const load=.82+.164*Math.sin(theta*3)+.094*Math.cos(2*theta)
      channel[i]=(.182*Math.sin(164*theta)+.069*Math.sin(336*theta+.47*Math.sin(theta))+.025*Math.sin(602*theta)+.385*hiss)*load
    }
    return motor
  }
  function loop(name:Cue|'record'|'reel'|'wheel',vol:number,rate=1,balance=0,outside=true,id:string=name) {
    if(vol<.001)return
    if(name==='record'&&!asked){
      asked=true
      load(ctx,'sunday-side-a').then(sound=>jazz=sound,fail)
    }
    const buf=name==='record'?jazz:name==='reel'?projector():name==='wheel'?clayWheel():fx
    if(!buf)return
    let layer=loops.get(id)
    const t=ctx.currentTime
    if(!layer){
      const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner()
      const [start,len]=name==='record'||name==='reel'||name==='wheel'?[0,buf.duration]:cues[name]
      source.buffer=buf
      source.loop=true
      source.loopStart=start
      source.loopEnd=start+len
      source.playbackRate.value=rate
      gain.gain.value=0
      pan.pan.value=balance
      source.connect(gain).connect(pan).connect(outside?street:master)
      source.start(t,start+(id===name?0:Math.random()*len*.9))
      layer={source,gain,pan,volume:0,rate,balance,at:0}
      loops.set(id,layer)
    }
    layer.at=frame
    if(Math.abs(layer.rate-rate)>.008){
      layer.source.playbackRate.setTargetAtTime(rate,t,.072)
      layer.rate=rate
    }
    if(Math.abs(layer.balance-balance)>.017){
      layer.pan.pan.setTargetAtTime(balance,t,.047)
      layer.balance=balance
    }
    if(Math.abs(layer.volume-vol)>.002){
      layer.gain.gain.setTargetAtTime(vol,t,id==='record'?.19:.085)
      layer.volume=vol
    }
  }
  function stopMissing(){
    for(const [key,layer] of loops){
      if(layer.at===frame)continue
      if(layer.volume){
        layer.volume=0
        layer.gain.gain.setTargetAtTime(0,ctx.currentTime,.094)
      }
      if(frame-layer.at>28){
        layer.source.stop()
        layer.source.disconnect()
        layer.gain.disconnect()
        layer.pan.disconnect()
        loops.delete(key)
      }
    }
  }

  function update(s:Space) {
    if(closed||paused||document.hidden||!fx||ctx.state!=='running')return
    const t=ctx.currentTime
    if(s.mode===previous&&t-lastUpdate<.027)return
    const dt=Math.min(.2,t-lastUpdate)
    lastUpdate=t
    frame++
    if(s.band&&!duo)duo=ensemble(ctx,master)
    duo?.update(s.band)
    const speed=Math.abs(s.speed)
    const car=s.mode==='car',room=s.mode==='room',rail=s.mode==='rail',bike=s.mode==='bike'
    if(talking!==!!s.talking){
      talking=!!s.talking
      master.gain.setTargetAtTime(talking?.41:.89,t,.12)
    }
    if(previous!==s.mode){
      if(previous==='car'&&doorOpen){once('slam',.31,1.05,-.3);doorOpen=false}
      if(car){
        if(s.gearbox?.body!=='electric')once('start',.34,1,-.25)
        startTime=t
        doorOpen=true
        revs=.78
        signed=speed
      }
      if(rail)once('bell',.19,.938,-.21,.19)
      previous=s.mode
      stride=-1
    }
    const filter=room?850:car&&s.cabin?1520:rail&&s.cabin?4300:18900
    if(low!==filter){low=filter;street.frequency.setTargetAtTime(filter,t,.13)}
    const exterior=room?.14:car&&s.cabin?.26:rail&&s.cabin?.6:1
    if(s.street){
      const {x,z,yaw,traffic}=s.street
      if((px-x)**2+(pz-z)**2>64){
        px=x;pz=z
        green=park(x,z)
        shore=0
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4
          for(const r of [16,49,103,186])if(!onLand(x+r*Math.sin(a),z+r*Math.cos(a))){
            shore=Math.max(shore,1-r/215)
            break
          }
        }
      }
      loop('shore',.5*shore**2*exterior,.94)
      if(s.spool!==undefined){
        loop('wind',.31+.073*Math.sin(t*1.4),.558+.048*Math.sin(t*.62),.13,false,'kite')
        loop('reel',Math.min(.447,Math.abs(s.spool)*.091),.516+Math.abs(s.spool)*.276,.28,false)
      }
      const cars=traffic.map(c=>{
        const dx=c.p[0]-x,dz=c.p[1]-z
        const d=Math.max(1, Math.hypot(dx,dz))
        const pan=(dz*Math.sin(yaw)-dx*Math.cos(yaw))/d
        const away=(dx*Math.sin(c.angle)+dz*Math.cos(c.angle))*c.speed/d
        return {c,d,pan,away,energy:(.14+.86*clamp(c.speed/8.5))/(1+(d/6.4)**1.7)}
      }).sort((a,b)=>b.energy-a.energy)
      for(let i=0;i<Math.min(4,cars.length);i++){
        const {c,d,pan,away,energy}=cars[i]
        const bus=c.length>4
        if(d<45)loop('wind',exterior*energy*(bus?.93:.72),(bus?.6:.91)+.027*c.speed-.008*away,pan*.9,true,'pass'+i)
      }
    }
    if(room&&s.spill){
      loop('rain',s.spill.volume*.68,1.512,s.spill.pan,false,'plume')
      loop('shore',s.spill.volume*.16,1.89,s.spill.pan,false,'runoff')
    }
    if(s.washer){
      const spin=.72+.168*Math.sin(t*1.74)
      loop('wheel',.136*spin,.67+.016*Math.cos(6.142*t),-.38,false,'drum')
      loop('shore',.092+.058*Math.cos(t*5.12),.596+.17*spin,-.43,false,'wash')
      loop('motor',.095*spin,.62+.016*Math.sin(t*2.42),-.31,false,'motor-wash')
    }
    if(s.wheel){
      const turn=clamp(s.wheel.speed/2.93)
      loop('wheel',.304*turn,.673+.327*turn-(s.wheel.press?.09:0),-.067,false)
      if(s.wheel.press)loop('shore',.145,1.14+.23*turn,.117,false,'clay')
    }
    if(room&&s.reel)loop('reel',.97,1,0,false)
    const streetLevel=exterior*(s.night?.17:green?.39:.34)*(s.wet?.47:1)
    loop('morning',streetLevel,s.night?.69:green?1.06:.894)
    loop('wind',exterior*(green?.026:s.night?.067:.132),.47,.1,true,'city')
    if(s.wet)loop('rain',room?.18:car&&s.cabin?.62:.69,car?1.11:.96,0,!car)
    roadSound.update(car?s.gearbox:undefined,speed,s.wet,s.cabin)
    if(car){
      const accel=(speed-signed)/Math.max(.001,dt)
      signed=speed
      const gear=s.speed<0?0:speed<6?0:speed<12?1:speed<18.7?2:3
      const base=.64+(speed/(6+gear*4.4))*.61
      const target=base+.22*clamp(accel/4.5)+.063*clamp(speed)
      revs+=(target-revs)*(1-Math.exp(-dt*6.9))
      const box=s.gearbox
      if(box&&box.body!=='electric')loop('motor',(.141+.079*Math.abs(box.gas)+.069*clamp(speed/15))*clamp((t-startTime+.18)/.96),.527+box.rpm/6350,.07,false)
      if(!box)loop('motor',(.245+.134*clamp(accel/3)+.135*clamp(speed/10))*clamp((t-startTime+.18)/1.24),revs,.07,false)
      loop('wind',clamp(speed/22)*.43,.74+.027*speed,0,false,'road')
    }
    if(rail){
      const roll=clamp(speed/4.25)
      loop('rails',Math.sqrt(roll)*(s.cabin?.42:.59),.55+.47*roll,.04,true)
      loop('wind',roll*.114,.67)
    }
    if(bike){
      loop('chain',clamp(speed/1.9)*.39,.51+Math.min(.95,.092*speed),.07,false)
      loop('wind',clamp(speed/9)*.183,.84+speed*.041)
    }
    if(s.record)loop('record',s.record,1,s.pan||0,false)
    const step=Math.floor((s.phase||0)/Math.PI+.5)
    if(step!==stride&&s.moving&&!s.talking&&t-lastStep>.121){
      lastStep=t
      const foot=step%2
      const kind=foot+(Math.random()>.5?2:0)
      once((['sole1','sole2','sole3','sole4'] as const)[kind],room?.116:green?.085:.147,(room?.52:.598)+.14*Math.random(),foot?.17:-.17,0,green?1010:1820)
    }
    stride=step
    stopMissing()
  }
  return {
    update,
    jingle(){
      if(closed||paused||ctx.state!=='running')return
      for(let i=0;i<2;i++){
        const v=ctx.createGain(),filter=ctx.createBiquadFilter()
        filter.type='highpass'
        filter.frequency.value=2800
        const t=ctx.currentTime+i*.064
        filter.connect(v).connect(master)
        v.gain.setValueAtTime(.001,t)
        v.gain.exponentialRampToValueAtTime(i?.067:.102,t+.0017)
        v.gain.exponentialRampToValueAtTime(.001,t+.174)
        for(const [j,h]of [2479,4276,5411,6092,7117,8607].entries()){
          const o=ctx.createOscillator()
          o.type='triangle';o.frequency.value=h*(.942+Math.random()*.117)
          o.connect(filter);o.start(t)
          o.onended=()=>{o.disconnect();if(j===5){filter.disconnect();v.disconnect()}}
          o.stop(t+.195)
        }
      }
    },
    ring(){once('bell',.21,1.01,.28)},
    shopbell(){once('bell',.102,1.871,.17)},
    arcade(event:'press'|'lower'|'lift'|'pinch'|'land'|'switch'|'miss'|'win'|'step'){
      if(closed||paused||document.hidden||ctx.state!=='running')return
      const pulse=(tone:OscillatorType,hz:number,to:number,peak:number,length:number,delay=0)=>{
        const start=ctx.currentTime+delay
        const osc=ctx.createOscillator(),amp=ctx.createGain()
        osc.type=tone
        osc.frequency.setValueAtTime(hz,start)
        osc.frequency.exponentialRampToValueAtTime(to,start+length)
        amp.gain.setValueAtTime(.0001,start)
        amp.gain.exponentialRampToValueAtTime(peak,start+.006)
        amp.gain.setValueAtTime(peak,start+length*(length>.6?.82:.11))
        amp.gain.exponentialRampToValueAtTime(.0001,start+length)
        osc.connect(amp).connect(master)
        osc.start(start)
        osc.onended=()=>{osc.disconnect();amp.disconnect()}
        osc.stop(start+length+.016)
      }
      if(event==='lower'||event==='lift'){
        const down=event==='lower'
        pulse('triangle',down?143:116,down?109:156,.038,.913)
        pulse('triangle',down?538:409,down?398:580,.0083,.894)
        pulse('sine',down?244:222,down?225:294,.019,.843,.032)
      }else if(event==='win'){
        for(const [i,n] of [440,554.37,659.26,880,1108.73,1318.51].entries()){
          pulse('triangle',n,n,.067,i===5?.64:.283,i*.085)
          pulse('sine',n*2.01,n*2,.019,.192,i*.085)
        }
      }else if(event==='land')once('slam',.165,1.723,-.25,0,932)
      else if(event==='miss'){
        pulse('triangle',392,333,.057,.17);pulse('triangle',277,245,.054,.37,.157)
      }else if(event==='switch'){
        pulse('sine',459,461,.06,.114);pulse('sine',735,739,.057,.183,.076)
      }else if(event==='step')pulse('triangle',639,511,.04,.067)
      else{
        const n=event==='press'?215:677
        pulse('triangle',n*1.7,n*.6,.096,.092)
        pulse('triangle',n*2.79,n,.059,.069,.029)
        if(event==='pinch')pulse('sine',1189,1186,.036,.146,.038)
      }
    },
    bread(n:number){
      if(n===3){once('bell',.093,2.193,-.081);return}
      if(n===2){once('slam',.092,1.52,.114,.02,2979);return}
      if(closed||paused||document.hidden||ctx.state!=='running')return
      const fold=n===0
      const when=ctx.currentTime+(fold?.343:0)
      const len=fold?.175:.144
      const scratch=ctx.createBuffer(1,Math.floor(ctx.sampleRate*len),ctx.sampleRate)
      const a=scratch.getChannelData(0)
      let seed=6712,lo=0
      for(let i=0;i<a.length;i++){
        seed=(Math.imul(1664525,seed)+1013904223)>>>0
        const t=i/ctx.sampleRate,u=t/len,q=seed/4294967296-.5
        lo=.761*lo+q
        a[i]=fold?(.23*lo+.094*Math.sin((127-t*143)*t*Math.PI*2))*Math.exp(-26*t)*Math.min(1,613*t)
          :.086*(q-lo*.227)*Math.sin(Math.PI*u)**1.39*(.77+.29*Math.sin(t*463))
      }
      const cue=ctx.createBufferSource(),low=ctx.createBiquadFilter()
      cue.buffer=scratch
      low.type='lowpass'
      low.frequency.value=fold?1274:7395
      cue.connect(low).connect(master)
      cue.start(when)
      cue.onended=()=>{cue.disconnect();low.disconnect()}
    },
    shutter(){
      if(closed||paused||document.hidden||ctx.state!=='running')return
      for(const [delay,length,pitch,gain]of [[0,.032,3100,.234],[.007,.021,1470,.167],[.056,.067,2410,.219],[.073,.022,1270,.102]]){
        const pulse=ctx.createBuffer(1,Math.floor(ctx.sampleRate*length),ctx.sampleRate)
        const samples=pulse.getChannelData(0)
        for(let i=0;i<samples.length;i++)samples[i]=(Math.random()-.5)*gain*Math.exp(-3*i/samples.length)
        const wave=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
        wave.buffer=pulse
        filter.type='bandpass';filter.frequency.value=pitch
        wave.connect(filter).connect(master);wave.start(ctx.currentTime+delay)
        wave.onended=()=>{wave.disconnect();filter.disconnect()}
      }
    },
    dog(what:'whistle'|'hit'|'bounce'|'toss'|'paws'){
      if(closed||paused||document.hidden||ctx.state!=='running')return
      const now=ctx.currentTime
      if(what==='hit'||what==='paws'||what==='toss'){
        once(what==='toss'?'sole2':what==='hit'?'sole1':'sole3',what==='paws'?.057:.13,what==='hit'?1.416:1.92,-.17,0,what==='toss'?3986:3188)
      }
      if(what==='whistle'||what==='bounce'){
        const clear=what==='whistle'
        const parts=clear?[[0,.159,1040,1769,1594],[.169,.171,1678,1854,1090]]:[[0,.114,297,177,75],[.004,.066,869,468,179]]
        for(const [offset,duration,p,q,z] of parts){
          const start=now+offset
          const b=ctx.createOscillator(),level=ctx.createGain()
          b.frequency.setValueAtTime(p,start)
          b.frequency.exponentialRampToValueAtTime(q,start+duration*.41)
          b.frequency.exponentialRampToValueAtTime(z,start+duration)
          level.gain.setValueAtTime(.0001,start)
          level.gain.exponentialRampToValueAtTime(clear?.081:p<400?.211:.072,start+(clear?.032:.004))
          level.gain.exponentialRampToValueAtTime(clear?.041:.038,start+duration*.731)
          level.gain.exponentialRampToValueAtTime(.0001,start+duration)
          b.connect(level).connect(master)
          b.start(start);b.stop(start+duration+.001)
          b.onended=()=>{b.disconnect();level.disconnect()}
        }
      }
    },
    table(what:'plate'|'sip'|'bite'|'bowl'){
      if(closed||paused||document.hidden||ctx.state!=='running')return
      const start=ctx.currentTime+.266
      if(what==='plate'||what==='bowl'||what==='sip'){
        const tones=what==='plate'?[486,1498,3226,4341]:[1168,2355,4312]
        for(const [j,hz]of tones.entries()){
          const when=(what==='sip'?start+.26:what==='bowl'?start-.138:start)+.007*j
          const note=ctx.createOscillator(),amp=ctx.createGain()
          note.frequency.value=hz
          amp.gain.setValueAtTime(.0001,when)
          amp.gain.exponentialRampToValueAtTime((what==='plate'?.061:.026)/(j+1),when+.002)
          amp.gain.exponentialRampToValueAtTime(.0001,when+.14)
          note.connect(amp).connect(master)
          note.start(when);note.stop(when+.15)
          note.onended=()=>{note.disconnect();amp.disconnect()}
        }
      }
      const crackle=what==='bite'
      const n=crackle?6:1
      for(let i=0;i<n;i++){
        const at=start+(crackle?.012+i*.016:0)
        const duration=crackle?.041:.143
        const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*duration),ctx.sampleRate)
        const samples=b.getChannelData(0)
        for(let j=0;j<samples.length;j++){
          const u=j/samples.length
          const env=crackle?Math.exp(-3*u)*(1-i/n):Math.sin(Math.PI*u)
          samples[j]=(Math.random()-.5)*env*(crackle?.276:.108)
        }
        const wave=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
        wave.buffer=b;filter.type='bandpass'
        filter.frequency.value=crackle?2300+Math.random()*3380:what==='sip'?1790:663
        wave.connect(filter).connect(master)
        wave.start(at)
        wave.onended=()=>{wave.disconnect();filter.disconnect()}
      }
    },
    clack(n:number){
      if(closed||paused||document.hidden||ctx.state!=='running')return
      const start=ctx.currentTime
      for(let j=0;j<(n===17?6:2);j++){
        const a=start+Math.floor(j/2)*.073+(j%2)*.009
        const b=ctx.createOscillator(),amp=ctx.createGain()
        b.type='triangle'
        b.frequency.setValueAtTime((j%2?2010:1290)+n*11-27*j,a)
        b.frequency.exponentialRampToValueAtTime(406,a+.036)
        amp.gain.setValueAtTime(.12,a)
        amp.gain.exponentialRampToValueAtTime(.0001,a+.03)
        b.connect(amp).connect(master)
        b.start(a);b.stop(a+.04)
        b.onended=()=>{b.disconnect();amp.disconnect()}
      }
    },
    pause(value:boolean){
      if(paused===value)return
      paused=value
      sync()
    },
    destroy(){
      if(closed)return
      closed=true
      document.removeEventListener('visibilitychange',sync)
      loops.forEach(l=>l.source.stop())
      duo?.release()
      roadSound.dispose()
      loops.clear()
      master.disconnect()
      void ctx.close().catch(()=>{})
    },
  }
}
