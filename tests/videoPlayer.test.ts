import test from 'node:test'
import assert from 'node:assert/strict'
import { LocalVideo } from '../src/lib/localVideo.ts'

// Stub the media element, never the controller or the timer. No encoded content.
class FakeVideo extends EventTarget {
  src = ''
  currentTime = 0
  duration = 20000
  volume = 1
  muted = false
  paused = true
  loop = false
  readyState = 0
  videoWidth = 1920
  dataset: Record<string,string> = {}
  removed = false
  load() {}
  removeAttribute(key: string) { if (key === 'src') this.src = '' }
  remove() { this.removed = true }
  play() { this.paused = false; if (this.readyState >= 2) this.fire('playing'); return Promise.resolve() }
  pause() { this.paused = true; this.fire('pause') }
  fire(event: string) { this.dispatchEvent(new Event(event)) }
  ready() {
    this.readyState = 1
    this.fire('loadedmetadata')
    this.readyState = 3
    this.fire('canplay')
    if (!this.paused) this.fire('playing')
  }
}

function fixture() {
  const videos: FakeVideo[] = []
  const player = new LocalVideo()
  const host = {
    ownerDocument: { createElement: () => new FakeVideo() },
    append: (element: FakeVideo) => videos.push(element),
  }
  player.connect(host as unknown as HTMLDivElement)
  const files = ['a.mp4', 'b.webm', 'c.mov'].map(name => new File(['invalid'], name, { lastModified: 1 }))
  const latest = () => videos.at(-1)!
  return { videos, player, files, latest }
}

test('switching while loading keeps one previous surface and ignores stale events', async () => {
  const { player, videos, latest, files } = fixture()
  player.add(files)
  const a = latest()
  a.ready()
  const original = a.src
  player.step(1)
  const b = latest()
  player.step(1)
  const c = latest()
  assert.equal(b.removed, true)
  assert.equal(b.src, '')
  assert.equal(a.paused, true)
  assert.equal(a.muted, true)
  b.fire('error')
  b.fire('ended')
  c.ready()
  assert.equal(videos.length, 3)
  assert.equal(player.snapshot().selected, player.snapshot().tracks[2].id)
  assert.equal(player.snapshot().message, '')
  player.clear()
  assert.ok(videos.every(v => v.paused && !v.src && v.removed))
  await assert.rejects(fetch(original))
  player.disconnect()
})

test('failed decode returns to solid, retry recovers and no selection does not interrupt playback', () => {
  const { player, files, latest } = fixture()
  player.add(files)
  latest().fire('error')
  assert.ok(latest().removed)
  assert.equal(player.snapshot().status, 'error')
  player.select(player.snapshot().selected)
  latest().ready()
  player.add([])
  assert.equal(player.snapshot().status, 'playing')
  player.add([new File(['x'], 'x.txt')])
  assert.equal(latest().paused, false)
  assert.ok(player.snapshot().message)
  player.disconnect()
})

test('scene changes are opt-in and keep pause intent and per-scene playback positions', () => {
  const { player, files, latest, videos } = fixture()
  player.add(files)
  latest().ready()
  const [focus, rest] = player.snapshot().tracks
  player.setScene('rest')
  assert.equal(videos.length, 1)
  player.setScene('focus')
  player.configure({ focus: focus.id, rest: rest.id, rememberTime: true, perPhase: true })
  latest().currentTime = 1055
  player.toggle()
  player.setScene('rest')
  latest().ready()
  assert.equal(latest().paused, true)
  assert.equal(player.snapshot().selected, rest.id)
  player.setScene('focus')
  latest().ready()
  assert.equal(latest().currentTime, 1055)
  assert.equal(latest().paused, true)
  player.configure({ rememberTime: false })
  assert.deepEqual(player.snapshot().prefs.positions, [])
  player.disconnect()
})

test('chime ducking follows volume changes and never overrides manual mute', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { player, files, latest } = fixture()
  player.add(files)
  latest().ready()
  assert.ok(latest().muted)
  player.configure({ volume: 80, muted: false })
  player.duck()
  assert.ok(latest().volume < .8)
  player.configure({ volume: 50, muted: true })
  t.mock.timers.tick(4000)
  assert.equal(latest().volume, .5)
  assert.equal(latest().muted, true)
  player.disconnect()
})

test('normal fade releases old decoder and sequence ends without auto-advancing the timer', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { player, files, latest } = fixture()
  player.add(files.slice(0, 2))
  latest().ready()
  const first = latest()
  player.configure({ order: 'sequence', loop: false })
  first.fire('ended')
  assert.notEqual(latest(), first)
  latest().ready()
  t.mock.timers.tick(1000)
  assert.equal(first.removed, true)
  latest().fire('ended')
  assert.equal(player.snapshot().status, 'paused')
  player.disconnect()
})

test('file access must be renewed and a matching file restores the prior position', () => {
  const values = new Map<string, string>()
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => values.set(k, v),
  } })
  try {
    const one = fixture()
    one.player.add(one.files)
    one.latest().ready()
    one.player.configure({ rememberTime: true })
    one.player.step(1)
    one.latest().ready()
    one.latest().currentTime = 7200.25
    one.player.disconnect()
    const two = fixture()
    assert.equal(two.videos.length, 0)
    assert.equal(two.player.snapshot().tracks.length, 0)
    assert.doesNotMatch([...values.values()].join(''), /blob:|base64|invalid/)
    two.player.add(two.files)
    two.latest().ready()
    assert.equal(two.latest().currentTime, 7200.25)
    assert.equal(two.player.snapshot().selected, two.player.snapshot().tracks[1].id)
    two.player.clear()
    assert.deepEqual(two.player.snapshot().prefs.positions, [])
    two.player.disconnect()
  } finally {
    if (saved) Object.defineProperty(globalThis, 'localStorage', saved)
    else Reflect.deleteProperty(globalThis, 'localStorage')
  }
})

test('a missing first frame times out without keeping an open video', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { player, files, latest } = fixture()
  player.add(files)
  t.mock.timers.tick(31000)
  assert.equal(player.snapshot().status, 'error')
  assert.ok(latest().removed)
  player.disconnect()
})

test('rapid user play and pause ignores the stale rejection of an earlier request', async () => {
  const { player, files, latest } = fixture()
  player.add(files)
  latest().ready()
  player.toggle()
  const video = latest()
  let rejectPlay: (reason: Error) => void = () => {}
  video.play = () => new Promise<void>((_, reject) => { rejectPlay = reject })
  player.toggle()
  player.toggle()
  video.play = FakeVideo.prototype.play.bind(video)
  player.toggle()
  rejectPlay(new DOMException('Aborted by pause', 'AbortError'))
  await Promise.resolve()
  assert.equal(player.snapshot().status, 'playing')
  assert.equal(player.element, video)
  player.disconnect()
})

test('entering YouTube pauses local playback even while loading and preserves the selected file', () => {
  const { player, files, latest } = fixture()
  player.add(files)
  const first = latest()
  player.suspend()
  first.ready()
  assert.ok(first.paused)
  player.toggle()
  first.currentTime = 100
  player.suspend()
  player.suspend()
  first.fire('ended')
  assert.ok(first.paused)
  assert.equal(player.element, first)
  assert.equal(player.snapshot().status, 'paused')
  player.disconnect()
})
