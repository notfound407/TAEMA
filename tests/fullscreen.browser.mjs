/** Run against a fresh preview page in an isolated browser context. No native calls. */
import assert from 'node:assert/strict'

export async function checkFullscreen(page, url) {
  await page.addInitScript(() => {
    window.isTauri = true
    window.transitions = []
    window.full = false
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      async invoke(cmd, args) {
        if (cmd === 'music_status') return {
          source: 'Apple Music', title: 'Test', artist: 'Artist', playing: true, duration: 0,
        }
        if (cmd === 'music_cover') return null
        if (cmd.endsWith('|is_fullscreen')) return window.full
        if (cmd.endsWith('|set_fullscreen')) {
          if (window.rejectNext) {
            window.rejectNext = false
            throw Error('Rejected')
          }
          window.transitions.push(args.value)
          window.full = args.value
          window.dispatchEvent(new Event('resize'))
          await new Promise(resolve => setTimeout(resolve, 40))
        }
        return false
      },
    }
    localStorage.setItem('still-focus:v2', JSON.stringify({ v: 2, prefs: { splash: false, autoHide: false } }))
  })
  await page.goto(url)
  await page.locator('.now-playing').waitFor()
  const settled = () => page.waitForFunction(() => !document.documentElement.hasAttribute('data-resizing'))
  await page.evaluate(() => { window.rejectNext = true })
  await page.keyboard.press('F11')
  await settled()
  assert.equal(await page.locator('[aria-label="進入全螢幕"]').count(), 1)
  await page.keyboard.down('F11')
  await page.keyboard.down('F11')
  await page.keyboard.up('F11')
  await settled()
  for (const width of [1920, 1366, 970, 760]) {
    await page.setViewportSize({ width, height: Math.round(width * .625) })
    await page.waitForFunction(() => document.querySelector('header[data-fullscreen=true]'))
    const [offset, gap] = await page.evaluate(() => {
      const music = document.querySelector('.now-playing').getBoundingClientRect()
      const tools = document.querySelector('.nav-tools').getBoundingClientRect()
      return [music.left + music.width / 2 - innerWidth / 2, tools.left - music.right]
    })
    assert.ok(Math.abs(offset) < 1 && gap > 0)
  }
  await page.keyboard.press('Escape')
  await settled()
  await page.evaluate(() => {
    for (let i = 0; i < 2; i++) window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F11' }))
  })
  await page.waitForFunction(() => window.transitions.length >= 4)
  await settled()
  assert.deepEqual(await page.evaluate(() => window.transitions), [true, false, true, false])
  assert.equal(await page.locator('.music-pulse').count(), 0)
  assert.equal(await page.locator('.window-controls').isVisible(), true)
}
