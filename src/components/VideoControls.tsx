import { Action, Slider } from './ui/Options'
import { ChevronUp, Film, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from 'lucide-react'
import type { Background } from '../hooks/useBackground'
import { Glass } from './ui/Glass'

interface Props {
  background: Background
  show: () => void
  visible: boolean
}

export function VideoControls({ background: { player, media, showLocal }, show, visible }: Props) {
  const { selected, tracks, status, message, prefs } = media
  const current = showLocal ? tracks.find(t => t.id === selected) : undefined
  const playing = status === 'playing' || status === 'loading'
  const muted = prefs.muted || !prefs.volume
  const failed = showLocal && status === 'error'
  return (
    <>
      <div className="source-dock chrome" inert={!visible}>
        {showLocal && message && <span className="video-note" role="status">{message}</span>}
        <Glass className="source">
          <Action aria-label="背景影片" title={current?.label ?? '背景影片'}
            aria-controls="settings" aria-haspopup="dialog" onClick={show}>
            <Film />
            <span>{failed ? '選擇其他影片' : current?.file.name ?? '背景影片'}</span>
            <ChevronUp />
          </Action>
        </Glass>
      </div>

      {current && <div className="playback-dock chrome" role="group" aria-label="背景播放" inert={!visible}>
        <Glass className="transport">
          {tracks.length > 1 && <Action className="skip-video" aria-label="上一部影片" title="上一部影片"
            onClick={() => player.step(-1)}><SkipBack /></Action>}
          <Action aria-label={failed ? '重試播放' : playing ? '暫停影片' : '播放影片'}
            title={failed ? '重試播放' : playing ? '暫停影片' : '播放影片'}
            onClick={failed ? () => player.select(selected) : player.toggle}>
            {playing && !failed ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </Action>
          {tracks.length > 1 && <Action className="skip-video" aria-label="下一部影片" title="下一部影片"
            onClick={() => player.step(1)}><SkipForward /></Action>}
          <Action className="mute" aria-label={muted ? '取消影片靜音' : '影片靜音'} title="靜音／取消靜音（M）"
            disabled={failed} onClick={player.mute}>{muted ? <VolumeX /> : <Volume2 />}</Action>
          <div className="volume-inline" inert={failed}>
            <Slider compact label="影片音量" value={muted ? 0 : prefs.volume}
              change={volume => player.configure({ volume, muted: false })} />
          </div>
        </Glass>
      </div>}
    </>
  )
}
