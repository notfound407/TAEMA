import {
  advance, buildQueue, collect, loadVideo, parseVideo, remember, resumeAt, saveVideo,
  type Scene, type Track, type VideoPrefs,
} from './videoLibrary'

interface VideoState {
  tracks: Track[]
  selected: string
  status: 'empty' | 'loading' | 'playing' | 'paused' | 'error'
  message: string
  prefs: VideoPrefs
}

interface Layer {
  video: HTMLVideoElement
  url: string
  events: AbortController
  ready: boolean
}

type Change = Partial<Omit<VideoPrefs, 'v' | 'positions' | 'last'>>
const failed = '無法播放這部影片。請選擇其他本機檔案，或試用 H.264 編碼的 MP4 影片。'

/** One live video and, during a switch only, a frozen previous frame. */
export class LocalVideo {
  private state: VideoState = { tracks: [], selected: '', status: 'empty', message: '', prefs: loadVideo() }
  private listeners = new Set<() => void>()
  private host?: HTMLDivElement
  private current?: Layer
  private previous?: Layer
  private queue: string[] = []
  private scene: Scene = 'focus'
  private playRequest = 0
  private wantPlay = false
  private ducked = false
  private fade?: ReturnType<typeof setTimeout>
  private restore?: ReturnType<typeof setTimeout>
  private timeout?: ReturnType<typeof setTimeout>
  private lastWrite = 0
  quiet = false

  snapshot = () => this.state
  subscribe = (notify: () => void) => {
    this.listeners.add(notify)
    return () => { this.listeners.delete(notify) }
  }

  get element() { return this.current?.video }

  private update(patch: Partial<VideoState>) {
    this.state = { ...this.state, ...patch }
    if (patch.prefs) saveVideo(patch.prefs)
    this.listeners.forEach(notify => notify())
  }

  connect(host: HTMLDivElement) {
    this.host = host
  }

  disconnect() {
    this.checkpoint()
    this.release()
    clearTimeout(this.restore)
    this.ducked = false
    this.host = undefined
  }

  private drop(layer?: Layer) {
    if (!layer) return
    const { video, events, url } = layer
    events.abort()
    video.pause()
    video.removeAttribute('src')
    video.load()
    video.remove()
    URL.revokeObjectURL(url)
  }

  private dropPrevious() {
    clearTimeout(this.fade)
    this.drop(this.previous)
    this.previous = undefined
  }

  private release() {
    clearTimeout(this.timeout)
    this.dropPrevious()
    this.drop(this.current)
    this.current = undefined
  }

  private fail() {
    this.release()
    this.wantPlay = false
    this.update({ status: 'error', message: failed })
  }

  private applySound() {
    const { volume, muted, order, loop } = this.state.prefs
    const video = this.element
    if (!video) return
    video.volume = volume / 100 * (this.ducked ? .2 : 1)
    video.muted = muted
    video.loop = loop && (order === 'single' || this.queue.length === 1)
  }

  duck = () => {
    if (!this.element || this.element.paused || this.element.muted) return
    clearTimeout(this.restore)
    this.ducked = true
    this.applySound()
    this.restore = setTimeout(() => {
      this.ducked = false
      this.applySound()
    }, 2600)
  }

  mute = () => {
    if (!this.current) return
    const { muted, volume } = this.state.prefs
    this.configure({ muted: !muted && volume > 0, volume: volume || 30 })
  }

  checkpoint = () => {
    const { prefs, selected } = this.state
    if (!prefs.rememberTime || !this.current?.ready || selected !== prefs.last) return
    const video = this.current.video
    if (video.seeking || !Number.isFinite(video.currentTime)) return
    this.lastWrite = Date.now()
    this.update({ prefs: remember(prefs, selected, video.ended ? 0 : video.currentTime) })
  }

  configure(patch: Change) {
    const prefs = parseVideo({ ...this.state.prefs, ...patch })
    if (patch.order) this.queue = buildQueue(this.state.tracks.map(t => t.id), this.state.selected, prefs.order)
    this.update({ prefs })
    this.applySound()
    if (patch.rememberTime) this.checkpoint()
    if (prefs.perPhase && (patch.perPhase || this.scene in patch)) this.followScene()
  }

  setScene(scene: Scene) {
    if (scene === this.scene) return
    this.scene = scene
    if (this.state.prefs.perPhase) this.followScene()
  }

  private followScene() {
    const id = this.state.prefs[this.scene]
    if (id && id !== this.state.selected && this.state.tracks.some(t => t.id === id)) {
      this.select(id, this.wantPlay)
    }
  }

  add(files: File[]) {
    if (!files.length) return
    const added = collect(files)
    if (!added.length) {
      this.update({ message: '找不到影片。請選擇影片檔或含有影片的資料夾。' })
      return
    }
    const { prefs, tracks } = this.state
    const all = new Map(tracks.map(t => [t.id, t]))
    for (const entry of added) all.set(entry.id, entry)
    this.update({ tracks: [...all.values()], message: '' })
    const target = prefs.perPhase && prefs[this.scene] || prefs.last
    const id = added.find(entry => entry.id === target)?.id ?? added[0].id
    this.queue = buildQueue([...all.keys()], id, prefs.order)
    this.select(id, true)
  }

  clear() {
    this.release()
    this.queue = []
    this.wantPlay = false
    this.update({ tracks: [], selected: '', status: 'empty', message: '',
      prefs: { ...this.state.prefs, last: '', focus: '', rest: '', perPhase: false, positions: [] } })
  }

  private async play(layer: Layer) {
    const request = ++this.playRequest
    this.wantPlay = true
    try {
      await layer.video.play()
    } catch (error) {
      if (request !== this.playRequest || layer !== this.current || !this.wantPlay) return
      if (error instanceof Error && error.name === 'NotAllowedError') {
        this.wantPlay = false
        this.update({ status: 'paused', message: '請按播放鍵開始播放影片。' })
      } else this.fail()
    }
  }

  suspend() {
    if (this.wantPlay) this.toggle()
  }

  toggle = () => {
    const current = this.current
    if (!current) return
    if (this.wantPlay) {
      this.wantPlay = false
      current.video.pause()
      this.update({ status: 'paused' })
    } else {
      this.update({ message: '' })
      if (current.video.ended) current.video.currentTime = 0
      void this.play(current)
    }
  }

  step(direction: -1 | 1) {
    const count = this.queue.length
    if (count < 2) return
    const index = this.queue.indexOf(this.state.selected)
    this.select(this.queue[(index + direction + count) % count], this.wantPlay || !this.current)
  }

  private ended(layer: Layer) {
    const { selected, prefs } = this.state
    if (prefs.rememberTime) this.update({ prefs: remember(prefs, selected, 0) })
    const next = advance(this.queue, selected, prefs.order, prefs.loop)
    if (!next) {
      this.wantPlay = false
      this.update({ status: 'paused' })
    } else if (next === selected) {
      layer.video.currentTime = 0
      void this.play(layer)
    } else {
      if (prefs.order === 'shuffle' && next === this.queue[0]) this.queue = buildQueue(this.queue, next, 'shuffle')
      this.select(next)
    }
  }

  select(id: string, play = true) {
    const entry = this.state.tracks.find(t => t.id === id)
    if (!entry || !this.host) return
    if (id === this.state.selected && this.current) {
      if (play && !this.wantPlay) this.toggle()
      return
    }
    this.checkpoint()
    clearTimeout(this.timeout)
    if (this.current?.ready && !this.quiet) {
      this.dropPrevious()
      this.previous = this.current
      this.previous.events.abort()
      this.previous.video.muted = true
      this.previous.video.pause()
    } else {
      this.drop(this.current)
      if (this.quiet) this.dropPrevious()
    }
    this.current = undefined
    this.wantPlay = play
    this.update({ selected: id, status: 'loading', message: '' })
    try {
      const video = this.host.ownerDocument.createElement('video')
      const layer: Layer = { video, events: new AbortController(), ready: false, url: URL.createObjectURL(entry.file) }
      this.current = layer
      const on = (name: string, listener: () => void) => {
        video.addEventListener(name, () => {
          if (this.current === layer) listener()
        }, { signal: layer.events.signal })
      }
      video.playsInline = true
      video.preload = 'auto'
      this.applySound()
      on('error', () => this.fail())
      on('loadedmetadata', () => {
        if (!video.videoWidth) return this.fail()
        const time = resumeAt(this.state.prefs, id, video.duration)
        if (time) video.currentTime = time
      })
      const present = () => {
        if (layer.ready || video.seeking || video.readyState < 2) return
        clearTimeout(this.timeout)
        layer.ready = true
        video.dataset.ready = 'true'
        if (this.previous) {
          if (this.quiet) this.dropPrevious()
          else this.fade = setTimeout(() => this.dropPrevious(), 480)
        }
        this.lastWrite = Date.now()
        this.update({ status: video.paused ? 'paused' : 'playing',
          prefs: parseVideo({ ...this.state.prefs, last: id }) })
      }
      on('canplay', present)
      on('loadeddata', present)
      on('seeked', present)
      on('playing', () => {
        present()
        if (layer.ready && !video.paused) this.update({ status: 'playing', message: '' })
      })
      on('pause', () => {
        if (video.paused && !video.ended && layer.ready) {
          this.wantPlay = false
          this.update({ status: 'paused' })
          this.checkpoint()
        }
      })
      on('timeupdate', () => {
        if (Date.now() - this.lastWrite >= 10000) this.checkpoint()
      })
      on('ended', () => { if (this.wantPlay) this.ended(layer) })
      this.timeout = setTimeout(() => { if (layer === this.current && !layer.ready) this.fail() }, 30000)
      this.host.append(video)
      video.src = layer.url
      if (play) void this.play(layer)
    } catch { this.fail() }
  }
}
