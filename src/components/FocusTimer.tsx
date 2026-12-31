import { memo, useLayoutEffect, useRef } from 'react'
import { formatTime } from '../lib/format'
import { focusSlot, MODE_LABEL, type TimerState } from '../lib/timerReducer'

const WATERMARK = { focus: '專注', short: '小憩', long: '休息' }
const STATUS = { idle: '就緒', running: '計時中', paused: '已暫停', completed: '已完成' }

interface Props {
  quiet: boolean
  state: TimerState
  visible: boolean
  controls: boolean
  edit: () => void
}

// Only a digit that changed re-renders. The outgoing glyph is a pseudo-element
// so the timer always exposes exactly one current value to assistive tools.
const Digit = memo(function Digit({ value, still }: { value: string; still: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  const previous = useRef(value)
  useLayoutEffect(() => {
    const node = ref.current!
    const old = previous.current
    previous.current = value
    if (still || old === value || document.hidden || !node.animate) return
    node.dataset.previous = old
    const motion = node.animate([{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }],
      { duration: 330, easing: 'cubic-bezier(.2,.75,.28,1)' })
    return () => motion.cancel()
  }, [value, still])
  return <span className="digit-window"><span ref={ref}>{value}</span></span>
})

export function FocusTimer({ quiet, state, visible, controls, edit }: Props) {
  const { mode, status, cycleLength, remainingMs } = state
  const time = formatTime(remainingMs)
  const position = focusSlot(state)
  const description = MODE_LABEL[mode] + ' · ' + STATUS[status]
  return (
    <section className="readout" aria-label="計時器" aria-hidden={!visible} inert={!visible}>
      <div className="clock-face">
        <div className="letters" aria-hidden="true">{WATERMARK[mode]}</div>
        <div className="time" role="timer" aria-label={'剩餘 ' + time}>{Array.from(time, (digit, i) =>
          digit === ':' ? <span key="colon">:</span> :
            <Digit key={time.length - i} value={digit} still={quiet || !visible} />)}</div>
        {status === 'idle' && controls && (
          <button className="edit-time" onClick={edit} aria-label="調整時長"
            aria-haspopup="dialog" aria-controls="settings" title="調整時長" />
        )}
      </div>
      <div className="cycle">
        <span role="status" className={controls && status !== 'paused' && status !== 'completed' ? 'sr-only' : 'phase'}>
          {description}
        </span>
        {mode === 'focus' && (
          <span className="rounds" aria-label={`第 ${position} 次，共 ${cycleLength} 次`}>
            {cycleLength <= 8 ? Array.from({ length: cycleLength }, (_, i) => (
              <i key={i} className={i + 1 === position ? 'current' : i < position ? 'done' : ''} />
            )) : `${position} / ${cycleLength}`}
          </span>
        )}
      </div>
    </section>
  )
}
