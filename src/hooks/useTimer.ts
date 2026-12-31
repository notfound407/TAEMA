import { useCallback, useEffect, useReducer, useState } from 'react'
import { loadSession, saveSession, type Prefs } from '../lib/storage'
import { timerReducer } from '../lib/timerReducer'

export function useTimer() {
  const [initial] = useState(() => loadSession(Date.now()))
  const [state, dispatch] = useReducer(timerReducer, initial.timer)
  const [prefs, setPrefs] = useState(initial.prefs)
  const updatePrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefs((current) => ({ ...current, ...patch }))
  }, [])

  useEffect(() => {
    if (state.status !== 'running') return
    const tick = () => dispatch({ type: 'tick', now: Date.now() })
    const id = window.setInterval(tick, 250)
    // Background tabs throttle timers; re-sync the moment the tab is visible again.
    // Also re-sync when the page is restored from the back/forward cache or regains focus.
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('pageshow', tick)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('pageshow', tick)
      window.removeEventListener('focus', tick)
    }
  }, [state.status])

  // Running ticks change only the displayed remainder. The deadline is sufficient to restore.
  const { mode, status, endAt, durations, cycleLength, cycleDone, nextMode, autoStart } = state
  const pausedMs = status === 'paused' ? state.remainingMs : null
  useEffect(() => {
    saveSession(state, prefs)
  }, [mode, status, endAt, durations, cycleLength, cycleDone, nextMode, autoStart, pausedMs, prefs])

  return { state, dispatch, prefs, updatePrefs }
}
