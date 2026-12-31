export type Mode = 'focus' | 'short' | 'long'
export type Status = 'idle' | 'running' | 'paused' | 'completed'
export type Durations = Record<Mode, number> // minutes

export const MODE_LABEL: Record<Mode, string> = {
  focus: '專注',
  short: '短休息',
  long: '長休息',
}
export const DEFAULT_DURATIONS: Durations = { focus: 25, short: 5, long: 15 }
export const DURATION_LIMITS: Record<Mode, { min: number; max: number }> = {
  focus: { min: 1, max: 90 },
  short: { min: 1, max: 30 },
  long: { min: 1, max: 60 },
}
export const DEFAULT_CYCLE_LENGTH = 4
/** Focus sessions per cycle. The *number of sessions you can complete* is unlimited; this only bounds one cycle. */
export const CYCLE_LIMITS = { min: 1, max: 99 }

export const FOCUS_PRESETS = [25, 45, 50, 60, 90] as const

export interface Completion {
  mode: Mode
  nextMode: Mode
  endedAt: number
}

export interface TimerState {
  mode: Mode
  durations: Durations
  cycleLength: number
  autoStart: boolean
  status: Status
  remainingMs: number
  endAt: number | null
  /** Completed focus sessions towards the next long break. */
  cycleDone: number
  /** Only set while waiting for a manual start after completion. */
  nextMode: Mode | null
  /** A new object once per completion. Never persisted or used for cycle arithmetic. */
  completion: Completion | null
}

export type TimerAction =
  | { type: 'start' | 'resume' | 'startNext' | 'tick'; now: number }
  | { type: 'pause' | 'reset' | 'skip'; now: number; expectedEndAt?: number | null }
  | { type: 'setMode'; mode: Mode }
  | { type: 'setDuration'; mode: Mode; minutes: number }
  | { type: 'setCycleLength'; length: number; now: number }
  | { type: 'setAutoStart'; enabled: boolean; now: number }

const minutesToMs = (m: number) => m * 60_000
export const initialState = (): TimerState => ({
  mode: 'focus',
  durations: DEFAULT_DURATIONS,
  cycleLength: DEFAULT_CYCLE_LENGTH,
  autoStart: false,
  status: 'idle',
  remainingMs: minutesToMs(DEFAULT_DURATIONS.focus),
  endAt: null,
  cycleDone: 0,
  nextMode: null,
  completion: null,
})

export function nextAfterComplete(mode: Mode, cycleDone: number): Mode {
  if (mode !== 'focus') return 'focus'
  return cycleDone === 0 ? 'long' : 'short'
}

export function focusSlot(s: TimerState) {
  if (s.status === 'completed') return s.nextMode === 'long' ? s.cycleLength : Math.max(1, s.cycleDone)
  return s.cycleDone + 1
}

function idleIn(s: TimerState, mode: Mode): TimerState {
  return { ...s, mode, status: 'idle', endAt: null, nextMode: null, remainingMs: minutesToMs(s.durations[mode]) }
}

function complete(s: TimerState, endedAt: number, now: number): TimerState {
  const cycleDone = s.mode === 'focus' ? (s.cycleDone + 1) % s.cycleLength : s.cycleDone
  const nextMode = nextAfterComplete(s.mode, cycleDone)
  const completion = { mode: s.mode, nextMode, endedAt }
  const nextEnd = endedAt + minutesToMs(s.durations[nextMode])
  // Carry scheduling delay into the next phase. Never invent whole sessions during sleep.
  if (s.autoStart && now < nextEnd) {
    return {
      ...s, cycleDone, completion, mode: nextMode, status: 'running',
      endAt: nextEnd, remainingMs: nextEnd - now, nextMode: null,
    }
  }
  return { ...s, cycleDone, completion, nextMode, status: 'completed', remainingMs: 0, endAt: null }
}

export function timerReducer(s: TimerState, a: TimerAction): TimerState {
  if ('now' in a && (!Number.isSafeInteger(a.now) || a.now < 0)) return s
  if ('expectedEndAt' in a && a.expectedEndAt !== undefined && a.expectedEndAt !== s.endAt) return s
  // A click can beat the next tick after a deadline. Settle the old phase first.
  if (s.status === 'running' && s.endAt !== null && 'now' in a) {
    const remaining = s.endAt - a.now
    if (remaining <= 0) {
      const settled = complete(s, s.endAt, a.now)
      if (a.type !== 'setCycleLength' && a.type !== 'setAutoStart') return settled
      s = settled
    } else if (remaining > s.remainingMs) {
      // A backwards clock adjustment cannot extend the last sampled remainder.
      s = { ...s, endAt: a.now + s.remainingMs }
    }
  }
  switch (a.type) {
    case 'start':
      if (s.status !== 'idle') return s
      return { ...s, status: 'running', endAt: a.now + s.remainingMs }

    case 'pause':
      if (s.status !== 'running' || s.endAt === null) return s
      return { ...s, status: 'paused', endAt: null, remainingMs: Math.max(0, s.endAt - a.now) }

    case 'resume':
      if (s.status !== 'paused') return s
      return { ...s, status: 'running', endAt: a.now + s.remainingMs }

    case 'tick': {
      if (s.status !== 'running' || s.endAt === null) return s
      const remaining = s.endAt - a.now
      // Avoid re-rendering until the displayed second changes.
      if (Math.ceil(remaining / 1000) === Math.ceil(s.remainingMs / 1000)) return s
      return { ...s, remainingMs: remaining }
    }

    case 'reset':
      return idleIn(s, s.mode)

    case 'skip': {
      // Manual skips wait for a deliberate start even when auto-start is enabled.
      const next: Mode = s.mode === 'focus' ? 'short' : 'focus'
      return idleIn(s, s.nextMode ?? next)
    }

    case 'startNext': {
      if (s.status !== 'completed' || !s.nextMode) return s
      const mode = s.nextMode
      const remainingMs = minutesToMs(s.durations[mode])
      return { ...s, mode, status: 'running', nextMode: null, remainingMs, endAt: a.now + remainingMs }
    }

    case 'setMode':
      if (s.status === 'running' || s.status === 'paused') return s
      return idleIn(s, a.mode)

    case 'setDuration': {
      if (s.status !== 'idle' || !Number.isFinite(a.minutes)) return s
      const { min, max } = DURATION_LIMITS[a.mode]
      const minutes = Math.min(max, Math.max(min, Math.round(a.minutes)))
      if (minutes === s.durations[a.mode]) return s
      const durations = { ...s.durations, [a.mode]: minutes }
      return {
        ...s,
        durations,
        remainingMs: a.mode === s.mode ? minutesToMs(minutes) : s.remainingMs,
      }
    }

    case 'setAutoStart':
      return s.autoStart === a.enabled ? s : { ...s, autoStart: a.enabled }

    case 'setCycleLength': {
      if (!Number.isFinite(a.length)) return s
      const length = Math.min(CYCLE_LIMITS.max, Math.max(CYCLE_LIMITS.min, Math.round(a.length)))
      if (length === s.cycleLength) return s
      // Shortening the cycle cannot cancel a pending break or interrupt a running timer.
      return { ...s, cycleLength: length, cycleDone: Math.min(s.cycleDone, length - 1) }
    }
  }
}
