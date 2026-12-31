import { useContext } from 'react'
import { GlassTabs } from '@/components/liquid-glass'
import { MODE_LABEL, type Mode } from '../lib/timerReducer'
import { Glass, LiquidControls } from './ui/Glass'

const MODES: Mode[] = ['focus', 'short', 'long']

const options = MODES.map(value => ({ value, label: MODE_LABEL[value] }))

interface Props {
  mode: Mode
  visible: boolean
  locked: boolean
  onMode: (mode: Mode) => void
}

export function SessionModes({ mode, visible, locked, onMode }: Props) {
  if (useContext(LiquidControls)) {
    return <nav className="selector chrome" aria-label="計時模式" inert={!visible}>
      <div inert={locked} aria-disabled={locked} className="mode-track">
        <GlassTabs aria-label="計時模式" options={options} value={mode} size="lg" surface="liquid"
          className="focus-modes w-full" highlightClassName="bg-white/25"
          onValueChange={value => { if (!locked) onMode(value) }} />
      </div>
    </nav>
  }
  return (
    <nav className="selector chrome" aria-label="計時模式" inert={!visible}>
      <Glass className="segmented">
        <span className="thumb" style={{ transform: `translateX(${MODES.indexOf(mode) * 100}%)` }} />
        {MODES.map(value => (
          <button key={value} aria-pressed={value === mode} disabled={locked}
            onClick={() => onMode(value)}>{MODE_LABEL[value]}</button>
        ))}
      </Glass>
    </nav>
  )
}
