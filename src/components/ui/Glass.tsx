import { createContext, useContext, useEffect, useLayoutEffect, useId, useRef, useState, type ReactNode } from 'react'

/** Encode only the rounded rim. No screen capture, video reads or per-frame drawing. */
function rimMap(width: number, height: number, radius: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return
  const pixels = context.createImageData(width, height)
  const band = Math.min(16, radius * 0.62)
  for (let y = 0; y < height; y++) {
    const v = y + 0.5 - height / 2
    const dy = Math.max(0, Math.abs(v) - height / 2 + radius)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      pixels.data[i + 3] = 255
      const u = x + 0.5 - width / 2
      const dx = Math.max(0, Math.abs(u) - width / 2 + radius)
      if (!dx && dy <= radius - band) {
        pixels.data[i] = pixels.data[i + 1] = 128
        continue
      }
      const distance = Math.hypot(dx, dy)
      const t = Math.max(0, Math.min(1, (radius - distance) / band))
      const pull = distance ? 126 * (1 - t) ** 2 / distance : 0
      pixels.data[i] = 128 - Math.sign(u) * dx * pull
      pixels.data[i + 1] = 128 - Math.sign(v) * dy * pull
    }
  }
  context.putImageData(pixels, 0, 0)
  return canvas
}

export const LiquidControls = createContext(false)
export const LensStrength = createContext(26)

type Props = { children: ReactNode; className: string; strength?: number; radius?: number }

export function Glass({ children, className, strength: override, radius }: Props) {
  const intensity = useContext(LensStrength)
  const strength = override ?? intensity
  const ref = useRef<HTMLDivElement>(null)
  const id = 'lens' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const lastLight = useRef(0)
  const [map, setMap] = useState<{ url: string; width: number; height: number }>()
  // Refraction and pointer lighting are independent. Never add a displacement
  // texture under WebGL, even when the pointer light is moving.
  const surface = useRef<HTMLDivElement>(null)
  const light = useRef({ frame: 0, x: 0, y: 0 })
  const panel = className === 'panel'
  const liquid = useContext(LiquidControls)
  const lit = liquid && strength > 0
  function resetLight() {
    cancelAnimationFrame(light.current.frame)
    light.current.frame = 0
    surface.current?.removeAttribute('data-lit')
    if (panel && ref.current) ref.current.style.removeProperty('translate')
  }
  useLayoutEffect(() => {
    if (!lit) return
    const pending = light.current
    const layer = surface.current
    const el = ref.current
    return () => {
      cancelAnimationFrame(pending.frame)
      pending.frame = 0
      layer?.removeAttribute('data-lit')
      layer?.style.removeProperty('--light-x')
      layer?.style.removeProperty('--light-y')
      if (panel) el?.style.removeProperty('translate')
    }
  }, [lit, panel])

  function illuminate() {
    const point = light.current
    point.frame = 0
    const el = ref.current
    const layer = surface.current
    if (!el || !layer || document.documentElement.hasAttribute('data-resizing') ||
        el.closest('[data-reduced="true"], [data-basic="true"], [inert]')) return
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height) return
    const x = Math.max(0, Math.min(1, (point.x - box.left) / box.width))
    const y = Math.max(0, Math.min(1, (point.y - box.top) / box.height))
    layer.style.setProperty('--light-x', Math.round(x * box.width) + 'px')
    layer.style.setProperty('--light-y', Math.round(y * box.height) + 'px')
    if (!layer.hasAttribute('data-lit')) layer.setAttribute('data-lit', '')
    if (panel) el.style.translate = ((x - .5) * 3).toFixed(2) + 'px ' + ((y - .5) * 3).toFixed(2) + 'px'
  }

  const active = strength > 0 && !liquid && !radius

  useEffect(() => {
    if (!active || !ref.current || !window.ResizeObserver || !CSS.supports('backdrop-filter', 'url(#lens) blur(1px)')) return
    let generation = 0
    let url = ''
    const element = ref.current
    let lastWidth = -1
    let lastHeight = -1
    const redraw = () => {
      if (document.documentElement.hasAttribute('data-resizing')) return
      const w = element.offsetWidth
      const h = element.offsetHeight
      if (w === lastWidth && h === lastHeight) return
      lastWidth = w
      lastHeight = h
      const current = ++generation
      if (!w || !h || w * h > 400_000) {
        if (url) URL.revokeObjectURL(url)
        url = ''
        setMap(undefined)
        return
      }
      rimMap(w, h, Math.min(radius ?? Infinity, w / 2, h / 2))?.toBlob(blob => {
        if (!blob || current !== generation) return
        if (url) URL.revokeObjectURL(url)
        url = URL.createObjectURL(blob)
        setMap({ url, width: w, height: h })
      })
    }
    const observer = new ResizeObserver(redraw)
    observer.observe(element)
    window.addEventListener('still-resize-end', redraw)
    return () => {
      observer.disconnect()
      window.removeEventListener('still-resize-end', redraw)
      generation++
      if (url) URL.revokeObjectURL(url)
      setMap(undefined)
    }
  }, [radius, active])

  return (
    <div ref={ref} className={'glass ' + className}
      onPointerLeave={lit ? resetLight : undefined} onPointerCancel={lit ? resetLight : undefined}
      onPointerMove={!lit ? undefined : event => {
        // The shared renderer relights every visible slider and switch on a
        // window pointermove. Sample drawer hover only, never drag or touch.
        if (event.pointerType !== 'mouse' || event.buttons) return
        if (panel) {
          if (event.timeStamp - lastLight.current < 80) event.stopPropagation()
          else lastLight.current = event.timeStamp
        }
        const point = light.current
        point.x = event.clientX
        point.y = event.clientY
        if (!point.frame) point.frame = requestAnimationFrame(illuminate)
      }}>
      {map && active && (
        <svg width="0" height="0" aria-hidden="true" className="defs">
          <defs>
            <filter id={id} x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
              {/* Explicit pixel dimensions keep Chromium from shifting the entire surface. */}
              <feImage href={map.url} x="0" y="0" width={map.width} height={map.height} preserveAspectRatio="none" result="rim" />
              <feDisplacementMap in="SourceGraphic" in2="rim" scale={radius ? strength * .42 : strength} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
        </svg>
      )}
      <div ref={surface} aria-hidden="true" className="surface" style={map && active
        ? { backdropFilter: 'blur(var(--blur)) saturate(var(--sat)) url(#' + id + ')' }
        : undefined}>
        {lit && <span className="rim-flare" />}
      </div>
      {children}
    </div>
  )
}
