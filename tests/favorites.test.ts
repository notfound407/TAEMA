import assert from 'node:assert/strict'
import test from 'node:test'
import { films, parseFilm, watchUrl } from '../src/lib/youtube.ts'
import { loadFavorites, saveFavorites, withFavorite } from '../src/lib/favorites.ts'
import { parseSession } from '../src/lib/storage.ts'

test('seed once, retain custom names, distinct parts and empty lists across restarts', () => {
  let raw: string | null = null
  const db = { getItem: () => raw, setItem: (_: string, s: string) => { raw = s } }
  const b = parseFilm('https://www.bilibili.com/video/BV1abcDEF123/?p=2&t=12&spm=abc')!
  let items = withFavorite(loadFavorites(db), b, '  作業曲  ')
  items = withFavorite(items, {...b, part: 3}, '第三段')
  items = withFavorite(items, parseFilm('https://youtu.be/TuTzuVDeGAc?t=1055')!, '夜港')
  assert.equal(items.length, films.length + 2)
  assert.equal(saveFavorites(items, db), true)
  assert.equal(raw!.includes('spm'), false)
  assert.deepEqual(loadFavorites(db), items)
  assert.equal(items.find(f => watchUrl(f) === watchUrl(b))?.title, '作業曲')
  assert.equal(saveFavorites([], db), true)
  assert.deepEqual(loadFavorites(db), [])
})

test('corrupt and unavailable storage cannot load other origins or fake a successful save', () => {
  const read = (s: string) => loadFavorites({getItem: () => s})
  assert.deepEqual(read('{'), films)
  assert.deepEqual(read(JSON.stringify({v: 1, items: [{url: 'https://example.org/', title: 'x'}, null]})), [])
  assert.equal(saveFavorites(films, {setItem() {throw Error()}, getItem: () => null}), false)
})

test('waves are opt-in and only a stored boolean enables them', () => {
  for (const waves of [undefined, false, true, 'true', 1]) {
    assert.equal(parseSession({v:2, prefs:{waves}}, 0).prefs.waves, waves === true)
  }
})
