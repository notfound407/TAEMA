import type { Prefs } from './storage'

function luma(color: string) {
  const rgb = parseInt(color.slice(1), 16)
  return (rgb >> 16) * .2126 + ((rgb >> 8) & 255) * .7152 + (rgb & 255) * .0722
}

// Project the label position onto the CSS gradient axis, including its direction.
export function paletteInk({ gradient, angle, colorA, colorB, brightness }: Prefs) {
  const a = luma(colorA)
  const b = gradient ? luma(colorB) : a
  const rad = angle * Math.PI / 180
  const x = Math.sin(rad) * 1.6
  const y = -Math.cos(rad)
  const span = Math.abs(x) + Math.abs(y)
  return (left: number, top: number) => {
    const t = .5 + ((left - .5) * x + (top - .5) * y) / span
    return (a + (b - a) * t) * brightness / 100 > 145
  }
}
