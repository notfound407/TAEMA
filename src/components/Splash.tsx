import { useLayoutEffect, useRef } from 'react'
import { fall, shimmer } from '../lib/sakura'
import './sakura.css'

const tau = 2 * Math.PI
const rand = Math.random

function sprite(color: string, single: boolean) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 120
  const c = tile.getContext('2d')!
  c.translate(60, single ? 28 : 60)
  if (single) c.scale(1.25, -1.25)
  for (let i = 0; i < (single ? 1 : 5); i++) {
    const tint = c.createRadialGradient(0, 0, 1, 0, 0, 56)
    tint.addColorStop(0, color + '66')
    tint.addColorStop(.58, color + 'f5')
    tint.addColorStop(1, '#ffffffda')
    c.fillStyle = tint
    c.beginPath()
    c.moveTo(0, 3)
    c.bezierCurveTo(-12, -4, -36, -42, -7, -54)
    c.quadraticCurveTo(-4, -56, 0, -47)
    c.quadraticCurveTo(5, -55, 8, -54)
    c.bezierCurveTo(35, -44, 17, -6, 0, 3)
    c.fill()
    c.strokeStyle = '#fff9'
    c.stroke()
    for (let j = -2; j <= 2; j++) {
      c.beginPath()
      c.moveTo(0, 0)
      c.quadraticCurveTo(j * 8, -24, j * 6, -42)
      c.strokeStyle = '#ffffff38'
      c.stroke()
      if (!single) {
        c.fillStyle = '#fff2ce'
        c.beginPath()
        c.arc(j * 4, -14 + j * j, 1.5, 0, tau)
        c.fill()
      }
    }
    c.rotate(tau / 5)
  }
  return tile
}

function paint(root: HTMLDialogElement, light: boolean, quiet: boolean) {
  const [far, near, sky] = root.querySelectorAll('canvas')
  const w = root.clientWidth, h = root.clientHeight
  const unit = Math.min(w / 1150, h / 730) ** .72
  const dpi = Math.min(devicePixelRatio, 2, 2200 / w)
  function layer(canvas: HTMLCanvasElement, height: number) {
    canvas.width = Math.ceil(w * dpi)
    canvas.height = Math.ceil(height * dpi)
    const ctx = canvas.getContext('2d')!
    ctx.scale(dpi, dpi)
    return ctx
  }
  const colors = light ? ['#c65383','#ee759d','#ffacc0','#fcd4db','#fff0ed'] :
    ['#142d91','#305fea','#8881fc','#7acaff','#daeaff']
  const flowers = colors.map(color => sprite(color, false))
  const petalColors = light ? ['#df6987', '#f68ba4', '#ffafbd', '#ec8199'] :
    ['#588afa', '#aba1ff', '#96d9ff', '#d7ebff']
  const petals = petalColors.map(color => sprite(color, true))
  const back = layer(far, h * .66), front = layer(near, h * .66)
  const c = layer(sky, h)
  for (let i = 0; i < 3900; i++) {
    const z = i / 3900, x = rand()
    const depth = .19 + .91 * (x - .5) ** 2 + .054 * Math.sin(x * 25) + .034 * Math.cos(x * 53)
    const y = depth * rand() ** 1.95 * (1 + rand() * .48)
    const ctx = z < .78 ? back : front
    const size = (5 + 33 * z ** 4) * (.45 + rand()) * unit
    ctx.save()
    ctx.translate(w * x + unit * 12 * Math.sin(y * 39), h * y)
    ctx.rotate(rand() * tau)
    ctx.scale(1, .42 + rand() * .58)
    ctx.globalAlpha = (.16 + .68 * rand()) * (.48 + z * .52)
    ctx.drawImage(flowers[Math.floor(rand() * (z < .78 ? 3 : 5))], -size/2, -size/2, size, size)
    ctx.restore()
  }
  const stars = Array.from({ length: 470 }, () => ({
    x: rand() * w, y: rand() * 1.12 - .06, radius: (.5 + rand() ** 5 * 1.28) * unit,
    speed: .036 + rand() * .058, phase: rand() * tau,
  }))
  const drift = Array.from({ length: 126 }, (_, i) => {
    const bloom = i % 7 === 0
    const z = rand()
    const tiles = bloom ? flowers.slice(1, 4) : petals
    return {
      x: rand() * w, y: i % 4 === 0 ? rand() * .2 : rand() * 1.12 - .06,
      z, phase: rand() * tau, flip: rand() * tau,
      speed: .066 + .079 * z + .028 * rand(),
      size: (bloom ? 14 + 20 * z : 12 + 31 * z ** 1.6) * unit,
      tile: tiles[Math.floor(rand() * tiles.length)], bloom,
    }
  }).sort((a, b) => a.z - b.z)
  let id = 0
  const start = performance.now()
  function frame(now: number) {
    const t = (now - start) / 1000
    c.clearRect(0, 0, w, h)
    c.fillStyle = light ? '#a36b62' : '#d5e9ff'
    for (const star of stars) {
      const { x, radius: r, phase } = star
      const y = h * fall(star.y, star.speed, t)
      c.globalAlpha = shimmer(t, phase)
      c.beginPath()
      if (r > 1.48 * unit) {
        c.moveTo(x, y - r * 4)
        for (let k = 1; k <= 4; k++) {
          const a = k * tau / 4
          c.quadraticCurveTo(x, y, x + Math.sin(a) * r * 3, y - Math.cos(a) * r * 4)
        }
      } else {
        c.arc(x, y, r, 0, tau)
      }
      c.fill()
    }
    for (const item of drift) {
      const { z, phase, flip, size, tile, bloom } = item
      const angle = t * (.86 + z * .56) + phase
      const x = item.x + unit * ((18 + 34 * z) * Math.sin(angle) + 18 * Math.sin(t * .8 + flip))
      const y = fall(item.y, item.speed, t)
      // Let the petals pass behind the inscription without obscuring it.
      const distance = Math.hypot((x / w - .5) * 3.6, (y - .65) * 7)
      const visibility = .16 + .84 * Math.min(1, Math.max(0, (distance - .52) * 1.9))
      c.save()
      c.translate(x, h * y)
      c.rotate(phase + Math.sin(angle) * .91 + t * (flip < Math.PI ? .51 : -.51))
      const tilt = Math.cos(flip + t * 1.62)
      c.scale(bloom ? .78 + .21 * tilt : .35 + .65 * Math.abs(tilt), 1)
      c.globalAlpha = (.46 + .48 * z) * visibility
      if (z > .95) c.filter = 'blur(1.25px)'
      c.drawImage(tile, -size/2, -size/2, size, size)
      c.restore()
    }
    if (!quiet) id = requestAnimationFrame(frame)
  }
  frame(start)
  return () => cancelAnimationFrame(id)
}

export function Splash({ light, quiet, done }: { light: boolean, quiet: boolean, done: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const root = ref.current!
    const timer = window.setTimeout(done, quiet ? 1100 : 5500)
    let stop: (() => void) | undefined
    try {
      root.showModal()
      stop = paint(root, light, quiet)
    } catch {
      done()
    }
    return () => {
      clearTimeout(timer)
      stop?.()
      root.close()
    }
  }, [light, quiet, done])
  return <dialog ref={ref} className="sakura" data-light={light} data-still={quiet}
    aria-label="Still Focus，點擊或按 Escape 跳過" onClick={done} onCancel={done}
    onAnimationEnd={e => { if (e.target === e.currentTarget && e.animationName === 'sakura-cycle') done() }}
    onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); done() } }}>
    <canvas /><canvas /><canvas />
    <span>Still Focus</span>
  </dialog>
}
