import { useContext } from 'react'
import { Switch as GlassSwitch } from '@/components/liquid-glass/controls/Switch'
import { LiquidControls } from './Glass'

interface Props {
  checked: boolean
  onChange: () => void
  label: string
  hint?: string
  disabled?: boolean
}

export function Switch({ checked, onChange, label, hint, disabled }: Props) {
  if (useContext(LiquidControls)) {
    return <div className="liquid-switch">
      <GlassSwitch checked={checked} onChange={onChange} label={label} description={hint}
        labelSide="left" disabled={disabled} size="sm" theme="dark" color="#379986" />
    </div>
  }
  return (
    <button className="toggle" type="button" role="switch" disabled={disabled}
      aria-label={label} aria-checked={checked} onClick={onChange}>
      <span>{label}{hint && <small>{hint}</small>}</span>
      <i aria-hidden="true" />
    </button>
  )
}
