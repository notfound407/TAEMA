// Runs only on the native video surface. All playback and quality selection stay with Bilibili.
(() => {
  if (window !== window.top || location.origin !== 'https://www.bilibili.com' ||
      !location.pathname.startsWith('/video/')) return

  // Relay only a bounded display size or the bar shortcut. The child has no desktop IPC.
  function signal(value) {
    const original = document.title
    document.title = value
    setTimeout(() => { if (document.title === value) document.title = original }, 80)
  }
  let size = ''
  function report(event) {
    const video = event.target
    if (!(video instanceof HTMLVideoElement) || video.paused || !video.videoWidth || !video.videoHeight) return
    const next = video.videoWidth + 'x' + video.videoHeight
    if (size !== next) {
      size = next
      signal('STILL-SIZE:' + size)
    }
  }
  for (const name of ['playing', 'resize', 'timeupdate']) window.addEventListener(name, report, true)
  let web = false
  let comments = false
  let tries = 0
  const timer = setInterval(() => {
    const button = document.querySelector('.bpx-player-ctrl-web')
    if (!web && button && document.querySelector('.bpx-player-container video')) {
      web = true
      if (!button.classList.contains('bpx-state-entered') && !document.body.classList.contains('webscreen-fix')) {
        button.click()
      }
    }
    const toggle = document.querySelector('input.bui-danmaku-switch-input[type="checkbox"]')
    if (!comments && toggle) {
      comments = true
      if (toggle.checked) toggle.click()
    }
    if ((web && comments) || ++tries >= 125) clearInterval(timer)
  }, 200)
  window.addEventListener('pagehide', () => clearInterval(timer), {once:true})
  window.addEventListener('pointerdown', e => {
    if (e.target.closest?.('.bui-danmaku-switch')) comments = true
    if (e.target.closest?.('.bpx-player-ctrl-web')) web = true
  }, true)
  window.addEventListener('keydown', e => {
    if (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey ||
        e.target.isContentEditable || e.target.closest?.('input,textarea,select')) return
    if (e.key.toLowerCase() === 'd') comments = true
    if (e.key.toLowerCase() === 'h') {
      e.preventDefault()
      e.stopPropagation()
      signal('STILL-BAR')
    }
  }, true)
})()
