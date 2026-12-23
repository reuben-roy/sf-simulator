import {parts,type SoundCheck} from './waltz'
import {waveform} from './tape'

// Schedule a little ahead on the Web Audio clock. Entering a solo or
// rewinding the count cancels scheduled notes and their releases.
export function ensemble(ctx:AudioContext,to:AudioNode){
  const EQ=ctx.createBiquadFilter(),level=ctx.createGain(),pan=ctx.createStereoPanner()
  const delay=ctx.createDelay(),send=ctx.createGain()
  EQ.type='lowpass';EQ.Q.value=-3
  EQ.connect(level).connect(pan).connect(to)
  EQ.connect(delay).connect(send).connect(level)
  delay.delayTime.value=.079;send.gain.value=.105
  level.gain.value=0
  let last=-99,now=-99,index=0,previous:SoundCheck|undefined
  const bank=new Map<string,AudioBuffer>()
  const playing=new Set<AudioBufferSourceNode>()
  function reset(){
    for(const voice of playing)voice.stop()
    playing.clear()
    last=-99
  }
  function update(o?:SoundCheck){
    if(!o){
      if(previous){
        reset()
        level.gain.setTargetAtTime(0,ctx.currentTime,.013)
        previous=undefined
      }
      return
    }
    const t=ctx.currentTime
    const seek=o.sec-last
    if(seek<-.041||Math.abs(seek-(t-now))>.17){
      reset()
      index=0
      while(index<parts.length&&parts[index].time<o.sec-.048)index++
    }
    if(!previous||Math.abs(o.gain-previous.gain)>.003)level.gain.setTargetAtTime(o.gain,t,.053)
    if(!previous||Math.abs(previous.pan-o.pan)>.015)pan.pan.setTargetAtTime(o.pan,t,.041)
    if(!previous||o.street!==previous.street)EQ.frequency.setTargetAtTime(o.street?779:9173,t,.043)
    previous=o
    while(index<parts.length&&parts[index].time<=o.sec+.144){
      const h=parts[index++]
      const id=h.instrument+h.key
      let sample=bank.get(id)
      if(!sample)bank.set(id,sample=waveform(ctx,h.instrument,h.key))
      const voice=ctx.createBufferSource(),fader=ctx.createGain()
      voice.buffer=sample
      fader.gain.value=h.strength
      voice.connect(fader).connect(EQ)
      const at=Math.max(t+h.time-o.sec,ctx.currentTime)
      if(h.left)fader.gain.setTargetAtTime(.0,at+.288,.17)
      voice.onended=()=>{voice.disconnect();fader.disconnect();playing.delete(voice)}
      voice.start(at)
      playing.add(voice)
    }
    last=o.sec;now=t
  }
  return {update,release(){reset();EQ.disconnect();level.disconnect();pan.disconnect();send.disconnect();delay.disconnect();bank.clear()}}
}
