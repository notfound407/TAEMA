import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseSession, saveSession, loadSession, DEFAULT_PREFS } from '../src/lib/storage.ts'
import { initialState, timerReducer } from '../src/lib/timerReducer.ts'

test('compact timer is opt-in, ignores the retired watermark switch and requires a boolean', () => {
  const compact = (prefs: object) => parseSession({ v: 1, prefs }, 0).prefs.compactTimer
  assert.equal(compact({}), false)
  assert.equal(compact({ showTimerWatermark: false }), false)
  assert.equal(compact({ compactTimer: 'true' }), false)
  assert.equal(compact({ compactTimer: true }), true)
})

test('switching timer size preserves the running deadline and other preferences', () => {
  const data = new Map<string, string>()
  const db = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
  const running = timerReducer(initialState(), { type: 'start', now: 1000 })
  for (const compactTimer of [true, false]) {
    const prefs = { ...DEFAULT_PREFS, completionSound: true, compactTimer }
    saveSession(running, prefs, db)
    assert.deepEqual(loadSession(1000, db), { timer: running, prefs })
  }
})

test('old and invalid appearance settings use safe, visible defaults', () => {
  const values = parseSession({ v: 2, prefs: {
    autoHide: 'false', reduceMotion: 'on', glassStrength: Infinity, brightness: -10,
    timerScale: 500, compactTimer: false, immersion: 'ambient',
  } }, 0).prefs
  assert.deepEqual(values, DEFAULT_PREFS)
  assert.equal(values.autoHide, true)
  assert.equal(values.timerScale, 100)
  assert.equal(values.brightness, 100)
  assert.equal(values.glassStrength, 50)
  assert.equal(values.reduceMotion, false)
  assert.equal('immersion' in values, false)
})

test('appearance extremes round-trip without changing the running clock', () => {
  const running = timerReducer(initialState(), { type: 'start', now: 4000 })
  let stored = ''
  const db = {
    getItem: (key: string) => key === 'still-focus:v2' ? stored : null,
    setItem: (_key: string, value: string) => { stored = value },
    removeItem() {},
  }
  for (const level of [0, 100]) {
    const prefs = { ...DEFAULT_PREFS, autoHide: false, reduceMotion: true, compactTimer: true,
      timerScale: level ? 115 : 80, brightness: level, glassStrength: level }
    assert.equal(saveSession(running, prefs, db), true)
    const restored = loadSession(6000, db)
    assert.deepEqual(restored.prefs, prefs)
    assert.equal(restored.timer.endAt, running.endAt)
    assert.equal(restored.timer.remainingMs, running.remainingMs - 2000)
  }
})
