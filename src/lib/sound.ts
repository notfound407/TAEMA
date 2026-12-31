/**
 * Tiny Web Audio synth — no audio files. The AudioContext is only created after
 * a user gesture (turning sound on), so nothing ever autoplays. All sounds are
 * soft sine tones with short attack/decay envelopes (no harsh edges).
 */
class SoundEngine {
  private ctx: AudioContext | null = null

  /** Must be called from a user gesture. Safe to call repeatedly; never throws. */
  async unlock() {
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return
        this.ctx = new Ctor()
      }
      if (this.ctx.state !== 'running') await this.ctx.resume()
      // iOS Safari only fully unlocks output after something has been played in a gesture.
      const silent = this.ctx.createBuffer(1, 1, 22050)
      const src = this.ctx.createBufferSource()
      src.buffer = silent
      src.connect(this.ctx.destination)
      src.start(0)
    } catch {
      /* Audio unavailable or blocked: stay silent. */
    }
  }

  /** Resume a context the OS suspended (e.g. after a screen lock) before playing. */
  private async ready(): Promise<AudioContext | null> {
    const ctx = this.ctx
    if (!ctx) return null
    if (ctx.state !== 'running') {
      try {
        await ctx.resume()
      } catch {
        return null
      }
    }
    return ctx.state === 'running' ? ctx : null
  }

  private tone(ctx: AudioContext, freq: number, at: number, duration: number, peak: number) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const t = ctx.currentTime + at
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, t)
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.exponentialRampToValueAtTime(peak, t + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + duration + 0.05)
  }

  async complete(focusEnded: boolean, volume: number) {
    if (volume <= 0) return
    const ctx = await this.ready()
    if (!ctx) return
    const level = Math.min(1, volume / 100) ** 2
    const notes = focusEnded ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25]
    notes.forEach((freq, i) => this.tone(ctx, freq, i * 0.18, i === 2 ? 2.2 : 1.6, (0.10 - i * 0.01) * level))
  }
}

export const soundEngine = new SoundEngine()
