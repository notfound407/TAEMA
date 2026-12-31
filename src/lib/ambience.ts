export const sounds = ['fire', 'surf', 'rain', 'white'] as const
export type Ambience = typeof sounds[number]
export const sampleRate = 32000

/** Fill one mono layer. Independent loop lengths keep the two sides drifting apart. */
export function renderLayer(data: Float32Array, sound: Ambience, random = Math.random) {
  const tau = Math.PI * 2
  let low = 0, mid = 0, high = 0
  for (let i = 0; i < data.length; i++) {
    const noise = random() * 2 - 1
    const phase = tau * i / data.length
    low += .025 * (noise - low)
    mid += .16 * (noise - mid)
    high += .62 * (noise - high)
    if (sound === 'white') data[i] = noise * .12
    if (sound === 'fire') {
      const flicker = 1 + .24 * Math.sin(phase * 7) + .12 * Math.sin(phase * 13)
      data[i] = (low * .85 + mid * .12) * flicker
    }
    if (sound === 'rain') data[i] = (.29 * mid + .12 * high) * (.92 + .09 * Math.sin(phase * 2))
    if (sound === 'surf') {
      const swell = .5 + .5 * Math.sin(phase * 2 + .5 * Math.sin(phase))
      const foam = Math.max(0, swell - .38)
      data[i] = low * (.52 + swell) + mid * (.07 + .32 * swell) + (high - mid) * .18 * foam
    }
  }

  // A bed of low fire rumble with short splinters, or soft drops over steady rain.
  if (sound === 'fire' || sound === 'rain') {
    const fire = sound === 'fire'
    const events = data.length / sampleRate * (fire ? 11 : 55)
    for (let n = 0; n < events; n++) {
      const start = Math.floor(random() * data.length)
      const frequency = fire ? 350 + random() * 1500 : 700 + random() * 2600
      const decay = sampleRate * (fire ? .001 + random() * .007 : .003 + random() * .009)
      const peak = (fire ? .52 : .16) * random() ** 2
      for (let j = 0; j < decay * 5; j++) {
        const t = j / sampleRate
        const tone = Math.sin(tau * frequency * t * (fire ? 1 : 1 + t * 4))
        const burst = fire ? random() * 1.6 - .8 + .35 * tone : tone * Math.min(1, j / 40)
        data[(start + j) % data.length] += burst * peak * Math.exp(-j / decay)
      }
    }
  }
  const fade = Math.round(sampleRate * .006)
  for (let i = 0; i < data.length; i++) {
    data[i] = Math.min(1, i / fade, (data.length - 1 - i) / fade) * Math.tanh(data[i])
  }
}

/** Render installer assets at build time, using the same synthesis as the fallback. */
export function offlineWave(sound: Ambience, seconds: 11 | 17) {
  const frames = sampleRate * seconds
  const data = new Float32Array(frames)
  let seed = 1931 * seconds
  renderLayer(data, sound, () => (seed = seed * 16807 % 2147483647) / 2147483647)
  const wav = new DataView(new ArrayBuffer(44 + frames * 4))
  wav.setUint32(0, 0x52494646)
  wav.setUint32(4, wav.byteLength - 8, true)
  wav.setUint32(8, 0x57415645)
  wav.setUint32(12, 0x666d7420)
  wav.setUint32(16, 16, true)
  wav.setUint16(20, 1, true)
  wav.setUint16(22, 2, true)
  wav.setUint32(24, sampleRate, true)
  wav.setUint32(28, sampleRate * 4, true)
  wav.setUint16(32, 4, true)
  wav.setUint16(34, 16, true)
  wav.setUint32(36, 0x64617461)
  wav.setUint32(40, frames * 4, true)
  const angle = (1 + (seconds === 11 ? -.48 : .48)) * Math.PI / 4
  const left = 32767 * Math.cos(angle), right = 32767 * Math.sin(angle)
  data.forEach((value, i) => {
    wav.setInt16(44 + 4 * i, Math.round(value * left), true)
    wav.setInt16(46 + 4 * i, Math.round(value * right), true)
  })
  return new Uint8Array(wav.buffer)
}

class SynthPlayer {
  private context = new AudioContext()
  private volume = this.context.createGain()
  private layers: AudioBufferSourceNode[] = []
  private mix?: GainNode

  constructor() {
    this.volume.gain.value = 0
    this.volume.connect(this.context.destination)
  }

  resume() { return this.context.resume() }

  setVolume(value: number) {
    this.volume.gain.setTargetAtTime(.64 * (value / 100) ** 1.5, this.context.currentTime, .025)
  }

  private fadeOut() {
    const now = this.context.currentTime
    this.mix?.gain.setTargetAtTime(0, now, .045)
    this.layers.forEach(layer => layer.stop(now + .3))
    this.layers = []
  }

  select(sound: Ambience) {
    const ctx = this.context
    const mix = ctx.createGain()
    mix.gain.value = 0
    mix.connect(this.volume)
    const next = [11, 17].map((seconds, index) => {
      const buffer = ctx.createBuffer(1, seconds * sampleRate, sampleRate)
      renderLayer(buffer.getChannelData(0), sound)
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      const pan = ctx.createStereoPanner()
      pan.pan.value = index ? .48 : -.48
      source.connect(pan).connect(mix)
      return source
    })
    this.fadeOut()
    this.mix = mix
    this.layers = next
    next.forEach(layer => layer.start())
    mix.gain.setTargetAtTime(1, ctx.currentTime, .085)
  }

  close() {
    this.fadeOut()
    const ctx = this.context
    window.setTimeout(() => { void ctx.close().catch(() => {}) }, 320)
  }
}

/** Native local media first. Fall back to in-memory synthesis on missing/unsupported media. */
export class AmbientPlayer {
  private tracks: HTMLAudioElement[] = []
  private synth?: SynthPlayer
  private level = 0

  setVolume(value: number) {
    this.level = value
    for (const track of this.tracks) track.volume = .64 * (value / 100) ** 1.5
    this.synth?.setVolume(value)
  }

  select(sound: Ambience, failed: () => void) {
    this.close()
    const fallback = () => {
      this.close()
      try {
        const synth = new SynthPlayer()
        this.synth = synth
        void synth.resume().catch(() => { if (this.synth === synth) failed() })
        synth.select(sound)
        synth.setVolume(this.level)
      } catch { failed() }
    }
    try {
      const tracks = [11, 17].map(seconds => new Audio('/ambience/' + sound + '-' + seconds + '.wav'))
      this.tracks = tracks
      this.setVolume(this.level)
      const recover = () => { if (this.tracks === tracks) fallback() }
      for (const track of tracks) {
        track.loop = true
        track.onerror = recover
        void track.play().catch(recover)
      }
    } catch { fallback() }
  }

  close() {
    const tracks = this.tracks
    this.tracks = []
    for (const track of tracks) {
      track.onerror = null
      track.pause()
      track.removeAttribute('src')
      track.load()
    }
    this.synth?.close()
    this.synth = undefined
  }
}
