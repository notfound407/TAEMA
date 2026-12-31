import test from 'node:test'
import assert from 'node:assert/strict'
import { collect, defaults, parseVideo, remember, resumeAt, buildQueue, advance, darkInk, type VideoPrefs } from '../src/lib/videoLibrary.ts'

function local(name: string, folder = '', modified = 123) {
  const file = new File(['invalid'], name, { lastModified: modified })
  Object.defineProperty(file, 'webkitRelativePath', { value: folder ? folder + '/' + name : '' })
  return file
}

test('accept local candidates, naturally sort folder names and distinguish duplicate names', () => {
  const files = [local('片10.mp4', '雨'), local('片2.mp4', '雨'), local('片2.mp4', '夜'),
    local('x.WEBM'), local('x.txt'), local('x.mp4.exe'), new File([], 'empty.mp4')]
  const list = collect(files)
  assert.equal(list.length, 4)
  assert.deepEqual(list.filter(t => t.label.startsWith('雨/')).map(t => t.file.name), ['片2.mp4', '片10.mp4'])
  assert.equal(collect([...files, ...files]).length, 4)
  assert.notEqual(collect([local('a.mp4')])[0].id, collect([local('a.mp4', '', 456)])[0].id)
})

test('validate media preferences and discard untrusted sources and positions', () => {
  assert.deepEqual(parseVideo({ v: 1, volume: 101, muted: 'no', loop: 'false', order: 'random',
    rememberTime: 1, last: 'blob:file:///x', rest: 'https://example.org/a.mp4', focus: '../x.mp4',
    positions: { junk: 4 }, media: 'video' }), defaults())
  assert.deepEqual(parseVideo({ v: 9, volume: 80 }), defaults())
  const persisted = { ...defaults(), muted: false, volume: 0, order: 'shuffle' as const, loop: false }
  assert.deepEqual(parseVideo(persisted), persisted)
})

test('time memory is opt-in, bounded to selected videos, and respects changed duration', () => {
  const [a,b,c] = collect([local('a.mp4'),local('b.mp4'),local('c.mp4')])
  const prefs: VideoPrefs = { ...defaults(), last: a.id }
  assert.equal(remember(prefs, a.id, 8).positions.length, 0)
  const saved = remember({ ...prefs, rememberTime: true, focus: b.id }, a.id, 12500.5)
  assert.equal(resumeAt(parseVideo(saved), a.id, 24000), 12500.5)
  assert.equal(resumeAt(saved, a.id, 900), 0)
  assert.equal(resumeAt(saved, c.id, 24000), 0)
  assert.deepEqual(parseVideo({ ...saved, rememberTime: false }).positions, [])
  assert.deepEqual(parseVideo({ ...saved, positions: [[a.id, Infinity], [c.id, 34]] }).positions, [])
})

test('sequential and single playback stop or loop, shuffle visits each entry once', () => {
  const entries = ['a', 'b', 'c', 'd']
  const queue = buildQueue(entries, 'a', 'sequence')
  assert.equal(advance(queue, 'a', 'single', false), null)
  assert.equal(advance(queue, 'a', 'single', true), 'a')
  assert.equal(advance(queue, 'b', 'sequence', false), 'c')
  assert.equal(advance(queue, 'd', 'sequence', false), null)
  assert.equal(advance(queue, 'd', 'sequence', true), 'a')
  const shuffled = buildQueue(entries, 'b', 'shuffle')
  assert.equal(shuffled[0], 'b')
  assert.deepEqual([...shuffled].sort(), entries)
  assert.equal(advance(shuffled, shuffled[3], 'shuffle', false), null)
  assert.notEqual(advance(shuffled, shuffled[3], 'shuffle', true), shuffled[3])
  assert.equal(advance([], 'deleted', 'sequence', true), null)
})

test('contrast changes only beyond the brightness thresholds', () => {
  assert.equal(darkInk(210, 100, false), true)
  assert.equal(darkInk(210, 40, true), false)
  assert.equal(darkInk(150, 100, true), true)
  assert.equal(darkInk(150, 100, false), false)
})
