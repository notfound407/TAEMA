import { useContext, useId, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { ChevronDown, Check } from 'lucide-react'
import { GlassCounter, GlassLayer, GlassTabs } from '../liquid-glass'
import { RangeSlider } from '../liquid-glass/controls/RangeSlider'
import { LiquidControls } from './Glass'

export function Action({ children, className = '', ...props }: ComponentProps<'button'>) {
  return <button {...props} className={'option-action ' + className}>{children}</button>
}

export function Field({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={'option-field ' + className}>{children}</div>
}

export function Heading({ children }: { children: ReactNode }) {
  return <summary>{children}</summary>
}

type Option = { value: string; label: string }

export function Choices({ label, options, value, change, disabled }: {
  label: string; options: Option[]; value: string; change: (value: string) => void; disabled?: boolean
}) {
  const glass = useContext(LiquidControls)
  const index = options.findIndex(o => o.value === value)
  return <div className="choice-row" inert={disabled} aria-disabled={!!disabled}>
    {glass ? <GlassTabs surface="liquid" options={options} aria-label={label} value={index < 0 ? null : value}
      className="focus-modes w-full" highlightClassName="bg-white/25" onValueChange={change} /> :
      <div className="soft-track" role="group" aria-label={label}>
        {index >= 0 && <i style={{ width: 100 / options.length + '%', transform: 'translateX(' + index * 100 + '%)' }} />}
        {options.map(o => <button key={o.value} aria-pressed={value === o.value}
          onClick={() => change(o.value)}>{o.label}</button>)}
      </div>}
  </div>
}

export function Picker({ label, options, value, change, children, disabled }: {
  label: string; options: Option[]; value: string; change: (value: string) => void; children?: ReactNode; disabled?: boolean
}) {
  const id = useId()
  const glass = useContext(LiquidControls)
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const popup = useRef<HTMLDivElement>(null)
  return <>
    <Action type="button" ref={trigger} disabled={disabled} className="picker" popoverTarget={id}
      aria-label={label} title={label}>
      <span>{children ?? options.find(o => o.value === value)?.label}</span><ChevronDown />
    </Action>
    <div id={id} ref={popup} popover="auto" className="pick-list" role="group" aria-label={label + '選項'}
      onToggle={e => {
        setOpen(e.newState === 'open')
        if (e.newState === 'open') {
          const current = e.currentTarget.querySelector<HTMLButtonElement>('[aria-pressed=true]')
          const target = current ?? e.currentTarget.querySelector('button')
          target?.focus({ preventScroll: true })
          target?.scrollIntoView({ block: 'nearest' })
        }
      }}
      onBeforeToggle={e => {
        if (e.newState !== 'open') return
        const r = trigger.current!.getBoundingClientRect()
        const below = innerHeight - r.bottom > r.top
        Object.assign(e.currentTarget.style, {
          left: Math.max(8, Math.min(r.left + r.width / 2 - 96, innerWidth - 200)) + 'px',
          top: below ? r.bottom + 7 + 'px' : 'auto', bottom: below ? 'auto' : innerHeight - r.top + 7 + 'px',
          maxHeight: Math.max(90, (below ? innerHeight - r.bottom : r.top) - 18) + 'px',
        })
      }}
      onKeyDown={e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); popup.current?.hidePopover(); trigger.current?.focus() }
        if (!['ArrowUp','ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const items = Array.from(e.currentTarget.querySelectorAll('button'))
        const i = items.indexOf(document.activeElement as HTMLButtonElement)
        items[(i + (e.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length]?.focus()
      }}>
      {open && glass && <div className="menu-lens" data-glass-host="" aria-hidden="true">
        <GlassLayer surface="liquid" tint={.18} blur={6} pull={false} swell={false} />
      </div>}
      {options.map(o => <Action key={o.value} className="pick-item" type="button" aria-pressed={o.value === value}
        onClick={() => { popup.current?.hidePopover(); trigger.current?.focus(); change(o.value) }}>
        <span>{o.label}</span>{o.value === value && <Check />}
      </Action>)}
    </div>
  </>
}

export function Slider({ label, value, min = 0, max = 100, change, unit = '%', compact = false }: {
  label: string; value: number; min?: number; max?: number; change: (value: number) => void; unit?: string; compact?: boolean
}) {
  const glass = useContext(LiquidControls)
  return <div className="option-slider">
    {!compact && <div className="slider-title">{label}<output><GlassCounter follow value={value} />{unit}</output></div>}
    {glass ? <div className="liquid-slider"><RangeSlider value={value} onChange={change} min={min} max={max}
      label={label} showValue={false} size="sm" theme="dark" color="#86dece" startIcon="none" endIcon="none" /></div> :
      <input aria-label={label} type="range" min={min} max={max} step={1} value={value}
        aria-valuetext={value + unit} onChange={e => change(e.currentTarget.valueAsNumber)} />}
  </div>
}
