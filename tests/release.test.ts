import { currentRelease, releases } from '../src/data/releases.ts'
import { parseSession } from '../src/lib/storage.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = (file: string) => readFileSync(new URL('../' + file, import.meta.url), 'utf8')
test('desktop, web and release label share X.Y.Z independent of year', () => {
  const { version } = JSON.parse(read('package.json'))
  assert.match(version, /^\d+\.\d+\.\d+$/)
  const lock = JSON.parse(read('package-lock.json'))
  assert.equal(lock.version, version)
  assert.equal(lock.packages[''].version, version)
  assert.equal(JSON.parse(read('src-tauri/tauri.conf.json')).version, version)
  for (const file of ['Cargo.toml', 'Cargo.lock']) {
    assert.equal(read('src-tauri/' + file).match(/name = "still-focus"\s+version = "([^"]+)"/)?.[1], version)
  }
  assert.equal(currentRelease.version, version)
  assert.equal(releases[0].version, version)
  assert.equal(releases[0].notes[0].stage, currentRelease.stage)
  const ui = read('src/components/QuoteEditor.tsx')
  assert.ok(ui.includes('版本日誌 <small>{currentRelease.version} {currentRelease.stage}</small>'))
  assert.ok(ui.includes('STILL FOCUS_{currentRelease.version}_d{currentRelease.date} · {currentRelease.stage}'))
})

test('glass defaults on, remembers explicit opt-out and defers shader startup', () => {
  assert.equal(parseSession({v: 2, prefs: {}}, 0).prefs.advancedGlass, true)
  assert.equal(parseSession({v: 2, prefs: { advancedGlass: false }}, 0).prefs.advancedGlass, false)
  assert.match(read('src/App.tsx'), /splash && !panel\) \|\| quiet \|\| glassStrength === 0/)
  assert.match(read('src/hooks/useGlassStartup.ts'), /localStorage.getItem\(marker\)/)
})

test('sakura defaults to night and remembers disabling independently of palette', () => {
  const prefs = (v: object) => parseSession({ v: 2, prefs: v }, 0).prefs
  assert.equal(prefs({}).splash, true)
  assert.equal(prefs({ lightSplash: 'true' }).lightSplash, false)
  const saved = prefs({ splash: false, lightSplash: true })
  assert.equal(saved.splash, false)
  assert.equal(saved.lightSplash, true)
})

test('changelog groups all stages once per version in chronological order', () => {
  const versions = releases.map(entry => entry.version)
  assert.equal(new Set(versions).size, versions.length)
  assert.equal(versions[0], JSON.parse(read('package.json')).version)
  for (const version of ['1.0.6', '1.0.7']) {
    const notes = releases.find(entry => entry.version === version)?.notes
    assert.deepEqual(notes?.map(note => note.stage), ['dev', 'alpha', 'beta', 'RC', 'release'])
  }
})
