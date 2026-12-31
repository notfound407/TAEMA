import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextLevel, visibility } from '../src/lib/immersion.ts'

test('manual levels are independent of idle time and always have a way back', () => {
  assert.equal(nextLevel('Standard'), 'Focus')
  assert.equal(nextLevel('Focus'), 'Ambient')
  assert.equal(nextLevel('Ambient'), 'Standard')
  for (const idle of [false, true]) {
    assert.deepEqual(visibility('Focus', idle, false), { controls: false, timer: true, quote: false })
    assert.deepEqual(visibility('Ambient', idle, false), { controls: false, timer: false, quote: false })
  }
})

test('auto-hide in standard view keeps the large quote, settings always reveal controls', () => {
  assert.deepEqual(visibility('Standard', true, false), { controls: false, timer: true, quote: true })
  for (const level of ['Standard', 'Focus', 'Ambient'] as const) {
    assert.deepEqual(visibility(level, true, true), { controls: true, timer: true, quote: true })
  }
})
