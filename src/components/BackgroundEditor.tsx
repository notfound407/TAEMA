import { Action, Field, Heading, Choices, Slider } from './ui/Options'
import { useState } from 'react'
import { ChevronDown, RotateCcw } from 'lucide-react'
import type { Background } from '../hooks/useBackground'
import { DEFAULT_COLOR, type Prefs } from '../lib/storage'
import { Switch } from './ui/Switch'
import { useReducedMotion } from 'framer-motion'

const palettes = [
  ['深海', '#002031'], ['松林', '#21443e'], ['米白', '#f8f2e4'],
  ['暮紫', '#252949', '#985e91'], ['潮汐', '#083c55', '#78bab6'], ['朝霞', '#e9a6ae', '#ffe2ba'],
] as const

function ColorField({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  const [draft, setDraft] = useState<string>()
  return <Field className="color-field">
    <input type="color" aria-label={label} value={value} onChange={e => change(e.target.value)} />
    <input type="text" aria-label={label + ' Hex'} value={draft ?? value.toUpperCase()} maxLength={7}
      onChange={e => {
        const hex = e.target.value
        setDraft(hex)
        if (/^#?[0-9a-f]{6}$/i.test(hex)) change('#' + hex.replace('#', '').toLowerCase())
      }}
      onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} onBlur={() => setDraft(undefined)} />
  </Field>
}

export function ColorEditor({ prefs, updatePrefs, background }: {
  prefs: Prefs
  updatePrefs: (patch: Partial<Prefs>) => void
  background: Background
}) {
  const reduced = useReducedMotion()
  const quiet = reduced || prefs.reduceMotion
  const { gradient, colorA, colorB, angle } = prefs
  const { media, player, showLocal, setShowLocal } = background
  const video = showLocal && !!media.selected
  function apply(patch: Partial<Prefs>) {
    player.suspend()
    setShowLocal(false)
    updatePrefs(patch)
  }
  return <div className="palette">
    <h2>背景色
      <Action title="恢復預設背景" aria-label="恢復預設背景"
        onClick={() => apply({ ...DEFAULT_COLOR, brightness: 100 })}><RotateCcw /></Action>
    </h2>
    <div className="color-set" role="group" aria-label="背景色預設">
      {palettes.map(([name, a, b]) => (
        <Action key={name} title={name} aria-label={name}
          aria-pressed={!video && a === colorA && (b ? gradient && b === colorB && angle === 145 : !gradient)}
          onClick={() => apply({ gradient: !!b, colorA: a, ...(b && { colorB: b, angle: 145 }) })}><i style={{ background: b ? 'linear-gradient(145deg,' + a + ',' + b + ')' : a }} /></Action>
      ))}
    </div>
    <details className="fold">
      <Heading>自訂 <ChevronDown /></Heading>
      <Choices label="背景模式" value={video ? '' : gradient ? 'gradient' : 'solid'}
        options={[{ value: 'solid', label: '純色' }, { value: 'gradient', label: '漸層' }]}
        change={mode => apply({ gradient: mode === 'gradient' })} />
      <div className="swatches">
        <ColorField label={gradient ? '起始色' : '背景顏色'} value={colorA} change={colorA => apply({ colorA })} />
        {gradient && <ColorField label="結束色" value={colorB} change={colorB => apply({ colorB })} />}
      </div>
      {gradient && <Slider label="漸層角度" unit="°" max={360} value={angle} change={angle => apply({ angle })} />}
      {gradient && <Switch label="動態波動" checked={prefs.waves} onChange={() => apply({ waves: !prefs.waves })}
        hint={quiet && prefs.waves ? '已依減少動態效果設定暫停' : '讓兩種顏色緩慢流動'} />}
    </details>
  </div>
}
