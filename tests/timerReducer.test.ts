import { test } from 'node:test'
import assert from 'node:assert/strict'
import { formatTime } from '../src/lib/format.ts'
import { initialState, timerReducer, focusSlot, type TimerState } from '../src/lib/timerReducer.ts'

const MIN = 60_000
const run = (s: TimerState, ...actions: Parameters<typeof timerReducer>[1][]) => actions.reduce(timerReducer, s)

test('formatTime rounds up and never goes negative', () => {
  assert.equal(formatTime(25 * MIN), '25:00')
  assert.equal(formatTime(1), '00:01')
  assert.equal(formatTime(0), '00:00')
  assert.equal(formatTime(-500), '00:00')
})

test('a finished focus session advances the cycle and suggests a short break', () => {
  const s = run(initialState(), { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  assert.equal(s.status, 'completed')
  assert.equal(s.cycleDone, 1)
  assert.equal(s.completion?.mode, 'focus')
  assert.equal(s.nextMode, 'short')
})

test('pause keeps the remaining time; resume continues from it', () => {
  let s = run(initialState(), { type: 'start', now: 0 }, { type: 'pause', now: 10 * MIN })
  assert.equal(s.status, 'paused')
  assert.equal(s.remainingMs, 15 * MIN)
  s = run(s, { type: 'resume', now: 100 * MIN }, { type: 'tick', now: 114 * MIN })
  assert.equal(s.status, 'running')
  s = timerReducer(s, { type: 'tick', now: 115 * MIN })
  assert.equal(s.status, 'completed')
})

test('the fourth focus session leads to a long break', () => {
  let s = initialState()
  for (let i = 0; i < 4; i++) {
    s = run(s, { type: 'setMode', mode: 'focus' }, { type: 'start', now: 0 }, { type: 'tick', now: 25 * MIN })
  }
  assert.equal(s.cycleDone, 0)
  assert.equal(s.nextMode, 'long')
  assert.equal(focusSlot(s), 4)
})

test('skipping a session never advances the cycle', () => {
  const s = run(initialState(), { type: 'start', now: 0 }, { type: 'skip', now: 1000 })
  assert.equal(s.cycleDone, 0)
  assert.equal(s.completion, null)
  assert.equal(s.mode, 'short')
})

test('durations are clamped to their limits and locked while running', () => {
  let s = timerReducer(initialState(), { type: 'setDuration', mode: 'focus', minutes: 500 })
  assert.equal(s.durations.focus, 90)
  s = timerReducer(s, { type: 'setDuration', mode: 'short', minutes: 0 })
  assert.equal(s.durations.short, 1)
  s = run(s, { type: 'start', now: 0 }, { type: 'setDuration', mode: 'focus', minutes: 10 })
  assert.equal(s.durations.focus, 90)
})
