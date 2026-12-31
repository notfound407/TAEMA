import { useEffect, useRef } from 'react'
import { soundEngine } from '../lib/sound'
import { showNotification } from '../lib/notify'
import type { Prefs } from '../lib/storage'
import type { Completion } from '../lib/timerReducer'

export function useCompletionAlerts(event: Completion | null, prefs: Prefs, duckVideo: () => void) {
  const { completionSound, chimeVolume, notifications } = prefs
  const handled = useRef(event)

  useEffect(() => {
    if (!completionSound) return
    const unlock = () => {
      void soundEngine.unlock()
      removeListeners()
    }
    function removeListeners() {
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
    window.addEventListener('pointerdown', unlock, { passive: true })
    window.addEventListener('keydown', unlock)
    return removeListeners
  }, [completionSound])

  useEffect(() => {
    if (!event || event === handled.current) return
    handled.current = event
    if (completionSound && chimeVolume > 0) duckVideo()
    if (completionSound) void soundEngine.complete(event.mode === 'focus', chimeVolume).catch(() => {})
    if (notifications) showNotification(event)
  }, [event, completionSound, chimeVolume, notifications, duckVideo])
}
