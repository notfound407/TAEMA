import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_PREFS, loadSession, parseSession, saveSession } from '../src/lib/storage.ts'
import { initialState, timerReducer } from '../src/lib/timerReducer.ts'

const old = 'still-focus:v1'
const current = 'still-focus:v2'
const example = {
  v: 1,
  prefs: { compactTimer: true, notifications: 'on', completionSound: true, musicSource: 'youtube' },
  timer: { ...initialState(), status: 'completed', sessions: 8, points: 800, focusMinutes: 200, unlocked: ['a'], reward: { message: 'old' } },
}
function memory() {
  const values = new Map<string, string>([[old, JSON.stringify(example)]])
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
    removeItem: (key: string) => { values.delete(key) },
  }
}

test('v1 migrates a completed fourth focus without history or replay', () => {
  const db = memory()
  const { timer, prefs } = loadSession(1234, db)
  assert.equal(timer.status, 'completed')
  assert.equal(timer.nextMode, 'long')
  assert.equal(timer.cycleDone, 0)
  assert.equal(timer.completion, null)
  assert.equal(prefs.notifications, true)
  assert.equal(prefs.compactTimer, true)
  assert.equal(prefs.completionSound, true)
  assert.ok(db.getItem(old))
  assert.equal(saveSession(timer, prefs, db), true)
  assert.equal(db.getItem(old), null)
  assert.doesNotMatch(db.getItem(current)!, /reward|sessions|points|focusMinutes|unlocked|music|youtube|endedAt/)
  assert.deepEqual(loadSession(9999, db), { timer, prefs })
})

test('failed writes, bad readback and disabled storage do not erase the old record', () => {
  for (const setItem of [() => { throw Error('quota') }, () => {}]) {
    const db = { ...memory(), setItem }
    assert.equal(saveSession(initialState(), DEFAULT_PREFS, db), false)
    assert.ok(db.getItem(old))
  }
  const unavailable = { ...memory(), getItem() { throw Error('disabled') } }
  assert.deepEqual(loadSession(123, unavailable).timer, initialState())
})

test('bad JSON and oversized payloads fall back safely', () => {
  for (const value of ['{', 'x'.repeat(30000), 'null', '{"v":42}']) {
    const db = memory()
    db.removeItem(old)
    db.setItem(current, value)
    assert.deepEqual(loadSession(0, db).timer, initialState())
  }
  const corrupt = { v: 2, settings: { durations: { focus: -2 }, cycleLength: 0 }, timer: { status: 'paused', mode: 'focus', remainingMs: -1 } }
  assert.deepEqual(parseSession(corrupt, 0).timer, initialState())
})

test('refresh, expired recovery, pause and restore off preserve only appropriate data', () => {
  const db = memory()
  const custom = timerReducer(initialState(), { type: 'setDuration', mode: 'focus', minutes: 45 })
  const running = timerReducer(custom, { type: 'start', now: 100 })
  saveSession(running, DEFAULT_PREFS, db)
  assert.equal(loadSession(3100, db).timer.remainingMs, 45 * 60000 - 3000)
  assert.equal(loadSession(3100, db).timer.endAt, running.endAt)
  const late = loadSession(running.endAt! + 1, db).timer
  assert.equal(late.cycleDone, 1)
  assert.equal(late.completion, null)
  saveSession(late, DEFAULT_PREFS, db)
  assert.deepEqual(loadSession(running.endAt! + 999, db).timer, late)
  const paused = timerReducer(running, { type: 'pause', now: 101 })
  saveSession(paused, DEFAULT_PREFS, db)
  assert.deepEqual(loadSession(99999999, db).timer, paused)
  saveSession(paused, { ...DEFAULT_PREFS, restoreSession: false }, db)
  assert.equal(JSON.parse(db.getItem(current)!).timer, undefined)
  assert.deepEqual(loadSession(99999999, db).timer, custom)
})

test('an expired auto-start phase restores the correct deadline without replay', () => {
  const db = memory()
  const running = timerReducer({ ...initialState(), autoStart: true }, { type: 'start', now: 0 })
  saveSession(running, DEFAULT_PREFS, db)
  const { timer } = loadSession(running.endAt! + 1001, db)
  assert.equal(timer.endAt, 30 * 60000)
  assert.equal(timer.mode, 'short')
  assert.equal(timer.completion, null)
})
