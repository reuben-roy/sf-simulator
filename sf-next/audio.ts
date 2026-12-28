import type { PlayMode } from './city-contracts'

export function createCityAudio() {
  let ctx: AudioContext | undefined
  let master: GainNode, breeze: GainNode, tires: GainNode, wind: GainNode
  let enabled = !navigator.webdriver && !!window.AudioContext
  function volume(node: GainNode, value: number) {
    node.gain.setTargetAtTime(value, node.context.currentTime, 0.07)
  }
  function unlock() {
    if (!enabled) return
    if (!ctx) {
      const audio = new AudioContext()
      ctx = audio
      master = audio.createGain()
      master.gain.value = 0.18
      master.connect(audio.destination)
      const noise = audio.createBuffer(1, audio.sampleRate * 5, audio.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
      function layer(frequency: number, rate: number) {
        const source = audio.createBufferSource()
        source.buffer = noise
        source.loop = true
        source.playbackRate.value = rate
        const filter = audio.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = frequency
        const gain = audio.createGain()
        gain.gain.value = 0
        source.connect(filter).connect(gain).connect(master)
        source.start()
        return gain
      }
      breeze = layer(420, 0.84)
      wind = layer(760, 1)
      tires = layer(2150, 1.17)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    window.removeEventListener('keydown', unlock)
    window.removeEventListener('pointerdown', unlock)
  }
  window.addEventListener('keydown', unlock)
  window.addEventListener('pointerdown', unlock)
  document.addEventListener('visibilitychange', () => {
    if (ctx) volume(master, enabled && !document.hidden ? 0.18 : 0)
  })
  return {
    get enabled() {
      return enabled
    },
    toggle() {
      if (!window.AudioContext || navigator.webdriver) return
      enabled = !enabled
      unlock()
      if (ctx) volume(master, enabled ? 0.18 : 0)
    },
    ring() {
      if (!ctx || !enabled) return
      const now = ctx.currentTime
      for (const [frequency, level, decay] of [
        [1120, 0.42, 1.45],
        [1133, 0.25, 1.2],
        [2540, 0.22, 0.63],
        [3970, 0.12, 0.12],
      ]) {
        const oscillator = ctx.createOscillator()
        oscillator.frequency.value = frequency
        const envelope = ctx.createGain()
        envelope.gain.setValueAtTime(0, now)
        envelope.gain.linearRampToValueAtTime(level, now + 0.003)
        envelope.gain.exponentialRampToValueAtTime(0.0001, now + decay)
        oscillator.connect(envelope).connect(master)
        oscillator.start(now)
        oscillator.stop(now + decay)
      }
    },
    update(speed: number, mode: PlayMode) {
      if (!ctx || !enabled) return
      const fraction = Math.min(1, speed / (mode === 'bike' ? 12 : 20))
      volume(breeze, 0.12 + 0.03 * Math.sin(ctx.currentTime * 0.37))
      volume(wind, (mode === 'car' ? 0.12 : 0.32) * fraction ** 2)
      volume(tires, mode === 'fly' ? 0 : 0.095 * fraction)
    },
  }
}
