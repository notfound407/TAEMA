import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { parseSession } from '../src/lib/storage.ts'
import { minimizeWindow } from '../src/lib/windowActions.ts'

test('desktop preferences are off by default and require booleans', () => {
  for (const value of [undefined, null, 'true', 1, false, true]) {
    const prefs = parseSession({ v: 2, prefs: { alwaysOnTop: value, minimizeToTray: value } }, 0).prefs
    assert.equal(prefs.alwaysOnTop, value === true)
    assert.equal(prefs.minimizeToTray, value === true)
  }
})

test('only explicit tray mode hides the window and failed hiding falls back to the taskbar', async () => {
  const calls: string[] = []
  const main = {
    minimize: async () => { calls.push('minimize') },
    hide: async () => { calls.push('hide') },
  }
  await minimizeWindow(main, false)
  await minimizeWindow(main, true)
  await minimizeWindow({ ...main, hide: async () => { throw Error('unavailable') } }, true)
  assert.deepEqual(calls, ['minimize', 'hide', 'minimize'])
})

test('the remote player has no desktop capability and local playback needs no disk-wide permissions', () => {
  const read = (path: string) => JSON.parse(readFileSync(new URL('../src-tauri/' + path, import.meta.url), 'utf8'))
  const capability = read('capabilities/main-window.json')
  assert.deepEqual(capability.windows, ['main'])
  assert.equal(capability.remote, undefined)
  const build = readFileSync(new URL('../src-tauri/build.rs', import.meta.url), 'utf8')
  const music = ['music_status', 'music_cover', 'music_control']
  const grants = music.map(name => 'allow-' + name.replace('_', '-'))
  for (const name of music) assert.ok(build.includes(JSON.stringify(name)))
  assert.deepEqual(capability.permissions.filter((p: string) => p.startsWith('allow-music-')).sort(), grants.sort())
  assert.ok(capability.permissions.every((p: string) => p === 'allow-open-bilibili' || p === 'allow-bili-player' || grants.includes(p) || p.startsWith('core:window:allow-') || p.startsWith('notification:allow-')))
  const config = read('tauri.conf.json')
  assert.deepEqual(config.app.security.capabilities, [capability.identifier])
  assert.match(config.app.security.csp, /frame-src https:\/\/www\.youtube\.com\/embed\/ https:\/\/player\.bilibili\.com\/player\.html;/)
  assert.equal(config.app.windows[0].decorations, false)
  assert.deepEqual(config.bundle.targets, ['nsis'])
  assert.equal(config.bundle.windows.nsis.installMode, 'currentUser')
})
