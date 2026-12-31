import { useCallback, useEffect, useRef, useState } from 'react'
import { desktop } from '../lib/desktop'

type FsDocument = Document & {
  webkitFullscreenElement?: Element | null
  webkitFullscreenEnabled?: boolean
  webkitExitFullscreen?: () => Promise<void> | void
}
type FsElement = HTMLElement & { webkitRequestFullscreen?: () => Promise<void> | void }

const doc = () => document as FsDocument
const isSupported = () => Boolean(desktop || document.fullscreenEnabled || doc().webkitFullscreenEnabled)
const current = () => document.fullscreenElement ?? doc().webkitFullscreenElement ?? null

// Prime the resize styles before the native bounds change, including F11.
export function beginWindowResize() {
  window.dispatchEvent(new Event('still-resize-start'))
}

/** Use the Tauri window on desktop and DOM fullscreen in a browser. */
export function useFullscreen() {
  const [supported] = useState(isSupported)
  const [active, setActive] = useState(() => current() !== null)

  const switchWindow = useRef<() => Promise<void>>(async () => {})

  useEffect(() => {
    const root = document.documentElement
    let disposed = false
    let timer = 0
    let frame = 0
    let revision = 0
    let known: boolean | undefined
    let switching = false
    let resized = false
    let acknowledged = false
    let queued = false
    const main = desktop

    function update(value: boolean) {
      known = value
      setActive(value)
    }
    function sync() {
      const token = ++revision
      if (!main) return update(current() !== null)
      void main.isFullscreen().then(value => {
        if (!disposed && token === revision && !switching) update(value)
      }).catch(() => {})
    }
    function cancel() {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
    }
    function finish() {
      cancel()
      const confirmed = switching && acknowledged && resized
      switching = false
      root.removeAttribute('data-resizing')
      root.removeAttribute('data-fullscreen-switch')
      window.dispatchEvent(new CustomEvent('still-resize-end', {
        detail: confirmed ? 'fullscreen' : 'resize',
      }))
      if (!confirmed) sync()
      if (queued) {
        queued = false
        void switchWindow.current()
      }
    }
    function settle() {
      // A resize can precede the IPC reply. Wait for both, then one painted
      // frame at the new bounds. A hidden window may never get a frame.
      cancel()
      timer = window.setTimeout(finish, 500)
      if (acknowledged && resized) {
        frame = requestAnimationFrame(() => { frame = requestAnimationFrame(finish) })
      }
    }
    function resize() {
      if (!root.hasAttribute('data-resizing')) root.setAttribute('data-resizing', '')
      if (switching) {
        resized = true
        settle()
      } else {
        clearTimeout(timer)
        timer = window.setTimeout(finish, 140)
      }
    }
    switchWindow.current = async () => {
      if (!main || disposed) return
      if (switching) { queued = !queued; return }
      switching = true
      acknowledged = resized = false
      const token = ++revision
      cancel()
      root.setAttribute('data-resizing', '')
      root.setAttribute('data-fullscreen-switch', '')
      settle()
      try {
        const next = !(known ?? await main.isFullscreen())
        if (disposed || token !== revision) return
        await main.setFullscreen(next)
        if (disposed || token !== revision) return
        update(next)
        acknowledged = true
        settle()
      } catch {
        if (!disposed && token === revision) { known = undefined; finish() }
      }
    }
    if (main) sync()
    window.addEventListener('still-resize-start', resize)
    window.addEventListener('resize', resize)
    if (!main) {
      document.addEventListener('fullscreenchange', sync)
      document.addEventListener('webkitfullscreenchange', sync)
    }
    return () => {
      disposed = true
      cancel()
      root.removeAttribute('data-resizing')
      root.removeAttribute('data-fullscreen-switch')
      window.removeEventListener('still-resize-start', resize)
      window.removeEventListener('resize', resize)
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])

  const toggle = useCallback(async () => {
    try {
      if (desktop) {
        await switchWindow.current()
      } else if (current()) {
        await (document.exitFullscreen?.() ?? doc().webkitExitFullscreen?.())
      } else {
        const el = document.documentElement as FsElement
        await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.())
      }
    } catch {
      // Request rejected (permissions policy, not a user gesture, …): carry on; nothing else depends on it.
    }
  }, [])

  return { supported, active, toggle }
}
