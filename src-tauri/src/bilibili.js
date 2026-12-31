// The official player can ignore danmaku=0. Set its own switch once on initial load.
// Do not keep enforcing it: the user can turn comments back on during this video.
(() => {
  if (window === window.top || location.origin !== 'https://player.bilibili.com' ||
      location.pathname !== '/player.html' || new URLSearchParams(location.search).get('danmaku') !== '0') return

  const parentOrigin = location.ancestorOrigins?.[0]
  const localParent = parentOrigin === 'https://tauri.localhost' || parentOrigin === 'http://tauri.localhost'
  let reported = ''
  // Only report decoded video dimensions to this app's own page. Never send site data or account info.
  function report(video) {
    if (!(video instanceof HTMLVideoElement) || video.paused) return
    const { videoWidth: width, videoHeight: height } = video
    if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 16384)) return
    const size = width + 'x' + height
    if (size === reported) return
    reported = size
    window.parent.postMessage({ type: 'still-focus:resolution', width, height }, parentOrigin)
  }
  if (localParent) {
    const observe = event => report(event.target instanceof HTMLVideoElement
      ? event.target : document.querySelector('video'))
    for (const type of ['playing', 'loadedmetadata', 'resize', 'timeupdate']) {
      window.addEventListener(type, observe, true)
    }
    let checks = 0
    const watcher = setInterval(() => {
      report(document.querySelector('video'))
      if (++checks >= 80) clearInterval(watcher)
    }, 250)
    window.addEventListener('pagehide', () => clearInterval(watcher), { once: true })
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== parentOrigin ||
          event.data?.type !== 'still-focus:pause') return
      const video = document.querySelector('video')
      if (video instanceof HTMLVideoElement) video.pause()
    })
  }

  let checks = 0
  const timer = setInterval(() => {
    if (++checks >= 80) clearInterval(timer)
    const toggle = document.querySelector('input.bui-danmaku-switch-input[type="checkbox"]')
    if (!toggle || !document.querySelector('video')) return
    clearInterval(timer)
    if (toggle.checked) toggle.click()
  }, 200)
  const stop = () => clearInterval(timer)
  window.addEventListener('pagehide', stop, { once: true })
  window.addEventListener('pointerdown', event => {
    if (event.target.closest?.('.bui-danmaku-switch')) stop()
  }, true)
  window.addEventListener('keydown', event => {
    if (event.key === 'd' || event.key === 'D') stop()
  }, true)
})()
