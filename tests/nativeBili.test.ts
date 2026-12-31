import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const script = readFileSync(new URL('../src-tauri/src/bili_page.js', import.meta.url), 'utf8')

function player(entered: boolean) {
  const listeners = new Map()
  let clicks = 0
  let tick = () => {}
  let active = false
  const button = { click() { clicks++ }, classList: {contains: () => entered} }
  const toggle = { checked: true, click() { this.checked = !this.checked } }
  class Video { videoWidth = 1920; videoHeight = 1080; paused = false }
  const video = new Video()
  const window = { top: null as unknown, addEventListener: (key: string, fn: unknown) => listeners.set(key, fn) }
  window.top = window
  const document = { title: 'Bilibili', body: {classList: {contains: () => false}},
    querySelector: (key: string) => key.endsWith('ctrl-web') ? button : key.includes('checkbox') ? toggle : video }
  runInNewContext(script, { window, document, HTMLVideoElement: Video,
    location: new URL('https://www.bilibili.com/video/BV1abcDEF123/'),
    setInterval(fn: () => void) { tick = fn; active = true }, clearInterval() { active = false }, setTimeout() {} })
  tick()
  return {clicks, active, toggle, listeners, video, document}
}

test('native first-party player enters web fullscreen once and respects an existing fullscreen state', () => {
  const page = player(false)
  assert.equal(page.clicks, 1)
  assert.equal(page.active, false)
  assert.equal(page.toggle.checked, false)
  assert.equal(player(true).clicks, 0)
})

test('native display follows decoded dimensions rather than the video label', () => {
  const page = player(false)
  page.listeners.get('playing')({target:page.video})
  assert.equal(page.document.title, 'STILL-SIZE:1920x1080')
  page.video.videoWidth = 640
  page.video.videoHeight = 360
  page.listeners.get('resize')({target:page.video})
  assert.equal(page.document.title, 'STILL-SIZE:640x360')
})
