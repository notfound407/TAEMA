import { Action } from './ui/Options'
import { useContext } from 'react'
import { GlassButton } from '@/components/liquid-glass'
import { ArrowRight, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import type { Status } from '../lib/timerReducer'
import { Glass, LiquidControls } from './ui/Glass'

interface Props {
  online: boolean
  status: Status
  visible: boolean
  nextLabel: string | null
  onPrimary: () => void
  onReset: () => void
  onSkip: () => void
}

export function TimerControls({ online, status, visible, nextLabel, onPrimary, onReset, onSkip }: Props) {
  const label = { idle: '開始', running: '暫停', paused: '繼續', completed: '開始' + nextLabel }[status]
  const liquid = useContext(LiquidControls)
  const symbol = status === 'completed' ? <ArrowRight /> : status === 'running' ?
    <Pause fill="currentColor" /> : <Play fill="currentColor" />
  if (liquid && !online) {
    return <div className="actions chrome liquid-actions" role="group" aria-label="計時控制" inert={!visible}>
      <GlassButton surface="liquid" size="lg" className="w-12 !px-0" aria-label="重設" title="重設"
        disabled={status === 'idle'} onClick={onReset}><RotateCcw /></GlassButton>
      <GlassButton surface="liquid" size="lg" material="tinted" className="focus-primary bg-teal-100 text-slate-950"
        icon={symbol} iconPosition="start" onClick={onPrimary} aria-label={label}
        title={label + '（空白鍵）'}>{label}</GlassButton>
      <GlassButton surface="liquid" size="lg" className="w-12 !px-0" aria-label="跳過" title="跳過"
        onClick={onSkip}><SkipForward /></GlassButton>
    </div>
  }
  return (
    <div className="actions chrome" role="group" aria-label="計時控制" inert={!visible}>
      <Glass className="round">
        <Action aria-label="重設" title="重設" disabled={status === 'idle'} onClick={onReset}><RotateCcw /></Action>
      </Glass>
      <Glass className="start">
        <Action onClick={onPrimary} title={label + '（空白鍵）'}>
          {symbol}
          {label}
        </Action>
      </Glass>
      <Glass className="round">
        <Action aria-label="跳過" title="跳過" onClick={onSkip}><SkipForward /></Action>
      </Glass>
    </div>
  )
}
