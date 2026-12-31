import test from 'node:test'
import assert from 'node:assert/strict'
import { parseSession, DEFAULT_PREFS } from '../src/lib/storage.ts'
import { sounds, renderLayer, sampleRate } from '../src/lib/ambience.ts'

test('sound preference is validated separately from chimes and never autoplays', () => {
  const read = (prefs: unknown) => parseSession({ v: 2, prefs }, 0).prefs
  const prefs = read({ ambience: 'rain', ambienceVolume: 0, ambienceOn: true, chimeVolume: 77 })
  assert.equal(prefs.ambience, 'rain')
  assert.equal(prefs.ambienceVolume, 0)
  assert.equal(prefs.chimeVolume, 77)
  assert.equal('ambienceOn' in prefs, false)
  for (const ambienceVolume of [-1, 101, 1.2, null, '80', Infinity]) {
    assert.deepEqual(read({ ambience: 'unknown', ambienceVolume }), DEFAULT_PREFS)
  }
})

test('four bounded, audible soundscapes with a smooth loop seam and distinct dynamics', () => {
  assert.equal(sounds.length, 4)
  const levels = new Map()
  for (const sound of sounds) {
    let seed = 1
    const data = new Float32Array(11 * sampleRate)
    renderLayer(data, sound, () => (seed = seed * 16807 % 2147483647) / 2147483647)
    const rms = (x: Float32Array) => Math.sqrt(x.reduce((sum, v) => sum + v*v, 0) / x.length)
    const level = rms(data)
    assert.ok(level > .025 && level < .2)
    assert.ok(data.every(v => Math.abs(v) <= 1))
    assert.ok(Math.abs(data[0] - data.at(-1)!) < .001)
    const bins = Array.from({ length: 11 }, (_, i) => rms(data.slice(i * sampleRate, (i + 1) * sampleRate)))
    levels.set(sound, Math.max(...bins) / Math.min(...bins))
  }
  assert.ok(levels.get('surf') > 1.7)
  assert.ok(levels.get('white') < 1.1)
})
