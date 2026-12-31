import { useEffect, useState } from 'react'

// Leave a marker until the WebView has painted several frames. If shader
// linking hangs, the next launch stays in CSS mode until explicitly retried.
const marker = 'still-focus:glass-starting'

function accelerated() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: true })
    if (!gl) return false
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    const renderer = gl.getParameter(info?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return !/swiftshader|llvmpipe|software|basic render|warp\b/i.test(renderer)
  } catch { return false }
}

export function useGlassStartup(enabled: boolean, waiting: boolean, save: (enabled: boolean) => void) {
  const [blocked, block] = useState(() => {
    try { return localStorage.getItem(marker) === '1' } catch { return false }
  })
  const [unavailable, setUnavailable] = useState(false)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    if (!enabled || waiting || blocked) { setReady(false); return }
    let frame = 0
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(marker, '1') } catch { /* storage unavailable */ }
      if (!accelerated()) {
        setUnavailable(true)
        try { localStorage.removeItem(marker) } catch { /* optional */ }
        return
      }
      setUnavailable(false)
      setReady(true)
      let remaining = 12
      function painted() {
        if (--remaining) frame = requestAnimationFrame(painted)
        else try { localStorage.removeItem(marker) } catch { /* optional */ }
      }
      frame = requestAnimationFrame(painted)
    }, 300)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      try { localStorage.removeItem(marker) } catch { /* optional */ }
    }
  }, [enabled, waiting, blocked])
  return {
    hint: blocked ? '上次啟動中斷，已切回高斯模糊' :
      enabled && unavailable ? '無可用的 WebGL2 硬體加速，已切回高斯模糊' : undefined,
    active: enabled && !blocked && ready, checked: enabled && !blocked,
    toggle: (on: boolean) => { block(false); save(on) },
  }
}
