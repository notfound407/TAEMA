import { useEffect, useState } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { Music2, SkipBack, SkipForward, Play, Pause } from 'lucide-react'
import { musicFailure, musicTime, positionAt, type Track, type MusicStatus } from '../lib/music'
import { Glass } from './ui/Glass'
import './music.css'

function CloudArtwork({ url }: { url?: string | null }) {
  const [failed, fail] = useState(false)
  return <div className="album-art">
    {url && !failed ? <img src={url} alt="專輯封面" referrerPolicy="no-referrer"
      onError={() => fail(true)} /> : <Music2 />}
  </div>
}

function Cover({ source, title }: Track) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    let disposed = false
    let objectUrl = ''
    let timer = 0
    async function load(retry: boolean) {
      const data = await invoke<ArrayBuffer>('music_cover', { source, title }).catch(() => null)
      if (disposed) return
      if (!data?.byteLength) {
        if (retry) timer = window.setTimeout(() => void load(false), 2400)
        return
      }
      objectUrl = URL.createObjectURL(new Blob([data]))
      setUrl(objectUrl)
    }
    void load(true)
    return () => {
      disposed = true
      clearTimeout(timer)
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [source, title])
  return <div className="album-art">
    {url ? <img alt="" src={url} onError={() => setUrl('')} /> : <Music2 />}
  </div>
}

function Timeline({ track, received }: { track: Track; received: number }) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!track.playing || !track.duration) return
    const timer = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(timer)
  }, [track.playing, track.duration])
  if (!track.duration) return null
  const elapsed = positionAt(track, Math.max(now, received), received)
  const time = musicTime(elapsed) + ' / ' + musicTime(track.duration)
  return <div className="song-time" title={time}>
    <progress aria-label="歌曲進度" aria-valuetext={time} value={elapsed} max={track.duration} />
    <small>{time}</small>
  </div>
}

export function NowPlaying({ status }: { status: (value: MusicStatus) => void }) {
  const [sample, setSample] = useState<{ track: Track; received: number }>()
  const [revision, refresh] = useState(0)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  useEffect(() => {
    let disposed = false
    let timer = 0
    let pending = false
    async function poll() {
      clearTimeout(timer)
      if (disposed || pending || document.hidden) return
      pending = true
      try {
        const track = await invoke<Track | null>('music_status')
        if (disposed) return
        status(track?.titleOnly ? (track.duration ? 'metadata' : 'caption') : track ? 'connected' : 'waiting')
        const received = Date.now()
        setSample(old => {
          if (!track) return undefined
          if (old && JSON.stringify(old.track) === JSON.stringify(track)) return old
          return { track, received }
        })
        timer = window.setTimeout(poll, track ? 1500 : 3500)
      } catch (cause) {
        if (disposed) return
        status(musicFailure(cause))
        setSample(undefined)
        timer = window.setTimeout(poll, 15000)
      } finally { pending = false }
    }
    void poll()
    document.addEventListener('visibilitychange', poll)
    return () => {
      disposed = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [revision, status])

  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(false), 3000)
    return () => clearTimeout(timer)
  }, [error])

  if (!sample) return null
  const { track, received } = sample
  const { source, title, album, artist, playing } = track
  async function send(action: 'play' | 'pause' | 'previous' | 'next') {
    if (busy) return
    setBusy(true)
    const ok = await invoke<boolean>('music_control', { source, action }).catch(() => false)
    setError(!ok)
    refresh(n => n + 1)
    setBusy(false)
  }
  return <Glass className="now-playing" radius={20}>
    {track.titleOnly
      ? <CloudArtwork key={track.artwork ?? title} url={track.artwork} />
      : <Cover key={JSON.stringify([source, title, artist, album])} {...track} />}
    <div className="song-copy" title={[title, artist, album, source].filter(Boolean).join(' · ')}>
      <strong>{title}</strong>
      <span>{error ? '播放器未回應' : artist || album || source}</span>
    </div>
    {!track.titleOnly && <div role="group" className="song-buttons" aria-label={source}>
      <button disabled={busy || !track.previous} aria-label="上一首" onClick={() => send('previous')}><SkipBack /></button>
      <button disabled={busy || !track.toggle} aria-label={playing ? '暫停音樂' : '播放音樂'}
        onClick={() => send(playing ? 'pause' : 'play')}>{playing ? <Pause /> : <Play />}</button>
      <button disabled={busy || !track.next} aria-label="下一首" onClick={() => send('next')}><SkipForward /></button>
    </div>}
    {track.titleOnly && track.duration > 0 &&
      <span className="song-duration" title="歌曲總時長" aria-label={'歌曲總時長 ' + musicTime(track.duration)}>
        {musicTime(track.duration)}
      </span>}
    {!track.titleOnly && <Timeline track={track} received={received} />}
  </Glass>
}
