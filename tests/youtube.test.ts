import test from 'node:test'
import assert from 'node:assert/strict'
import { films, embedUrl, readFilm, watchUrl } from '../src/lib/youtube.ts'

test('embed only the three chosen videos, retaining the first timestamp and no radio parameters', () => {
  assert.deepEqual(films.map(embedUrl), [
    'https://www.youtube.com/embed/TuTzuVDeGAc?start=1055',
    'https://www.youtube.com/embed/Yz-mnZjab6s',
    'https://www.youtube.com/embed/7JPTlqRRf1w',
  ])
  assert.equal(watchUrl(films[0]), 'https://www.youtube.com/watch?v=TuTzuVDeGAc&t=1055s')
  assert.equal(watchUrl(films[1]), 'https://www.youtube.com/watch?v=Yz-mnZjab6s')
})

test('a plain launch, an invalid choice or a file URL cannot load a remote player', () => {
  for (const url of [
    'http://localhost:5175/', 'file:///timer.html?youtube=TuTzuVDeGAc',
    'https://example.org/?youtube=anotherFilm', 'https://example.org/?youtube=https://example.com',
    'https://example.org/?youtube=TuTzuVDeGAc%3Fautoplay%3D1',
  ]) assert.equal(readFilm(new URL(url)), null)
  for (const film of films) {
    assert.equal(readFilm(new URL('http://127.0.0.1:5175/?youtube=' + film.id)), film)
  }
})
