import { Action, Slider } from './ui/Options'
import { useEffect, useRef, useState } from 'react'
import { AudioLines, ChevronUp, CloudRain, Flame, Headphones, Waves, X } from 'lucide-react'
import { AmbientPlayer, sounds, type Ambience } from '../lib/ambience'
import type { Prefs } from '../lib/storage'
import { Glass } from './ui/Glass'
import { Switch } from './ui/Switch'

const labels = { fire: '篝火壁爐聲', surf: '海浪聲', rain: '梅雨聲', white: '白噪音' }
const icons = { fire: Flame, surf: Waves, rain: CloudRain, white: AudioLines }

export function useAmbientSound(prefs: Prefs, updatePrefs: (patch: Partial<Prefs>) => void) {
  const { ambience, ambienceVolume } = prefs
  const player = useRef<AmbientPlayer | null>(null)
  const [playing, setPlaying] = useState(false)
  const [error, setError] = useState(false)

  useEffect(() => () => {
    const current = player.current
    player.current = null
    current?.close()
  }, [])

  function stop(failed: boolean) {
    player.current?.close()
    player.current = null
    setPlaying(false)
    setError(failed)
  }

  function toggle() {
    if (player.current) return stop(false)
    try {
      const audio = new AmbientPlayer()
      player.current = audio
      audio.setVolume(ambienceVolume)
      setPlaying(true)
      setError(false)
      audio.select(ambience, () => stop(true))
    } catch { stop(true) }
  }

  function choose(sound: Ambience) {
    if (sound === ambience) return
    try { player.current?.select(sound, () => stop(true)) } catch { stop(true) }
    updatePrefs({ ambience: sound })
  }

  function volume(value: number) {
    player.current?.setVolume(value)
    updatePrefs({ ambienceVolume: value })
  }

  return { playing, error, ambience, ambienceVolume, volume, choose, toggle }
}

export type AmbientSound = ReturnType<typeof useAmbientSound>

function SoundOptions({ sound }: { sound: AmbientSound }) {
  const { ambience, ambienceVolume, choose, volume } = sound
  return <>
    <Slider label="背景音音量" value={ambienceVolume} change={volume} />
    <div className="sound-grid">
      {sounds.map(sound => {
        const Icon = icons[sound]
        return <Action key={sound} aria-pressed={sound === ambience} onClick={() => choose(sound)}>
          <Icon />{labels[sound]}
        </Action>
      })}
    </div>
  </>
}

export function AmbientPanel({ sound, close }: { sound: AmbientSound; close: () => void }) {
  return <Glass className="panel" radius={30}>
    <div className="panel-title">背景音<Action autoFocus aria-label="關閉背景音設定" onClick={close}><X /></Action></div>
    <div className="panel-scroll">
      <Switch label="播放背景音" checked={sound.playing} onChange={sound.toggle} />
      {sound.error && <small role="alert">無法播放背景音，請再試一次。</small>}
      <SoundOptions sound={sound} />
    </div>
  </Glass>
}

interface Props {
  sound: AmbientSound
  localVideo: boolean
  visible: boolean
  open: boolean
  setOpen: (value: boolean) => void
}

export function AmbientDock({ sound, localVideo, visible, open, setOpen }: Props) {
  const { playing, toggle, ambience, error } = sound
  const dock = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    const outside = (event: Event) => {
      if (!dock.current?.contains(event.target as Node)) setOpen(false)
    }
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      event.preventDefault()
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('focusin', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('focusin', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open, setOpen])

  return <div ref={dock} data-local-video={localVideo} className="playback-dock ambience chrome" inert={!visible}>
    <Glass className="sound-switch">
      <Action role="switch" aria-checked={playing} aria-label="背景音" onClick={toggle}
        title={(playing ? '關閉' : '開啟') + labels[ambience]}>
        <Headphones /><span>背景音</span><i aria-hidden="true" />
      </Action>
      <Action ref={trigger} aria-label="背景音設定" title="音量與音色" aria-expanded={open}
        aria-controls={open ? 'sound-options' : undefined} onClick={() => setOpen(!open)}>
        <ChevronUp />
      </Action>
    </Glass>
    {error && <span role="alert">無法播放背景音，請再試一次。</span>}
    {open && <div id="sound-options" role="group" aria-label="背景音設定">
      <Glass className="sound-sheet" radius={24}>
        <SoundOptions sound={sound} />
      </Glass>
    </div>}
  </div>
}
