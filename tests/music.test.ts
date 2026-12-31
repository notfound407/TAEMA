import test from 'node:test'
import assert from 'node:assert/strict'
import { musicFailure, positionAt, musicTime, type Track } from '../src/lib/music.ts'

test('music failures distinguish IPC, OS permission and runtime errors', () => {
  assert.equal(musicFailure('music_status not allowed. Permissions associated with this command: allow-music-status'), 'ipc')
  assert.equal(musicFailure('Windows denied'), 'denied')
  assert.equal(musicFailure('WinRT unavailable'), 'runtime')
  assert.equal(musicFailure('Media unavailable'), 'unavailable')
})

const track: Track = {
  title: 'Test', source: 'Apple Music', album: '', artist: '', previous: true, next: true, toggle: true,
  position: 3000, duration: 120000, playing: true, updated: 5000, rate: 1,
}
test('media position follows the session clock and playback speed, freezes on pause', () => {
  assert.equal(positionAt(track, 8000, 6000), 6000)
  assert.equal(positionAt({ ...track, rate: 2 }, 8000, 6000), 9000)
  assert.equal(positionAt({ ...track, playing: false }, 8000, 6000), 3000)
  assert.equal(positionAt(track, 999999, 6000), 120000)
})
test('missing and stale media timelines never show fictitious lengths', () => {
  assert.equal(positionAt({ ...track, duration: 0 }, 8000, 6000), 0)
  assert.equal(positionAt(track, 200000, 199000), 4000)
  assert.equal(musicTime(61009), '1:01')
})
