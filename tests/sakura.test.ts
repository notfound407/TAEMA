import assert from 'node:assert/strict'
import test from 'node:test'
import { fall, shimmer } from '../src/lib/sakura.ts'

test('fall travels down at a time-based speed and loops outside the viewport', () => {
  assert.ok(Math.abs(fall(.2, .12, 3) - .56) < 1e-8)
  assert.ok(fall(.99, .12, .4) > 1)
  assert.ok(fall(.99, .12, .6) < 0)
  assert.ok(fall(.99, .12, .7) > fall(.99, .12, .6))
})

test('stardust brightens and dims with a low ceiling at all depths', () => {
  const samples = Array.from({ length: 200 }, (_, i) => shimmer(i / 20, 0))
  assert.ok(Math.max(...samples) <= .32)
  assert.ok(Math.min(...samples) > 0)
  assert.ok(Math.max(...samples) - Math.min(...samples) > .15)
  assert.ok(samples[0] < samples[15] && samples[15] > samples[30])
})
