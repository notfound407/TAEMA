import { Action, Picker, Slider } from './ui/Options'
import { Glass } from './ui/Glass'
import { FileVideo, FolderOpen, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Background } from '../hooks/useBackground'
import { rememberedLabel, VIDEO_ACCEPT, type Order, type Track } from '../lib/videoLibrary'
import type { Film } from '../lib/youtube'
import { FilmLibrary } from './FilmLibrary'
import { Switch } from './ui/Switch'

function PickTrack({ entries, label, value, change, optional }: {
  entries: Track[]; label: string; value: string; change: (id: string) => void; optional?: boolean
}) {
  const available = entries.some(t => t.id === value)
  return (
    <div className="setting track">
      {label}
      <Picker label={label} value={available ? value : ''} change={change}
        options={[...(optional ? [{ value: '', label: '繼續播放' }] : []), ...entries.map(t => ({ value: t.id, label: t.label }))]} />
    </div>
  )
}

function timestamp(t: number) {
  const seconds = Math.floor(t)
  const hours = Math.floor(seconds / 3600)
  const part = (v: number) => String(v).padStart(2, '0')
  return (hours ? hours + ':' : '') + part(Math.floor(seconds / 60) % 60) + ':' + part(seconds % 60)
}

/** Keep frequent position updates local to this open panel. */
function Timeline({ video }: { video: HTMLVideoElement }) {
  const [time, setTime] = useState(video.currentTime)
  const duration = video.duration
  useEffect(() => {
    const sync = () => setTime(video.currentTime)
    sync()
    video.addEventListener('timeupdate', sync)
    return () => video.removeEventListener('timeupdate', sync)
  }, [video])
  if (!(duration > 0 && Number.isFinite(duration))) return null
  return <div className="timeline">
    <span>{timestamp(time)}</span>
    <Slider compact label="播放位置" max={Math.ceil(duration)} value={Math.floor(time)}
      change={value => { video.currentTime = Math.min(value, duration); setTime(video.currentTime) }} />
    <span>{timestamp(duration)}</span>
  </div>
}

export function VideoPanel({ background, chooseFilm, current, close }: {
  background?: Background; chooseFilm: (film: Film) => void; current?: Film; close: () => void
}) {
  return <Glass className="panel" radius={30}>
    <div className="panel-title">背景影片<Action autoFocus aria-label="關閉背景影片" onClick={close}><X /></Action></div>
    <div className="panel-scroll">
      <section><FilmLibrary choose={chooseFilm} current={current} /></section>
      {background && <section><LocalFiles background={background} /></section>}
    </div>
  </Glass>
}

function LocalFiles({ background: { player, media, setShowLocal, showLocal } }: { background: Background }) {
  const files = useRef<HTMLInputElement>(null)
  const folder = useRef<HTMLInputElement>(null)
  const { tracks, prefs, selected, message, status } = media
  useLayoutEffect(() => {
    if (folder.current) folder.current.webkitdirectory = true
  }, [])
  const add = (input: HTMLInputElement) => {
    if (input.files?.length) setShowLocal(true)
    player.add(Array.from(input.files ?? []))
    input.value = ''
  }
  const available = tracks.length > 0
  return <>

    <h2>本機影片</h2>
    <input type="file" ref={files} hidden multiple accept={VIDEO_ACCEPT} onChange={e => add(e.currentTarget)} />
    <input type="file" ref={folder} hidden multiple onChange={e => add(e.currentTarget)} />
    <div className="import-actions">
      <Action onClick={() => files.current?.click()}><FileVideo />加入影片</Action>
      <Action onClick={() => folder.current?.click()}><FolderOpen />加入資料夾</Action>
    </div>
    {!available && <small className="library-info">{prefs.last
      ? '重新開啟檔案或資料夾即可恢復播放「' + rememberedLabel(prefs.last) + '」'
      : '選擇本機影片，檔案只會保留在這台裝置上。'}</small>}
    {message && <small role="status" className="library-error">{message}</small>}
    {status === 'loading' && <small role="status">正在載入影片…</small>}
    {available && <PickTrack entries={tracks} label="目前影片" value={selected}
      change={id => { setShowLocal(true); player.select(id) }} />}
    {player.element && status !== 'loading' && <Timeline video={player.element} />}
    {selected && <Action className="clear-library" onClick={() => {
      if (showLocal) player.suspend()
      else player.select(selected)
      setShowLocal(!showLocal)
    }}>{showLocal ? '切回背景色' : '使用這部影片'}</Action>}
    {(available || prefs.last) && <Action className="clear-library" onClick={() => player.clear()}>
      清除選取項目與播放位置
    </Action>}
  </>
}

export function PlaybackPreferences({ background: { player, media: { prefs, tracks } } }: { background: Background }) {
  const available = tracks.length > 0
  const missing = [prefs.focus, prefs.rest].some(id => id && !tracks.some(t => t.id === id))
  const muted = prefs.muted || !prefs.volume
  return <section>
    <h2>本機播放</h2>
    <div className="setting slider">
      <Action className="sound-toggle" aria-label={muted ? '取消影片靜音' : '影片靜音'}
        onClick={() => player.configure({ muted: !muted, volume: prefs.volume || 30 })}>
        {muted ? <VolumeX /> : <Volume2 />}
      </Action>
      <Slider label="影片音量" value={muted ? 0 : prefs.volume}
        change={volume => player.configure({ volume, muted: false })} />
    </div>
    <div className="setting track">播放順序
      <Picker label="播放順序" value={prefs.order} change={order => player.configure({ order: order as Order })}
        options={[{ value: 'single', label: '目前影片' }, { value: 'sequence', label: '依序播放' }, { value: 'shuffle', label: '隨機播放' }]} />
    </div>
    <Switch label="循環播放" checked={prefs.loop} onChange={() => player.configure({ loop: !prefs.loop })} />
    <Switch label="記住播放位置" checked={prefs.rememberTime}
      onChange={() => player.configure({ rememberTime: !prefs.rememberTime })} />
    <Switch label="休息時切換影片" checked={prefs.perPhase}
      onChange={() => player.configure({ perPhase: !prefs.perPhase })} />
    {prefs.perPhase && <>
      {(!available || missing) && <small>請加入對應的本機檔案，以使用這兩部影片。</small>}
      {available && <>
        <PickTrack optional label="專注時" entries={tracks} value={prefs.focus}
          change={id => player.configure({ focus: id })} />
        <PickTrack optional label="休息時" entries={tracks} value={prefs.rest}
          change={id => player.configure({ rest: id })} />
      </>}
    </>}
  </section>
}
