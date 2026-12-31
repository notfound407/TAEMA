import { Copy, Minus, Square, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { desktop } from '../lib/desktop'
import { beginWindowResize } from '../hooks/useFullscreen'
import { minimizeWindow } from '../lib/windowActions'

export function WindowControls({ tray, fullscreen }: { tray: boolean; fullscreen: boolean }) {
  const [maximized, setMaximized] = useState(false)
  const [error, setError] = useState(false)
  const main = desktop
  useEffect(() => {
    if (!main) return
    let active = true
    const sync = (event?: Event) => {
      if (event instanceof CustomEvent && event.detail === 'fullscreen') return
      main.isMaximized().then(value => { if (active) setMaximized(value) }).catch(() => {})
    }
    sync()
    window.addEventListener('still-resize-end', sync)
    return () => {
      active = false
      window.removeEventListener('still-resize-end', sync)
    }
  }, [main])
  if (!main || fullscreen) return null
  const minimize = tray ? '最小化至系統匣' : '最小化'
  const maximize = maximized ? '還原視窗' : '最大化'
  const run = (job: Promise<void>) => {
    setError(false)
    void job.catch(() => setError(true))
  }
  return <div className="window-controls" role="group" aria-label="視窗控制">
    <button title={minimize} aria-label={minimize} onClick={() => run(minimizeWindow(main, tray))}><Minus /></button>
    <button title={maximize} aria-label={maximize} onClick={() => { beginWindowResize(); run(main.toggleMaximize()) }}>
      {maximized ? <Copy /> : <Square />}
    </button>
    <button title="結束程式" aria-label="結束程式" onClick={() => run(main.close())}><X /></button>
    {error && <span role="alert">無法操作視窗</span>}
  </div>
}
