import { invoke } from '@tauri-apps/api/core'
import { useLayoutEffect, useRef, useState } from 'react'
import type { Film } from '../lib/youtube'

// Serialize native lifetime changes, including React StrictMode and rapid source switches.
let queue: Promise<void> = Promise.resolve()
function enqueue(work: () => Promise<void>) {
  const result = queue.then(work)
  queue = result.catch(() => {})
  return result
}

interface Props {
  film: Film
  fallback: () => void
  resolution: (size: string) => void
  toggleBar: () => void
}

export function NativeBili({ film, fallback, resolution, toggleBar }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)
  const { id, part, start } = film
  useLayoutEffect(() => {
    const element = host.current!
    let disposed = false
    let opened = false
    let scheduled = false
    let previous = ''
    function update() {
      if (scheduled || disposed) return
      scheduled = true
      void enqueue(async () => {
        scheduled = false
        if (disposed) return
        const rect = element.getBoundingClientRect()
        const width = Math.floor(rect.width * window.devicePixelRatio)
        const height = Math.floor(rect.height * window.devicePixelRatio)
        const key = width + 'x' + height
        if (width < 1 || height < 1 || previous === key) return
        if (opened) await invoke('bili_player', { action: 'resize', width, height })
        else await invoke('bili_player', { action: 'open', id, part: part ?? 1, start, width, height })
        opened = true
        previous = key
      }).catch(() => {
        if (disposed) return
        observer.disconnect()
        window.removeEventListener('resize', update)
        void enqueue(() => invoke('bili_player', {action: 'close'})).catch(() => {})
        setFailed(true)
      })
    }
    function onPlayer(e: Event) {
      const data = (e as CustomEvent).detail
      if (data === null) toggleBar()
      else if (Array.isArray(data) && data.length === 2 && data.every(v => Number.isInteger(v) && v > 0 && v <= 16384)) {
        resolution(data.join(' × '))
      }
    }
    const observer = new ResizeObserver(update)
    observer.observe(element)
    window.addEventListener('resize', update)
    window.addEventListener('still-bili', onPlayer)
    update()
    return () => {
      disposed = true
      observer.disconnect()
      window.removeEventListener('resize', update)
      window.removeEventListener('still-bili', onPlayer)
      void enqueue(async () => {
        if (opened) await invoke('bili_player', { action: 'close' })
      }).catch(() => {})
    }
  }, [id, part, start, resolution, toggleBar])
  return <div ref={host} className="native-bili" aria-label="Bilibili 原站播放器">
    {failed ? <div role="alert">原站播放器無法啟動
      <button onClick={fallback}>改用站外播放器</button>
    </div> : <span>正在開啟 Bilibili 原站…</span>}
  </div>
}
