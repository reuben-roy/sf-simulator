import {bytes} from '../pack'

// A single recording of original effects. Offsets are in seconds
// and include a little air at either end so the transient survives decoding.
const cues = {
  hook:[0,.48], canopy:[1.99,.6], ratchet:[4,.45], launch:[6.08,2.14],
  turret:[10.19,.172], rush:[16.05,3.2], wind:[20.6,3.4],
  blast:[25,4.25], rubble:[30,5.48], water:[36.04,4.85],
} as const
type Cue = keyof typeof cues

export function stuntAudio(){
  let ctx:AudioContext|undefined, buffer:AudioBuffer|undefined
  let master:GainNode, wind:GainNode|undefined
  let enabled=true, paused=false, closed=false, active=false
  let pending:Promise<void>|undefined
  try { enabled=localStorage.getItem('sf.sound')!=='off' } catch {}
  function prepare(){
    if(ctx||closed||!enabled||!window.AudioContext)return
    try{ctx=new AudioContext()}catch{return}
    const guard=ctx.createDynamicsCompressor()
    guard.threshold.value=-14
    guard.ratio.value=6
    guard.attack.value=.004
    guard.connect(ctx.destination)
    master=ctx.createGain()
    master.connect(guard)
    master.gain.value=0
    const ac=ctx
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
    speed(v:number){if(ctx&&wind)wind.gain.setTargetAtTime(Math.min(3.4,.09+v*.061),ctx.currentTime,.16)},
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
