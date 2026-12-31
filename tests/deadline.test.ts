import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initialState, timerReducer, type TimerAction } from '../src/lib/timerReducer.ts'

const start = 100_000
const end = start + 25 * 60_000
const running = timerReducer(initialState(), { type: 'start', now: start })

test('pausing 1 ms before the deadline preserves that millisecond', () => {
  const paused = timerReducer(running, { type: 'pause', now: end - 1 })
  assert.equal(paused.remainingMs, 1)
  assert.equal(paused.status, 'paused')
  const resumed = timerReducer(paused, { type: 'resume', now: end + 5000 })
  assert.equal(resumed.endAt, end + 5001)
  assert.equal(timerReducer(resumed, { type: 'tick', now: end + 5001 }).status, 'completed')
})

for (const type of ['pause', 'reset', 'skip', 'tick'] as const) {
  test(type + ' at or after the deadline completes exactly once', () => {
    for (const now of [end, end + 1, end + 12 * 3600_000]) {
      const done = timerReducer(running, { type, now })
      assert.equal(done.status, 'completed')
      assert.equal(done.remainingMs, 0)
      assert.equal(done.cycleDone, 1)
      assert.equal(timerReducer(done, { type: 'tick', now: now + 1 }), done)
    }
  })
}

test('clock rollback never adds time and a duplicate sample does no work', () => {
  const later = timerReducer(running, { type: 'tick', now: start + 10000 })
  const rolledBack = timerReducer(later, { type: 'tick', now: start - 1000 })
  assert.equal(rolledBack.remainingMs, later.remainingMs)
  assert.equal(rolledBack.endAt, start - 1000 + later.remainingMs)
  assert.equal(timerReducer(rolledBack, { type: 'tick', now: start - 1000 }), rolledBack)
  assert.equal(timerReducer(later, { type: 'pause', now: start - 100 }).remainingMs, later.remainingMs)
})

test('bad numbers are ignored and early reset does not count a round', () => {
  const s = initialState()
  const bad: TimerAction[] = [
    { type: 'setDuration', mode: 'focus', minutes: NaN },
    { type: 'setCycleLength', length: Infinity },
    { type: 'start', now: NaN },
  ]
  for (const action of bad) assert.equal(timerReducer(s, action), s)
  assert.equal(timerReducer(running, { type: 'tick', now: NaN }), running)
  const reset = timerReducer(running, { type: 'reset', now: end - 1 })
  assert.equal(reset.status, 'idle')
  assert.equal(reset.cycleDone, 0)
})
