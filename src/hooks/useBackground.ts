import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { LocalVideo } from '../lib/localVideo'
import type { Mode } from '../lib/timerReducer'

export function useBackground(mode: Mode, quiet: boolean, online: boolean) {
  const [player] = useState(() => new LocalVideo())
  const [showLocal, setShowLocal] = useState(true)
  const host = useRef<HTMLDivElement>(null)
  const media = useSyncExternalStore(player.subscribe, player.snapshot)

  useEffect(() => {
    if (!host.current) return
    player.connect(host.current)
    const save = () => { if (document.hidden) player.checkpoint() }
    window.addEventListener('pagehide', player.checkpoint)
    document.addEventListener('visibilitychange', save)
    return () => {
      window.removeEventListener('pagehide', player.checkpoint)
      document.removeEventListener('visibilitychange', save)
      player.disconnect()
    }
  }, [player])
  useEffect(() => { player.quiet = quiet }, [player, quiet])
  useEffect(() => {
    if (online) player.suspend()
    else player.setScene(mode === 'focus' ? 'focus' : 'rest')
  }, [player, mode, online])

  return { host, player, media, showLocal, setShowLocal }
}

export type Background = ReturnType<typeof useBackground>
