import { test } from 'node:test'
import assert from 'node:assert/strict'
import { FOCUS_PRESETS, timerReducer as reduce, initialState, focusSlot, type TimerState } from '../src/lib/timerReducer.ts'

const minute = 60_000
const auto = reduce(initialState(), { type: 'setAutoStart', enabled: true, now: 0 })
const start = (s: TimerState) => reduce(s, { type: 'start', now: 0 })
const tick = (s: TimerState, now: number) => reduce(s, { type: 'tick', now })

test('auto-start is opt-in and short delays keep the original timeline', () => {
  assert.equal(initialState().autoStart, false)
  const rest = tick(start(auto), 25 * minute + 700)
  assert.equal(rest.mode, 'short')
  assert.equal(rest.status, 'running')
  assert.equal(rest.remainingMs, 5 * minute - 700)
  assert.equal(rest.endAt, 30 * minute)
  assert.equal(rest.completion?.mode, 'focus')
  assert.equal(tick(rest, 26 * minute).completion, rest.completion)
  const next = tick(rest, 30 * minute)
  assert.equal(next.mode, 'focus')
  assert.equal(next.completion?.mode, 'short')
  assert.notEqual(next.completion, rest.completion)
  assert.equal(focusSlot(next), 2)
})

test('long absence settles just the started phase and waits for the user', () => {
  for (const now of [30 * minute, 24 * 60 * minute]) {
    const done = tick(start(auto), now)
    assert.equal(done.status, 'completed')
    assert.equal(done.cycleDone, 1)
    assert.equal(done.nextMode, 'short')
    assert.equal(tick(done, now + 100), done)
    const next = reduce(done, { type: 'startNext', now })
    assert.equal(next.endAt, now + 5 * minute)
  }
})

test('cycle length one, a skipped focus, and repeated auto cycles', () => {
  const one = reduce(auto, { type: 'setCycleLength', length: 1, now: 0 })
  assert.equal(tick(start(one), 25 * minute).mode, 'long')
  const skip = reduce(start(auto), { type: 'skip', now: 1000 })
  assert.equal(skip.status, 'idle')
  assert.equal(skip.cycleDone, 0)
  let s = start(auto)
  for (let n = 1; n <= 1000; n++) {
    s = tick(s, s.endAt!)
    assert.equal(s.mode, n % 4 === 0 ? 'long' : 'short')
    assert.equal(s.cycleDone, n % 4)
    s = tick(s, s.endAt!)
    assert.equal(focusSlot(s), n % 4 + 1)
  }
})

test('changing cycle length does not interrupt a timer or change a pending break', () => {
  const s = start(initialState())
  const one = reduce(s, { type: 'setCycleLength', length: 1, now: 3000 })
  assert.equal(one.endAt, s.endAt)
  const done = tick(one, s.endAt!)
  const updated = reduce(done, { type: 'setCycleLength', length: 5, now: s.endAt! })
  assert.equal(updated.nextMode, 'long')
  assert.equal(reduce(updated, { type: 'skip', now: s.endAt! }).mode, 'long')
})

test('late actions cannot operate on the new phase even if tick wins the race', () => {
  for (const type of ['pause', 'skip', 'reset'] as const) {
    const s = start(auto)
    const now = s.endAt!
    const action = { type, now, expectedEndAt: s.endAt }
    const next = reduce(s, action)
    assert.equal(next.mode, 'short')
    assert.equal(next.status, 'running')
    assert.equal(reduce(next, action), next)
  }
})

test('five quick choices and custom durations share idle-only rules', () => {
  assert.deepEqual(FOCUS_PRESETS, [25, 45, 50, 60, 90])
  for (const minutes of [...FOCUS_PRESETS, 37]) {
    const set = reduce(initialState(), { type: 'setDuration', mode: 'focus', minutes })
    assert.equal(set.remainingMs, minutes * minute)
    const paused = reduce(start(set), { type: 'pause', now: 1000 })
    assert.equal(reduce(paused, { type: 'setDuration', mode: 'focus', minutes: 5 }), paused)
    assert.equal(reduce(paused, { type: 'reset', now: 5000 }).remainingMs, minutes * minute)
  }
})

test('a manual long break never consumes or invents a focus round', () => {
  const manual = reduce(initialState(), { type: 'setMode', mode: 'long' })
  const done = tick(start(manual), 15 * minute)
  assert.equal(done.cycleDone, 0)
  assert.equal(done.nextMode, 'focus')
  assert.equal(focusSlot(reduce(done, { type: 'startNext', now: 15 * minute })), 1)
})
