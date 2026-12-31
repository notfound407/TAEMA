import test from 'node:test'
import assert from 'node:assert/strict'
import { parseFilm, embedUrl, watchUrl } from '../src/lib/youtube.ts'
import { paletteInk } from '../src/lib/palette.ts'
import { DEFAULT_PREFS, parseSession } from '../src/lib/storage.ts'

test('YouTube imports normalize time and discard playlist, radio and tracking', () => {
  for (const url of [
    'https://youtu.be/TuTzuVDeGAc?t=17m35s&si=abc',
    'https://www.youtube.com/watch?v=TuTzuVDeGAc&list=123&t=1055s',
    'https://m.youtube.com/shorts/TuTzuVDeGAc?start=1055',
  ]) assert.equal(embedUrl(parseFilm(url)!), 'https://www.youtube.com/embed/TuTzuVDeGAc?start=1055')
})

test('Bilibili keeps the selected part and time, always defaults to no danmaku', () => {
  const film = parseFilm('https://www.bilibili.com/video/BV1abcDEF123/?p=2&t=12.7&danmaku=1&spm=xyz')!
  const url = new URL(embedUrl(film))
  assert.equal(url.origin + url.pathname, 'https://player.bilibili.com/player.html')
  assert.deepEqual(Object.fromEntries(url.searchParams), { bvid:'BV1abcDEF123', p:'2', t:'12', danmaku:'0', autoplay:'0' })
  assert.deepEqual(parseFilm(watchUrl(film)), film)
  assert.match(embedUrl(parseFilm('https://m.bilibili.com/video/av123')!), /aid=123.*danmaku=0/)
})

test('never forward arbitrary origins, credentials, paths or malformed IDs', () => {
  for (const url of ['javascript:alert(1)', 'https://www.youtube.com@evil.com/watch?v=TuTzuVDeGAc',
    'https://x@youtu.be/TuTzuVDeGAc', 'https://youtu.be/TuTzuVDeGAc/other',
    'https://www.bilibili.com.evil.com/video/BV1abcDEF123', 'https://www.bilibili.com/video/BV123',
    'https://youtube.com/watch?v=bad%26param', 'https://youtube.com/playlist?list=abc',
  ]) assert.equal(parseFilm(url), null)
})

test('backdrop accepts only hex colors and bounded whole degrees', () => {
  const read = (prefs: object) => parseSession({v: 2, prefs}, 0).prefs
  assert.deepEqual(read({colorA:'url(x)', colorB:'#123', angle:361, gradient:1}), DEFAULT_PREFS)
  const palette = {colorA:'#f0faff', colorB:'#152e49', angle:210, gradient:true}
  assert.deepEqual(read(palette), {...DEFAULT_PREFS, ...palette})
})

test('ink follows gradient direction, brightness and solid mode', () => {
  const prefs = { ...DEFAULT_PREFS, gradient: true, colorA: '#ffffff', colorB: '#000000', angle: 180 }
  assert.equal(paletteInk(prefs)(.5, .1), true)
  assert.equal(paletteInk(prefs)(.5, .9), false)
  assert.equal(paletteInk({...prefs, angle: 0})(.5, .9), true)
  assert.equal(paletteInk({...prefs, brightness: 25})(.5, .1), false)
  assert.equal(paletteInk({...prefs, gradient: false})(.5, .9), true)
})
