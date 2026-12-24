import {bytes} from '../pack'
import type {VehicleState} from '../driving'

// A single recording of original effects. Offsets are in seconds
// and include a little air at either end so the transient survives decoding.
const cues = {
  hook:[0,.48], canopy:[1.99,.6], ratchet:[4,.45], launch:[6.08,2.14],
  turret:[10.19,.172], rush:[16.05,3.2], wind:[20.6,3.4],
  blast:[25,4.25], rubble:[30,5.48], water:[36.04,4.85],
} as const
type Cue = keyof typeof cues

// The three crossfaded loops and two one-shots share a second recording.
// Use the same drivetrain and contact state as the chassis and tire effects.
function roadAudio(ctx:AudioContext,buffer:AudioBuffer,bus:GainNode){
  const loop=(start:number,end:number)=>{
    const sound=ctx.createBufferSource(),volume=ctx.createGain()
    sound.buffer=buffer;sound.loop=true
    sound.loopStart=start;sound.loopEnd=end
    volume.gain.value=0
    sound.connect(volume).connect(bus);sound.start(0,start)
    return (gain:number,pitch:number)=>{
      volume.gain.setTargetAtTime(gain,ctx.currentTime,.061)
      sound.playbackRate.setTargetAtTime(pitch,ctx.currentTime,.045)
    }
  }
  const idle=loop(0,4.1),load=loop(4.1,7.7),tires=loop(7.7,10.9)
  function contact(slam:boolean,gain:number,pitch:number){
    const src=ctx.createBufferSource(),volume=ctx.createGain()
    src.buffer=buffer
    volume.gain.value=gain;src.playbackRate.value=pitch
    src.connect(volume).connect(bus)
    src.start(0,slam?11.7:10.9,slam?.95:.795)
  }
  let last:VehicleState|undefined,impact=0,bump=0
  return (car:VehicleState|undefined,wet:number)=>{
    if(car!==last){
      contact(true,.8,car?1:.91)
      last=car;impact=bump=0
      if(!car){idle(0,1);load(0,1);tires(0,1)}
    }
    const q=car?.gearbox
    if(!q||!car)return
    const ev=car.body==='electric',v=Math.abs(car.speed)
    const rev=Math.max(0,Math.min(1,(q.rpm-820)/5640))
    const mix=Math.min(1,rev*3.06)
    idle(ev?0:.65*(1-mix),.91+rev*.83)
    load(ev?0:mix*(.39+Math.abs(q.gas)*.63)*(q.shift>0?.67:1),.6+rev*1.17)
    tires(Math.min(1,v*.06)*(.079+wet*.22)+Math.min(.28,q.skid*.237),.68+v*.028)
    if(q.impact.id!==impact){
      impact=q.impact.id
      contact(true,Math.min(1.5,.34+q.impact.strength*1.4),.62)
      contact(false,.66+q.impact.strength,.69)
    }else if(q.bumpId!==bump){
      contact(false,.27+.76*q.bumpStrength,.86)
    }
    bump=q.bumpId
  }
}

export function stuntAudio(){
  let ctx:AudioContext|undefined, buffer:AudioBuffer|undefined
  let master:GainNode, wind:GainNode|undefined
  let enabled=true, paused=false, closed=false, active=false
  let pending:Promise<void>|undefined
  let volleys=0
  let road:ReturnType<typeof roadAudio>|undefined
  try { enabled=localStorage.getItem('sf.sound')!=='off' } catch {}
  function prepare(){
    if(ctx||closed||!enabled||!window.AudioContext)return
    try{ctx=new AudioContext()}catch{return}
    const guard=ctx.createDynamicsCompressor()
    guard.threshold.value=-14
    guard.ratio.value=6
    guard.attack.value=.002
    guard.release.value=.17
    // Keep headroom for several close impacts landing on one audio tick.
    const trim=ctx.createGain()
    trim.gain.value=.74
    guard.connect(trim).connect(ctx.destination)
    master=ctx.createGain()
    master.connect(guard)
    master.gain.value=0
    const ac=ctx
    bytes('axles.bin').then(b=>ac.decodeAudioData(b)).then(b=>{
      if(!closed)road=roadAudio(ac,b,master)
    }).catch(()=>{})
    pending=bytes('breakaway.bin').then(b=>ac.decodeAudioData(b)).then(b=>{
      if(closed)return
      buffer=b
      const air=ac.createBufferSource()
      air.buffer=b
      air.loop=true
      air.loopStart=cues.wind[0]
      air.loopEnd=air.loopStart+cues.wind[1]
      wind=ac.createGain()
      wind.gain.value=0
      air.connect(wind)
      wind.connect(master)
      air.start(0,air.loopStart)
    }).catch(()=>{})
  }
  function mix(){
    if(ctx)master.gain.setTargetAtTime(paused||!enabled||!active?0:.7,ctx.currentTime,.021)
  }
  // Opening an output device can cost several frames. Do it alongside the
  // city load, with zero gain until the first gesture unlocks playback.
  prepare()
  function wake(){
    if(closed||!enabled)return
    prepare()
    if(!ctx)return
    if(ctx.state==='suspended')void ctx.resume().catch(()=>{})
    if(!active){active=true;mix()}
  }
  return {
    wake,
    get enabled(){return enabled},
    mute(){ enabled=!enabled;wake();mix();return enabled },
    pause(value:boolean){paused=value;mix()},
    speed(v:number,car:VehicleState|undefined,wet:number){
      if(ctx&&wind)wind.gain.setTargetAtTime(Math.min(4.8,.09+v*(car?.013:.087)),ctx.currentTime,.16)
      if(active)road?.(car,wet)
    },
    play(cue:Cue,gain=1,pitch=1,delay=0,pan=0){
      if(!ctx||!active||closed||!enabled||paused)return
      if(!buffer){
        const requested=performance.now()
        pending?.then(()=>{
          if(buffer&&performance.now()-requested<360)this.play(cue,gain,pitch,delay,pan)
        })
        return
      }
      const src=ctx.createBufferSource(),mix=ctx.createGain(),pos=ctx.createStereoPanner()
      const [offset,duration]=cues[cue],start=ctx.currentTime+delay,end=start+duration/pitch
      if(cue==='blast'){
        gain/=Math.sqrt(1+.84*volleys)
        volleys++
        src.onended=()=>{volleys--}
      }
      src.buffer=buffer
      src.playbackRate.value=pitch
      pos.pan.value=Math.max(-1,Math.min(1,pan))
      src.connect(mix).connect(pos).connect(master)
      mix.gain.setValueAtTime(gain,start)
      mix.gain.setValueAtTime(gain,end-Math.min(.044,(end-start)*.2))
      mix.gain.linearRampToValueAtTime(0,end)
      src.start(start,offset,duration)
    },
    dispose(){ closed=true;void ctx?.close() },
  }
}
