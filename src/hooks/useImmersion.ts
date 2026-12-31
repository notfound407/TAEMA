import { useCallback, useEffect, useRef, useState } from 'react'
import { nextLevel, visibility, type Level } from '../lib/immersion'

export function useImmersion(autoHide: boolean, panel: boolean, primary: () => void, fullscreen: () => void, muteVideo: () => void, fullscreenActive: boolean) {
  const [level, setLevel] = useState<Level>('Standard')
  const [idle, setIdle] = useState(false)

  const timeout = useRef<number | undefined>(undefined)
  const enabled = autoHide && !panel && level === 'Standard'
  const wake = useCallback(() => {
    setIdle(false)
    clearTimeout(timeout.current)
    if (enabled) timeout.current = window.setTimeout(() => {
      if (!document.querySelector('.pick-list:popover-open')) setIdle(true)
    }, 3000)
  }, [enabled])

  useEffect(() => {
    wake()
    if (!enabled) return
    const events = ['pointermove', 'pointerdown', 'focus', 'wheel'] as const
    for (const event of events) window.addEventListener(event, wake, { passive: true })
    return () => {
      clearTimeout(timeout.current)
      for (const event of events) window.removeEventListener(event, wake)
    }
  }, [enabled, wake])

  useEffect(() => {
    if (panel) return
    function keyDown(e: KeyboardEvent) {
      // Wake and dispatch together so the first key after hiding is never dropped.
      wake()
      if (document.querySelector('.pick-list:popover-open')) return
      if (e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey) return
      const target = e.target instanceof HTMLElement ? e.target : null
      if (target?.isContentEditable || target?.closest('input, textarea, select')) return
      const key = e.key.toLowerCase()
      if (key === ' ' && target?.closest('button, a, [role="radio"], [role="switch"]')) return
      if (key === ' ' || key === 'f11') e.preventDefault()
      if (e.repeat) return
      if (key === ' ') primary()
      if (key === 'h') setLevel(nextLevel)
      if (key === 'f11') fullscreen()
      if (key === 'm') muteVideo()
      if (key === 'escape') {
        if (level !== 'Standard') setLevel('Standard')
        else if (fullscreenActive) fullscreen()
      }
      if (key === 'tab' && (idle || level !== 'Standard')) {
        e.preventDefault()
        setLevel('Standard')
        requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-haspopup="dialog"]')?.focus())
      }
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [primary, fullscreen, fullscreenActive, muteVideo, panel, level, idle, wake])

  return { level, setLevel, ...visibility(level, idle, panel) }
}
