import { sounds, type Ambience } from './ambience'
import {
  CYCLE_LIMITS, DURATION_LIMITS, initialState, nextAfterComplete, timerReducer,
  type Mode, type TimerState,
} from './timerReducer'

const KEY = 'still-focus:v2'
const LEGACY = 'still-focus:v1'
const MAX_LENGTH = 20_000
const MODES: Mode[] = ['focus', 'short', 'long']
type LocalStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Session = { timer: TimerState; prefs: Prefs }
type Json = Record<string, unknown>
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)
const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max

export const SCALE = { min: 80, max: 115 } as const

export const DEFAULT_COLOR = { gradient: false, waves: false, colorA: '#002031', colorB: '#60486e', angle: 145 }
export type Palette = typeof DEFAULT_COLOR

function hex(value: unknown, fallback: string) {
  return typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value) ? value : fallback
}

export interface Prefs extends Palette {
  autoHide: boolean
  reduceMotion: boolean
  glassStrength: number
  timerScale: number
  brightness: number
  advancedGlass: boolean
  showMusic: boolean
  splash: boolean
  lightSplash: boolean
  compactTimer: boolean
  completionSound: boolean
  chimeVolume: number
  ambience: Ambience
  ambienceVolume: number
  notifications: boolean
  restoreSession: boolean
  alwaysOnTop: boolean
  minimizeToTray: boolean
}

export const DEFAULT_PREFS: Prefs = {
  ambience: 'fire', ambienceVolume: 35,
  ...DEFAULT_COLOR, autoHide: true, reduceMotion: false, glassStrength: 50, timerScale: 100, brightness: 100,
  alwaysOnTop: false, minimizeToTray: false,
  advancedGlass: true,
  showMusic: true,
  splash: true, lightSplash: false,
  compactTimer: false, completionSound: false, chimeVolume: 60, notifications: false, restoreSession: true,
}

function parsePrefs(value: unknown, legacy: boolean): Prefs {
  const p = isObj(value) ? value : {}
  return {
    gradient: p.gradient === true,
    waves: p.waves === true,
    colorA: hex(p.colorA, DEFAULT_COLOR.colorA),
    colorB: hex(p.colorB, DEFAULT_COLOR.colorB),
    angle: isInt(p.angle, 0, 360) ? p.angle : DEFAULT_COLOR.angle,
    autoHide: p.autoHide !== false,
    reduceMotion: p.reduceMotion === true,
    glassStrength: isInt(p.glassStrength, 0, 100) ? p.glassStrength : DEFAULT_PREFS.glassStrength,
    timerScale: isInt(p.timerScale, SCALE.min, SCALE.max) ? p.timerScale : DEFAULT_PREFS.timerScale,
    brightness: isInt(p.brightness, 0, 100) ? p.brightness : DEFAULT_PREFS.brightness,
    advancedGlass: p.advancedGlass !== false,
    showMusic: p.showMusic !== false,
    splash: p.splash !== false, lightSplash: p.lightSplash === true,
    compactTimer: p.compactTimer === true,
    completionSound: p.completionSound === true,
    ambience: sounds.find(sound => sound === p.ambience) ?? DEFAULT_PREFS.ambience,
    ambienceVolume: isInt(p.ambienceVolume, 0, 100) ? p.ambienceVolume : DEFAULT_PREFS.ambienceVolume,
    chimeVolume: isInt(p.chimeVolume, 0, 100) ? p.chimeVolume : DEFAULT_PREFS.chimeVolume,
    notifications: legacy ? p.notifications === 'on' : p.notifications === true,
    restoreSession: p.restoreSession !== false,
    alwaysOnTop: p.alwaysOnTop === true,
    minimizeToTray: p.minimizeToTray === true,
  }
}

/** Accept only known fields. V1 stored timer settings alongside the old lifetime counters. */
export function parseSession(value: unknown, now: number): Session {
  const timer = initialState()
  if (!isObj(value) || (value.v !== 1 && value.v !== 2)) return { timer, prefs: DEFAULT_PREFS }
  const legacy = value.v === 1
  const prefs = parsePrefs(value.prefs, legacy)
  const raw = isObj(value.timer) ? value.timer : {}
  const settings = legacy ? raw : value.settings
  if (!isObj(settings) || !isObj(settings.durations)) return { timer, prefs }
  const durations = { ...timer.durations }
  for (const mode of MODES) {
    const n = settings.durations[mode]
    const { min, max } = DURATION_LIMITS[mode]
    if (!isInt(n, min, max)) return { timer, prefs }
    durations[mode] = n
  }
  timer.durations = durations
  timer.remainingMs = durations.focus * 60_000
  timer.autoStart = !legacy && settings.autoStart === true
  if (isInt(settings.cycleLength, CYCLE_LIMITS.min, CYCLE_LIMITS.max)) timer.cycleLength = settings.cycleLength
  if (!prefs.restoreSession || !MODES.includes(raw.mode as Mode)) return { timer, prefs }

  timer.mode = raw.mode as Mode
  const full = durations[timer.mode] * 60_000
  timer.remainingMs = full
  if (legacy && isInt(raw.sessions, 0, 10_000_000)) timer.cycleDone = raw.sessions % timer.cycleLength
  if (!legacy && isInt(raw.cycleDone, 0, timer.cycleLength - 1)) timer.cycleDone = raw.cycleDone

  if (raw.status === 'paused' && isInt(raw.remainingMs, 1, full)) {
    timer.status = 'paused'
    timer.remainingMs = raw.remainingMs
  } else if (raw.status === 'running' && isInt(raw.endAt, 1, 1e15) && raw.endAt - now <= full) {
    // The reducer owns deadline and auto-start rules. Cold recovery is always silent.
    const resumed = timerReducer(
      { ...timer, status: 'running', endAt: raw.endAt, remainingMs: Math.max(1, raw.endAt - now) },
      { type: 'tick', now },
    )
    return { timer: { ...resumed, completion: null }, prefs }
  } else if (raw.status === 'completed') {
    const next = legacy ? nextAfterComplete(timer.mode, timer.cycleDone) : raw.nextMode
    const valid = timer.mode === 'focus' ? next === 'short' || next === 'long' : next === 'focus'
    if (valid) {
      timer.status = 'completed'
      timer.remainingMs = 0
      timer.nextMode = next as Mode
    }
  }
  return { timer, prefs }
}

function read(db: LocalStore, key: string, version: number) {
  try {
    const raw = db.getItem(key)
    if (!raw || raw.length > MAX_LENGTH) return null
    const value: unknown = JSON.parse(raw)
    return isObj(value) && value.v === version ? value : null
  } catch {
    return null
  }
}

export function loadSession(now: number, store?: LocalStore): Session {
  try {
    const db = store ?? window.localStorage
    return parseSession(read(db, KEY, 2) ?? read(db, LEGACY, 1), now)
  } catch {
    return { timer: initialState(), prefs: DEFAULT_PREFS }
  }
}

/** Validate the new record before dropping the old one. Never serialize the full in-memory state. */
export function saveSession(s: TimerState, prefs: Prefs, store?: LocalStore): boolean {
  const settings = { durations: s.durations, cycleLength: s.cycleLength, autoStart: s.autoStart }
  const timer = prefs.restoreSession ? {
    mode: s.mode, cycleDone: s.cycleDone, status: s.status,
    endAt: s.status === 'running' ? s.endAt : undefined,
    remainingMs: s.status === 'paused' ? s.remainingMs : undefined,
    nextMode: s.status === 'completed' ? s.nextMode : undefined,
  } : undefined
  try {
    const db = store ?? window.localStorage
    const data = JSON.stringify({ v: 2, settings, prefs: parsePrefs(prefs, false), timer })
    db.setItem(KEY, data)
    if (db.getItem(KEY) !== data) return false
    if (db.getItem(LEGACY) !== null) db.removeItem(LEGACY)
    return true
  } catch {
    return false
  }
}
