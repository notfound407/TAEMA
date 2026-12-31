// Coordinates are fractions of viewport height. Wrap beyond both edges.
export function fall(origin: number, speed: number, seconds: number) {
  return (origin + .06 + seconds * speed) % 1.12 - .06
}

export function shimmer(seconds: number, phase: number) {
  return .18 + .12 * Math.sin(seconds * (2 + .14 * phase) + phase)
}
