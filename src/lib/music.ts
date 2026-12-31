export interface Track {
  source: 'Apple Music' | '網易雲音樂'
  title: string
  artist: string
  album: string
  playing: boolean
  titleOnly?: boolean
  artwork?: string | null
  previous: boolean
  next: boolean
  toggle: boolean
  position: number
  duration: number
  updated: number
  rate: number
}

export type MusicStatus = 'waiting' | 'caption' | 'metadata' | 'connected' | 'unavailable' | 'denied' | 'ipc' | 'runtime'

export function musicFailure(error: unknown): MusicStatus {
  if (error === 'Windows denied') return 'denied'
  if (error === 'WinRT unavailable') return 'runtime'
  if (error === 'Denied' || /not allowed|not found|forbidden|denied by/i.test(String(error))) return 'ipc'
  return 'unavailable'
}

export function positionAt(track: Track, now: number, received: number) {
  if (track.duration <= 0) return 0
  const origin = track.updated > 0 && track.updated <= received && received - track.updated <= track.duration
    ? track.updated : received
  const elapsed = track.playing ? Math.max(0, now - origin) * track.rate : 0
  return Math.min(track.duration, Math.max(0, track.position + elapsed))
}

export function musicTime(ms: number) {
  const seconds = Math.floor(ms / 1000)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
