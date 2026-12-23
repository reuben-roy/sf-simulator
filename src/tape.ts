export type Instrument='keys'|'drums'|'bass'
export const asInstrument=(tag:string):Instrument|null=>tag==='@keys'?'keys':tag==='@drums'?'drums':tag==='@bass'?'bass':null
export type Note={key:number;at:number}
export type Take={instrument:Instrument;notes:Note[]}
export const clipLimit=32
export const drumNames=['Kick','Snare','Rim','Hat']
export const pianoNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B','C']
export const bassNames=['E','F♯','G','A','B','C','D','E']
export const bassSteps=[0,2,3,5,7,8,10,12]
export const bassKeys='ASDFGHJK'
export const drumKeys='ASDF'
export const pianoKeys='AWSEDFTGYHUJK'
export const memoFriend=(id:number)=>id===15?18:id===18?15:id===25?28:id===28?25:0
export function encodeTake(t:Take){
  if(t.instrument==='keys'&&t.notes.some(n=>n.key<0||n.key>12))return 'g'+t.notes.map(n=>(n.key+39).toString(36).padStart(2,'0')+Math.round(n.at/10).toString(36).padStart(2,'0')).join('')
  return (t.instrument==='drums'?'d':t.instrument==='bass'?'b':'p')+t.notes.map(n=>n.key.toString(16)+Math.round(n.at/10).toString(36).padStart(2,'0')).join('')
}
export function readTake(src:string):Take{
  const wide=src[0]==='g'
  if(wide?!/^g(?:[a-z0-9]{4}){1,32}$/.test(src):!/^[dbp](?:[0-9a-c][a-z0-9]{2}){1,32}$/.test(src))throw Error('Unreadable take')
  const instrument=src[0]==='d'?'drums':src[0]==='b'?'bass':'keys'
  const notes:Note[]=[]
  const width=wide?4:3
  for(let i=1;i<src.length;i+=width){
    const at=parseInt(src.slice(i+width-2,i+width),36)*10
    const key=wide?parseInt(src.slice(i,i+2),36)-39:parseInt(src[i],16)
    if(key< -39||key>48)throw Error('Outside piano range')
    if((i===1&&at!==0)||at>12000||at<(notes.at(-1)?.at??0)||(instrument==='drums'&&key>3)||(instrument==='bass'&&key>7))throw Error('Invalid beat')
    notes.push({key,at})
  }
  return {instrument,notes}
}

// Synthesize a bank once and reuse the buffers for chords and repeat playback.
// A memo stores note numbers and relative timing. It never accesses a microphone.
export function waveform(ctx:AudioContext,instrument:Instrument,key:number){
  const drum=instrument==='drums'
  const sampleRate=ctx.sampleRate
  const sound=ctx.createBuffer(2,Math.ceil(sampleRate*(drum?.78:2.9)),sampleRate)
  const L=sound.getChannelData(0),R=sound.getChannelData(1)
  let seed=3920+key
  const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
  const wave=(n:number)=>Math.sin(6.28318530718*n)
  let prev=0,low=0,wire=0
  if(drum){
    for(let i=0;i<L.length;i++){
      const t=i/sampleRate
      const white=noise()
      low+=(white-low)*.43
      const snare=white-low
      const high=white-prev
      prev=white
      wire+=(snare-wire)*.6
      const fundamental=189*t+.43*(1-Math.exp(-t*127))
      let v:number
      if(key===0)v=.94*wave(54*t+1.367*(1-Math.exp(-t*76)))*Math.exp(-11*t)+low*.3*Math.exp(-228*t)
      else if(key===1)v=(wave(fundamental)+.47*wave(fundamental*1.659)+.17*wave(fundamental*2.071))*.385*Math.exp(-20*t)+(wire*.69+snare*.5)*Math.exp(-17*t)+low*.32*Math.exp(-53*t)
      else if(key===2)v=.43*(wave(613*t)+wave(954*t)*.43+wave(1634*t)*.41+low)*Math.exp(-55*t)+.19*snare*Math.exp(-71*t)
      else v=.132*(high+.24*wave(6243*t)+.223*wave(3973*t)+.139*wave(7146*t))*Math.exp(-26*t)
      L[i]=v*Math.min(1,t*2400)
      R[i]=L[i]*.92+snare*Math.exp(-24*t)*.044
    }
  }else if(instrument==='bass'){
    // Delay a pluck by a string period, losing a little treble on each trip.
    // Two pickups read it at different distances from the bridge.
    const pitch=41.203444*Math.pow(2,bassSteps[key]/12)
    const delay=sampleRate/pitch-.71
    const n=Math.floor(delay),f=delay-n
    const buffer=new Float32Array(n+3)
    const N=buffer.length
    for(let i=0;i<n;i++){
      const u=i/n,x=u<.27?u/.27:(1-u)/.73
      buffer[i]=1.03*(x-.5)+.171*noise()+.13*Math.sin(u*6.2831853)
    }
    for(let i=0;i<L.length;i++){
      const j=i%N,offset=(i+3)%N,prev=(i+2)%N
      const v=buffer[offset]*(1-f)+buffer[prev]*f
      low+=.593*(v-low)
      buffer[j]=.993*low
      const neck=buffer[(j+Math.round(n*.317))%N]
      const bridge=buffer[(j+Math.round(n*.064))%N]
      const pluck=Math.tanh(1.84*(low-neck+.42*(low-bridge)))
      const t=i/sampleRate
      const y=(.354*pluck+.136*noise()*Math.exp(-74*t))*Math.exp(-1.41*t)*Math.min(1,t*736)*Math.min(1,(L.length-i)/(sampleRate*.168))
      L[i]=y;R[i]=y*.951
    }
  }else{
    const pitch=261.625565*Math.pow(2,key/12)
    const mix=[.653,.415,.231,.083,.119,.061,.023,.031,.019,.011]
    for(let c=0;c<2;c++){
      const ch=c?R:L
      const f=pitch*(c?1.00062:.9998)
      for(let j=0;j<mix.length;j++){
        const harmonic=(j+1)*f*Math.sqrt(1+.00017*(j+1)**2)
        const gain=mix[j]*.467
        const phase=j*(.387+c*.083)
        const dt=Math.exp(-(1.59+j*.62+Math.max(-12,key)*.063)/sampleRate)
        if(harmonic>sampleRate*.475)break
        let env=gain
        const a=2*Math.cos(2*Math.PI*harmonic/sampleRate)
        let last=Math.sin(phase-2*Math.PI*harmonic/sampleRate),x=Math.sin(phase)
        for(let i=0;i<ch.length;i++){
          ch[i]+=env*x
          const next=a*x-last
          last=x;x=next;env*=dt
        }
      }
      for(let i=0;i<ch.length;i++){
        const t=i/sampleRate
        low+=(noise()-low)*.29
        ch[i]=(ch[i]+.093*low*Math.exp(-137*t))*Math.min(1,t*276)*Math.min(1,(ch.length-i)/(sampleRate*.18))
      }
    }
  }
  return sound
}
export function instrument(){
  const ctx=new AudioContext({latencyHint:'interactive'})
  const bank=new Map<string,AudioBuffer>()
  const master=ctx.createGain(),comp=ctx.createDynamicsCompressor()
  const delay=ctx.createDelay(),returnGain=ctx.createGain(),body=ctx.createBiquadFilter()
  delay.delayTime.value=.089
  returnGain.gain.value=.146
  body.frequency.value=4700
  const headroom=ctx.createGain()
  headroom.gain.value=.706
  master.connect(comp).connect(headroom).connect(ctx.destination)
  master.connect(delay).connect(body).connect(returnGain).connect(comp)
  master.gain.value=.556
  comp.threshold.value=-12
  comp.ratio.value=4
  const active=new Set<AudioBufferSourceNode>()
  const strings=new Map<number,GainNode>()
  function hit(which:Instrument,n:number,when=ctx.currentTime){
    const id=which+n
    let sample=bank.get(id)
    if(!sample)bank.set(id,sample=waveform(ctx,which,n))
    const voice=ctx.createBufferSource()
    voice.buffer=sample
    let string:GainNode|undefined
    if(which==='bass'){
      const nString=Math.min(3,Math.floor(bassSteps[n]/5))
      const damped=strings.get(nString)
      damped?.gain.setTargetAtTime(0,when,.008)
      string=ctx.createGain()
      voice.connect(string).connect(master)
      strings.set(nString,string)
    }else voice.connect(master)
    voice.onended=()=>{string?.disconnect();voice.disconnect();active.delete(voice)}
    active.add(voice)
    voice.start(when)
  }
  function stop(){for(const voice of active)voice.stop();active.clear();strings.clear()}
  return {
    hit,stop,
    play(t:Take,other?:Take){
      stop()
      const at=ctx.currentTime+.012
      for(const take of other?[t,other]:[t])for(const note of take.notes)hit(take.instrument,note.key,at+note.at/1000)
    },
    destroy(){
      stop()
      master.disconnect()
      void ctx.close().catch(()=>{})
    }
  }
}
