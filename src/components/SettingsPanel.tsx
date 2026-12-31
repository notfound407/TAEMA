import { Action, Field, Choices, Heading, Slider } from './ui/Options'
import { QuoteEditor, ReleaseNotes, type QuoteStore } from './QuoteEditor'
import { ChevronDown, Minus, Plus, X } from 'lucide-react'
import { useState, type Dispatch } from 'react'
import { useNotifications } from '../hooks/useNotifications'
import { desktop } from '../lib/desktop'
import { soundEngine } from '../lib/sound'
import { SCALE, type Prefs } from '../lib/storage'
import {
  CYCLE_LIMITS, DURATION_LIMITS, FOCUS_PRESETS, MODE_LABEL,
  type Mode, type TimerAction, type TimerState,
} from '../lib/timerReducer'
import type { Background } from '../hooks/useBackground'
import { ColorEditor } from './BackgroundEditor'
import { PlaybackPreferences } from './VideoSettings'
import type { MusicStatus } from '../lib/music'
import type { Fullscreen } from './FullscreenToggle'
import { Glass } from './ui/Glass'
import { Switch } from './ui/Switch'

interface Props {
  state: TimerState
  dispatch: Dispatch<TimerAction>
  prefs: Prefs
  updatePrefs: (patch: Partial<Prefs>) => void
  fullscreen: Fullscreen
  local?: LocalOptions
  editTime?: boolean
  close: () => void
}

interface LocalOptions {
  musicStatus: MusicStatus
  library: QuoteStore
  preview: () => void
  glassHint?: string
  advancedGlass: boolean
  setAdvancedGlass: (enabled: boolean) => void
  background: Background
}

function DurationField({ mode, state, dispatch, editTime }: Pick<Props, 'state' | 'dispatch' | 'editTime'> & { mode: Mode }) {
  const [draft, setDraft] = useState<string | null>(null)
  const { min, max } = DURATION_LIMITS[mode]
  const minutes = state.durations[mode]
  const locked = state.status !== 'idle'
  const change = (value: number) => dispatch({ type: 'setDuration', mode, minutes: value })
  return (
    <div className="setting">
      <label htmlFor={mode}>{MODE_LABEL[mode]}</label>
      <Field className="stepper">
        <Action aria-label={`縮短${MODE_LABEL[mode]}時間`}
          disabled={locked || minutes <= min} onClick={() => change(minutes - 1)}><Minus /></Action>
        <input id={mode} type="number" min={min} max={max} step={1} disabled={locked}
          autoFocus={editTime && state.mode === mode}
          aria-label={MODE_LABEL[mode] + ' 分鐘'} value={draft ?? minutes}
          onFocus={e => e.currentTarget.select()}
          onChange={e => {
            setDraft(e.currentTarget.value)
            if (Number.isFinite(e.currentTarget.valueAsNumber)) change(e.currentTarget.valueAsNumber)
          }}
          onBlur={() => setDraft(null)}
          onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} />
        <Action aria-label={`延長${MODE_LABEL[mode]}時間`}
          disabled={locked || minutes >= max} onClick={() => change(minutes + 1)}><Plus /></Action>
      </Field>
    </div>
  )
}

function Appearance({ glassHint, prefs, updatePrefs, advancedGlass, setAdvancedGlass, background }:
  Pick<Props, 'prefs' | 'updatePrefs'> & LocalOptions) {
  return <>
    <section aria-label="背景">
      <ColorEditor prefs={prefs} updatePrefs={updatePrefs} background={background} />
      <Slider label="亮度" value={prefs.brightness} change={brightness => updatePrefs({ brightness })} />
    </section>
    <section aria-label="外觀">
      <h2>外觀</h2>
      <Slider label="玻璃強度" value={prefs.glassStrength} change={glassStrength => updatePrefs({ glassStrength })} />
      <Slider label="計時器大小" {...SCALE} value={prefs.timerScale} change={timerScale => updatePrefs({ timerScale })} />
      <Switch checked={prefs.autoHide} onChange={() => updatePrefs({ autoHide: !prefs.autoHide })}
        label="自動隱藏控制項" hint="停止操作 3 秒後隱藏" />
      <Switch checked={prefs.reduceMotion} onChange={() => updatePrefs({ reduceMotion: !prefs.reduceMotion })}
        label="減少動態效果" />
      <h2 className="material-title">玻璃材質</h2>
      <div className="material-choice">
        <Choices label="玻璃材質" value={advancedGlass ? 'liquid' : 'blur'}
          change={value => setAdvancedGlass(value === 'liquid')}
          options={[{ value: 'blur', label: '高斯模糊' }, { value: 'liquid', label: 'WebGL2 Liquid Glass' }]} />
      </div>
      {(prefs.reduceMotion || !prefs.glassStrength || glassHint) && <small>
        {prefs.reduceMotion || !prefs.glassStrength ? '目前依動態或玻璃強度設定暫停' : glassHint}
      </small>}
    </section>
  </>
}

export function SettingsPanel({ state, dispatch, prefs, updatePrefs, fullscreen, local, editTime, close }: Props) {
  const { autoStart, cycleLength, durations, status } = state
  const [tab, setTab] = useState('計時')
  const alerts = useNotifications(prefs.notifications, notifications => updatePrefs({ notifications }))
  const changeCycle = (length: number) => dispatch({ type: 'setCycleLength', length, now: Date.now() })
  function toggleSound() {
    if (!prefs.completionSound) void soundEngine.unlock()
    updatePrefs({ completionSound: !prefs.completionSound })
  }
  return (
    <Glass className="panel" radius={30}>
      <div className="panel-title">
        設定
        <Action aria-label="關閉設定" autoFocus={!editTime} onClick={close}><X /></Action>
      </div>
      <nav className="option-nav">
        <Choices label="設定分類" options={['計時', '畫面', '播放與通知'].map(value => ({ value, label: value }))}
          value={tab} change={setTab} />
      </nav>
      <div className="panel-scroll" key={tab}>
        {tab === '計時' && <section aria-label="計時器">
          <h2>專注時長 <small>{status === 'idle' ? '分鐘' : '重設後即可調整時長'}</small></h2>
          {!local && <Choices label="計時模式" value={state.mode} disabled={status === 'running' || status === 'paused'}
            options={(['focus', 'short', 'long'] as const).map(value => ({ value, label: MODE_LABEL[value] }))}
            change={value => dispatch({ type: 'setMode', mode: value as Mode })} />}
          <Choices label="專注時長" value={String(durations.focus)} disabled={status !== 'idle'}
            options={FOCUS_PRESETS.map(n => ({ value: String(n), label: String(n) }))}
            change={value => dispatch({ type: 'setDuration', mode: 'focus', minutes: Number(value) })} />
          <details className="fold" open={!!editTime}>
            <Heading>自訂時長 <small>{durations.focus} / {durations.short} / {durations.long} 分鐘</small><ChevronDown /></Heading>
            {(['focus', 'short', 'long'] as const).map(mode => (
              <DurationField key={mode} mode={mode} state={state} dispatch={dispatch} editTime={editTime} />
            ))}
            <div className="setting">
              <span>長休息間隔<small>每輪需完成的專注次數</small></span>
              <Field className="stepper">
                <Action aria-label="減少每輪專注次數" disabled={cycleLength <= CYCLE_LIMITS.min}
                  onClick={() => changeCycle(cycleLength - 1)}><Minus /></Action>
                <output aria-label="每輪專注次數">{cycleLength}</output>
                <Action aria-label="增加每輪專注次數" disabled={cycleLength >= CYCLE_LIMITS.max}
                  onClick={() => changeCycle(cycleLength + 1)}><Plus /></Action>
              </Field>
            </div>
          </details>
          <Switch checked={autoStart} onChange={() => dispatch({ type: 'setAutoStart', enabled: !autoStart, now: Date.now() })}
            label="自動開始下一階段" />
          <details className="fold">
            <Heading>進階計時 <ChevronDown /></Heading>
            <Switch checked={prefs.restoreSession} onChange={() => updatePrefs({ restoreSession: !prefs.restoreSession })}
              label="恢復計時進度" hint="重新開啟時保留倒數與輪次" />
          </details>
        </section>}
        {tab === '播放與通知' && <>
          {desktop && local && <section>
            <h2>Apple Music · 網易雲音樂</h2>
            <Switch label="首頁顯示正在播放" checked={prefs.showMusic}
              onChange={() => updatePrefs({ showMusic: !prefs.showMusic })}
              hint={!prefs.showMusic ? '已停止讀取系統媒體' : {
                waiting: '等待播放器提供歌曲資訊',
                metadata: '已比對網易雲本機曲目，顯示總時長，封面由網易雲提供',
                caption: '已從網易雲音樂視窗讀取歌名與歌手，暫無系統播放控制',
                connected: '已連接 Windows 系統媒體',
                denied: 'Windows 拒絕媒體存取（0x80070005）',
                ipc: '應用程式未授權主視窗讀取媒體',
                runtime: 'Windows 媒體元件初始化失敗',
                unavailable: '目前無法讀取 Windows 系統媒體',
              }[local.musicStatus]} />
          </section>}
          {local && <PlaybackPreferences background={local.background} />}
          <section aria-label="音效與通知">
            <h2>音效與通知</h2>
            <Switch checked={prefs.completionSound} onChange={toggleSound} label="計時結束提示音" />
            <Slider label="提示音量" value={prefs.chimeVolume} change={chimeVolume => updatePrefs({ chimeVolume })} />
            <Switch checked={alerts.on} onChange={alerts.toggle} disabled={alerts.disabled}
              label="計時結束通知" hint={alerts.hint} />
          </section>
        </>}
        {tab === '畫面' && <>
          {local && <Appearance {...local} prefs={prefs} updatePrefs={updatePrefs} />}

          {local && <section aria-label="啟動畫面">
            <h2>啟動畫面 <Action className="splash-preview" onClick={local.preview}>預覽</Action></h2>
            <Switch label="啟動時顯示櫻花" checked={prefs.splash} onChange={() => updatePrefs({ splash: !prefs.splash })} />
            <Choices label="櫻花配色" value={prefs.lightSplash ? 'day' : 'night'}
              options={[{ value: 'night', label: '深色 · 月夜' }, { value: 'day', label: '淺色 · 春曉' }]}
              change={value => updatePrefs({ lightSplash: value === 'day' })} />
          </section>}
          <section aria-label="一般">
            <h2>一般</h2>
            {desktop && <>
              <Switch checked={prefs.alwaysOnTop} onChange={() => updatePrefs({ alwaysOnTop: !prefs.alwaysOnTop })}
                label="視窗置頂" />
              <Switch checked={prefs.minimizeToTray} onChange={() => updatePrefs({ minimizeToTray: !prefs.minimizeToTray })}
                label="最小化至系統匣" hint="點選系統匣圖示即可還原視窗" />
            </>}
            {fullscreen.supported && <Switch checked={fullscreen.active} onChange={fullscreen.toggle} label="全螢幕" />}
          </section>
          {local && <QuoteEditor store={local.library} />}
        </>}
        <ReleaseNotes />
      </div>
    </Glass>
  )
}
