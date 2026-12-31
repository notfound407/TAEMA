import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../src-tauri/src/bilibili.js', import.meta.url), 'utf8')
const player = 'https://player.bilibili.com/player.html?bvid=BV1abcDEF123&danmaku=0'
const desktopOrigin = 'https://tauri.localhost'

function simulate(url: string, enabled: boolean) {
  let tick: (() => void) | undefined
  const toggle = { checked: enabled, clicks: 0, click() { this.checked = !this.checked; this.clicks++ } }
  runInNewContext(script, {
    window: { top: {}, addEventListener() {} },
    location: new URL(url), URLSearchParams,
    document: { querySelector: () => toggle },
    setInterval(fn: () => void) { tick = fn },
    clearInterval() { tick = undefined },
  })
  tick?.()
  toggle.checked = true
  tick?.()
  return toggle.clicks
}

test('desktop disables danmaku only once and only on the intended player', () => {
  assert.equal(simulate(player, true), 1)
  assert.equal(simulate(player, false), 0)
  assert.equal(simulate(player.replace('danmaku=0', 'danmaku=1'), true), 0)
  assert.equal(simulate(player.replace('player.bilibili.com', 'example.org'), true), 0)
})

class Video {
  videoWidth = 1920
  videoHeight = 1080
  paused = true
  pauses = 0
  pause() { this.pauses++; this.paused = true }
}

function harness(options: { origin?: string; video?: Video } = {}) {
  const video = options.video ?? new Video()
  const listeners = new Map<string, Array<(event: unknown) => void>>()
  const intervals = new Map<number, () => void>()
  const sent: unknown[] = []
  let nextInterval = 0
  const parent = { postMessage: (...args: unknown[]) => sent.push(args) }
  const window = {
    top: {},
    parent,
    addEventListener(name: string, listener: (event: unknown) => void) {
      listeners.set(name, [...(listeners.get(name) ?? []), listener])
    },
  }
  const emit = (name: string, event: unknown) => {
    for (const listener of listeners.get(name) ?? []) listener(event)
  }
  const tick = () => { for (const callback of [...intervals.values()]) callback() }
  runInNewContext(script, {
    window,
    location: { origin: 'https://player.bilibili.com', pathname: '/player.html',
      search: new URL(player).search, ancestorOrigins: [options.origin ?? desktopOrigin] },
    URLSearchParams, HTMLVideoElement: Video,
    document: { querySelector: (selector: string) => selector === 'video' ? video : null },
    setInterval(callback: () => void) { const id = ++nextInterval; intervals.set(id, callback); return id },
    clearInterval(id: number) { intervals.delete(id) },
  })
  return { video, parent, emit, tick, sent }
}

test('player reports decoded dimensions only while playing, only to the local desktop parent', () => {
  const h = harness()
  h.emit('playing', { target: h.video })
  assert.equal(h.sent.length, 0)
  h.video.paused = false
  h.emit('playing', { target: h.video })
  h.emit('timeupdate', { target: h.video })
  assert.deepEqual(JSON.parse(JSON.stringify(h.sent)), [[
    { type: 'still-focus:resolution', width: 1920, height: 1080 }, desktopOrigin,
  ]])
  h.video.videoWidth = 1280
  h.video.videoHeight = 720
  h.emit('resize', { target: {} })
  h.video.videoWidth = 0
  h.emit('resize', { target: h.video })
  assert.equal(h.sent.length, 2)
  assert.deepEqual(JSON.parse(JSON.stringify(h.sent[1])), [
    { type: 'still-focus:resolution', width: 1280, height: 720 }, desktopOrigin,
  ])
})

test('a late-starting player is sampled and an untrusted parent receives neither dimensions nor commands', () => {
  const h = harness()
  h.tick()
  h.video.paused = false
  h.video.videoWidth = 640
  h.video.videoHeight = 360
  h.tick()
  assert.deepEqual(JSON.parse(JSON.stringify(h.sent)), [[
    { type: 'still-focus:resolution', width: 640, height: 360 }, desktopOrigin,
  ]])

  const other = harness({ origin: 'https://example.org' })
  other.video.paused = false
  other.emit('playing', { target: other.video })
  other.emit('message', { source: other.parent, origin: 'https://example.org',
    data: { type: 'still-focus:pause' } })
  other.tick()
  assert.equal(other.sent.length, 0)
  assert.equal(other.video.pauses, 0)
})

test('only the local parent may ask the embedded player to pause', () => {
  const h = harness({ video: Object.assign(new Video(), { paused: false }) })
  h.emit('message', { source: {}, origin: desktopOrigin, data: { type: 'still-focus:pause' } })
  h.emit('message', { source: h.parent, origin: 'https://example.org', data: { type: 'still-focus:pause' } })
  h.emit('message', { source: h.parent, origin: desktopOrigin, data: { type: 'other' } })
  assert.equal(h.video.pauses, 0)
  h.emit('message', { source: h.parent, origin: desktopOrigin, data: { type: 'still-focus:pause' } })
  assert.equal(h.video.pauses, 1)
  assert.equal(h.video.paused, true)
})
