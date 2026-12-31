import assert from 'node:assert/strict'

export async function checkCloudMusic(page, url) {
  await page.addInitScript(() => {
    localStorage.setItem('still-focus:v2', JSON.stringify({v:2,prefs:{autoHide:false,splash:false}}))
    window.isTauri = true
    window.covers = 0
    window.song = { titleOnly:true, source:'網易雲音樂', title:'試聽曲', artist:'測試歌手' }
    window.__TAURI_INTERNALS__ = {
      metadata: { currentWindow: { label: 'main' } },
      async invoke(cmd) {
        if (cmd === 'music_status') return structuredClone(window.song)
        if (cmd === 'music_cover') { window.covers++; return null }
        return false
      },
    }
  })
  await page.goto(url)
  await page.getByText('試聽曲',{exact:true}).waitFor()
  assert.equal(await page.locator('.song-copy span').innerText(), '測試歌手')
  assert.equal(await page.locator('.song-buttons, .song-time').count(), 0)
  assert.equal(await page.evaluate(() => window.covers), 0)
  await page.route('https://p3.music.126.net/demo/1.jpg', route => route.fulfill({
    contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30"/>',
  }))
  await page.evaluate(() => Object.assign(window.song, {
    artwork: 'https://p3.music.126.net/demo/1.jpg', duration: 307173,
  }))
  await page.getByText('5:07', {exact:true}).waitFor()
  await page.waitForFunction(() => document.querySelector('.album-art img')?.naturalWidth > 0)
  assert.equal(await page.locator('.song-time, .song-buttons, .now-playing progress').count(), 0)
  await page.evaluate(() => { window.song = { titleOnly:true, source:'網易雲音樂', title:'另一首', artist:'測試歌手' } })
  await page.getByText('另一首',{exact:true}).waitFor()
  assert.equal(await page.locator('.album-art img, .song-duration').count(), 0)
  await page.evaluate(() => Object.assign(window.song, {
    titleOnly:false, playing:true, toggle:true, duration:90000, position:0, rate:1,
  }))
  await page.locator('.song-time').waitFor()
  assert.ok(await page.getByRole('button',{name:'暫停音樂'}).isEnabled())
  await page.evaluate(() => { window.song = null })
  await page.locator('.now-playing').waitFor({state:'detached'})
}
