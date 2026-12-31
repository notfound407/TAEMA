import test from 'node:test'
import assert from 'node:assert/strict'
import { quoteLines } from '../src/lib/quoteLines.ts'
import { offlineWave, sampleRate } from '../src/lib/ambience.ts'

test('fit exactly, prefer sentence boundaries, then commas, then graphemes', () => {
  const split = (s: string, max: number) => quoteLines(s, max, t => Array.from(t).length)
  assert.deepEqual(split('甲，乙。丙', 5), ['甲，乙。丙'])
  assert.deepEqual(split('甲。乙，丙丁', 4), ['甲。', '乙，丙丁'])
  assert.deepEqual(split('甲，乙乙乙。丙', 4), ['甲，', '乙乙乙。', '丙'])
  assert.deepEqual(split('甲乙丙丁戊己', 3), ['甲乙丙', '丁戊己'])
  assert.deepEqual(split('「甲乙丙丁」', 5), ['「甲乙丙', '丁」'])
})

test('bundled audio is a complete stereo PCM WAV', () => {
  const wav = offlineWave('rain', 17)
  const view = new DataView(wav.buffer)
  assert.equal(view.getUint32(0), 0x52494646)
  assert.equal(view.getUint16(22, true), 2)
  assert.equal(wav.byteLength, 44 + sampleRate * 17 * 4)
  assert.equal(view.getUint32(24, true), sampleRate)
  assert.equal(view.getUint32(40, true), wav.byteLength - 44)
  assert.equal(view.getUint32(4, true), wav.byteLength - 8)
})
