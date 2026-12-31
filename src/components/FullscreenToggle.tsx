import { Action } from './ui/Options'
import { Maximize, Minimize } from 'lucide-react'
import type { useFullscreen } from '../hooks/useFullscreen'

export type Fullscreen = ReturnType<typeof useFullscreen>

export function FullscreenToggle({ fullscreen }: { fullscreen: Fullscreen }) {
  const { supported, active, toggle } = fullscreen
  if (!supported) return null
  const label = active ? '離開全螢幕' : '進入全螢幕'
  return (
    <Action onClick={toggle} aria-pressed={active} aria-label={label} title={label + ' (F11)'}>
      {active ? <Minimize /> : <Maximize />}
    </Action>
  )
}
