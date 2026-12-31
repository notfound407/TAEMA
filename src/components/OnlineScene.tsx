import { AmbientPanel, type AmbientSound } from './AmbientDock'
import { Action, Picker } from './ui/Options'
import { VideoPanel } from './VideoSettings'
import { closePanel } from './ui/closePanel'
import { ArrowLeft, Headphones, ExternalLink, Film as FilmIcon, PanelBottomClose, RefreshCw, Settings2 } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { NativeBili } from './NativeBili'
import type { useTimer } from '../hooks/useTimer'
import { desktop } from '../lib/desktop'
import { formatTime } from '../lib/format'
import { focusSlot, MODE_LABEL } from '../lib/timerReducer'
import { useFavorites } from '../hooks/useFavorites'
import { embedUrl, watchUrl, type Film } from '../lib/youtube'
import { FullscreenToggle, type Fullscreen } from './FullscreenToggle'
import { WindowControls } from './WindowControls'
import { SettingsPanel } from './SettingsPanel'
import { Glass } from './ui/Glass'

interface Props {
  sound: AmbientSound
  film: Film
  choose: (film: Film | null) => void
  timer: ReturnType<typeof useTimer>
  fullscreen: Fullscreen
  onPrimary: () => void
  children: ReactNode
}

function FilmPicker({ library, film, choose, retry, mode, switchMode }: Pick<Props, 'film' | 'choose'> & {
  library: () => void
  retry: () => void; mode: string; switchMode: () => void
}) {
  const { items: films } = useFavorites()
  const items = films.some(item => embedUrl(item) === embedUrl(film)) ? films : [film, ...films]
  const label = '在 ' + film.platform + ' 開啟'
  return <Glass className="film-picker">
    <Action className="open-library" aria-label="背景影片" title="背景影片" onClick={library}><FilmIcon /></Action>
    <Picker label="線上影片" value={embedUrl(film)} change={value => {
      const selected = items.find(item => embedUrl(item) === value)
      if (selected) choose(selected)
    }} options={items.map(item => ({ value: embedUrl(item),
      label: item.title + (item.start ? ' · ' + formatTime(item.start * 1000) : '') }))} />
    <Action title="重新載入影片" aria-label="重新載入影片" onClick={retry}><RefreshCw /></Action>
    {mode ? <Action type="button" className="bili-mode" onClick={switchMode}
      title={mode === '原站' ? '切換至站外播放器' : '切換至原站播放器'}
      aria-label={mode === '原站' ? '切換至站外播放器' : '切換至原站播放器'}>{mode}</Action> :
    <a href={watchUrl(film)} aria-label={label} title={label}
      target="_blank" rel="noopener noreferrer"><ExternalLink /></a>}
  </Glass>
}

export function OnlineScene({ sound, film, choose, timer, fullscreen, onPrimary, children }: Props) {
  const [attempt, setAttempt] = useState(0)
  const frame = useRef<HTMLIFrameElement>(null)
  const [resolution, setResolution] = useState('')
  const [external, setExternal] = useState(false)
  const bili = !!desktop && film.platform === 'Bilibili'
  const native = bili && !external
  const src = embedUrl(film)
  useEffect(() => {
    setResolution('')
    if (!bili || native) return
    function report(event: MessageEvent) {
      if (event.origin !== 'https://player.bilibili.com' || event.source !== frame.current?.contentWindow ||
          event.data?.type !== 'still-focus:resolution') return
      const { width, height } = event.data
      if ([width, height].every(n => Number.isInteger(n) && n > 0 && n <= 16384)) {
        setResolution(`${width} × ${height}`)
      }
    }
    window.addEventListener('message', report)
    return () => window.removeEventListener('message', report)
  }, [src, bili, native, attempt])
  const [bar, setBar] = useState(true)
  const [settings, setSettings] = useState<false | 'videos' | 'timer' | 'sound'>(false)
  const aside = useRef<HTMLElement>(null)
  const soundTrigger = useRef<HTMLButtonElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const { state } = timer
  const { mode, remainingMs, cycleLength } = state
  const close = () => closePanel(aside.current, () => {
    setSettings(false)
    if (settings === 'videos') document.querySelector<HTMLButtonElement>('.open-library')?.focus()
    else if (settings === 'sound') soundTrigger.current?.focus()
    else trigger.current?.focus()
  })
  const toggleBar = useCallback(() => {
    setSettings(false)
    setBar(shown => !shown)
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (document.querySelector('.pick-list:popover-open')) return
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'escape') {
        if (settings) close()
        else if (!bar) setBar(true)
        else if (fullscreen.active) fullscreen.toggle()
        return
      }
      const target = event.target instanceof HTMLElement ? event.target : null
      if (settings || target?.isContentEditable || target?.closest('input, select, textarea')) return
      if (key === ' ' && target?.closest('button, a')) return
      if (key === ' ' || key === 'f11') event.preventDefault()
      if (event.repeat) return
      if (key === 'h') setBar(shown => !shown)
      if (key === ' ') onPrimary()
      if (key === 'f11') fullscreen.toggle()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [bar, settings, onPrimary, fullscreen.active, fullscreen.toggle])

  return <div className="online-room">
    {/* Resizing the same player preserves its position. All app UI lives outside it. */}
    <div className="online-stage">
      {native ? <NativeBili key={src + ':' + attempt} film={film} fallback={() => setExternal(true)}
        resolution={setResolution} toggleBar={toggleBar} /> : <iframe ref={frame} key={attempt} title={film.platform + ' · ' + film.title} src={src}
        allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin" />}
      {settings && <aside ref={aside} aria-label={settings === 'videos' ? '背景影片' : settings === 'sound' ? '背景音' : '計時器設定'} id="online-settings">
        {settings === 'videos'
          ? <VideoPanel current={film} chooseFilm={next => { setExternal(false); choose(next); close() }} close={close} />
          : settings === 'sound' ? <AmbientPanel sound={sound} close={close} />
          : <SettingsPanel {...timer} fullscreen={fullscreen} close={close} />}
      </aside>}
    </div>
    {bar ? <div data-tauri-drag-region="" className="online-bar" role="group" aria-label="專注計時列">
      <FilmPicker library={() => settings === 'videos' ? close() : setSettings('videos')} film={film} choose={next => { setExternal(false); choose(next) }}
        mode={bili ? native ? '原站' : '站外' : ''} switchMode={() => setExternal(v => !v)} retry={() => setAttempt(value => value + 1)} />
      <div className="online-timer">
        <div className="online-time">
          <span>{MODE_LABEL[mode]}{mode === 'focus' && ' · ' + focusSlot(state) + ' / ' + cycleLength}</span>
          <div role="timer">{formatTime(remainingMs)}</div>
          {resolution && <span className="stream-resolution" title="影片解碼解析度">{resolution}</span>}
        </div>
        {children}
      </div>
      <div className="nav-tools">
        <Glass className="utilities">
          <Action ref={soundTrigger} className="online-sound" aria-label="背景音設定"
            title={sound.playing ? '背景音播放中' : '背景音設定'} data-playing={sound.playing}
            aria-expanded={settings === 'sound'} aria-controls={settings === 'sound' ? 'online-settings' : undefined}
            onClick={() => settings === 'sound' ? close() : setSettings('sound')}><Headphones /></Action>
          <Action ref={trigger} title="計時器設定" aria-label="計時器設定" aria-expanded={settings === 'timer'}
            aria-controls={settings ? 'online-settings' : undefined} onClick={() => settings === 'timer' ? close() : setSettings('timer')}><Settings2 /></Action>
          <FullscreenToggle fullscreen={fullscreen} />
          <Action title="隱藏計時列（H）· 將滑鼠移至視窗底部即可顯示" aria-label="隱藏計時列"
            aria-keyshortcuts="H" onClick={() => { setSettings(false); setBar(false) }}><PanelBottomClose /></Action>
          <Action title="離開線上影片" aria-label="離開線上影片" onClick={() => choose(null)}><ArrowLeft /></Action>
        </Glass>
        <WindowControls fullscreen={fullscreen.active} tray={timer.prefs.minimizeToTray} />
      </div>
    </div> : <Action className="reveal-bar" aria-label="顯示計時列" aria-keyshortcuts="H"
      onPointerMove={() => setBar(true)} onClick={() => setBar(true)} />}
  </div>
}
