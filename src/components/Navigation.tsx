import { Action, Picker } from './ui/Options'
import { FOCUS_PRESETS } from '../lib/timerReducer'
import { LEVELS, type Level } from '../lib/immersion'
import { Aperture, Minimize2, Maximize2 } from 'lucide-react'
import { SlidersHorizontal } from 'lucide-react'
import { WindowControls } from './WindowControls'
import { Glass } from './ui/Glass'
import { FullscreenToggle, type Fullscreen } from './FullscreenToggle'

interface Props {
  children?: React.ReactNode
  level: Level
  selectLevel: (level: Level) => void
  compact: boolean
  shrink: () => void
  minutes: number
  locked: boolean
  preset: (value: number) => void
  tray: boolean
  visible: boolean
  open: boolean
  show: () => void
  fullscreen: Fullscreen
}

export function Navigation({ children, level, selectLevel, compact, shrink, minutes, locked, preset, tray, visible, open, show, fullscreen }: Props) {
  return (
    <header data-fullscreen={fullscreen.active} data-tauri-drag-region="" className="chrome" inert={!visible}>
      <span data-tauri-drag-region="" className="brand">STILL <span data-tauri-drag-region="">/</span> FOCUS</span>
      {children}
      <div className="nav-tools">
        <Glass className="utilities">
          <Picker label="專注時長" disabled={locked} value={String(minutes)} change={n => preset(Number(n))}
            options={FOCUS_PRESETS.map(n => ({ value: String(n), label: n + ' 分鐘' }))}>{minutes}′</Picker>
          <Picker label="沉浸模式" value={level} change={v => selectLevel(v as Level)}
            options={LEVELS.map(value => ({ value, label: { Standard: '標準', Focus: '專注', Ambient: '純背景' }[value] }))}>
            <Aperture />
          </Picker>
          <Action aria-label="縮小計時器" aria-pressed={compact} title={compact ? '放大計時器' : '縮小計時器'} onClick={shrink}>
            {compact ? <Maximize2 /> : <Minimize2 />}
          </Action>
          <Action aria-label="設定" aria-controls="settings" aria-haspopup="dialog"
            title="設定" aria-expanded={open} onClick={show}>
            <SlidersHorizontal />
          </Action>
          <FullscreenToggle fullscreen={fullscreen} />
        </Glass>
        <WindowControls fullscreen={fullscreen.active} tray={tray} />
      </div>
    </header>
  )
}
