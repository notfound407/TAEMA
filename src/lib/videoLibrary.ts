export const VIDEO_KEY = 'still-focus:video:v1'
export const VIDEO_ACCEPT = 'video/*,.mp4,.m4v,.webm,.ogv,.mov,.mkv,.avi,.mpg,.mpeg,.3gp,.mts,.m2ts,.ts,.wmv'
const candidate = /\.(mp4|m4v|webm|ogv|mov|mkv|avi|mpg|mpeg|3gp|mts|m2ts|ts|wmv)$/i
const names = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' })

export type Order = 'single' | 'sequence' | 'shuffle'
export type Scene = 'focus' | 'rest'
export interface Track { id: string; label: string; file: File }

export interface VideoPrefs {
  v: 1
  volume: number
  muted: boolean
  order: Order
  loop: boolean
  rememberTime: boolean
  perPhase: boolean
  last: string
  focus: string
  rest: string
  positions: [string, number][]
}

export function defaults(): VideoPrefs {
  return { v: 1, muted: true, volume: 30, order: 'single', loop: true, rememberTime: false,
    perPhase: false, last: '', focus: '', rest: '', positions: [] }
}

// An identity is only a matching hint. It never grants access or becomes a URL.
function validLabel(label: unknown): label is string {
  return typeof label === 'string' && label.length > 0 && label.length <= 1024 &&
    !/[:\\\u0000-\u001f]/.test(label) && !label.split('/').some(p => !p || p === '.' || p === '..')
}

function checkedId(value: unknown): string {
  if (typeof value !== 'string' || value.length > 2200 || !value.startsWith('[')) return ''
  try {
    const parts = JSON.parse(value)
    if (Array.isArray(parts) && parts.length === 3 && validLabel(parts[0]) &&
      Number.isSafeInteger(parts[1]) && parts[1] > 0 && Number.isSafeInteger(parts[2])) return JSON.stringify(parts)
  } catch { /* Ignore malformed identities. */ }
  return ''
}

export function rememberedLabel(id: string): string {
  return checkedId(id) ? JSON.parse(id)[0] : ''
}

export function collect(files: Iterable<File>): Track[] {
  const unique = new Map<string, Track>()
  for (const file of files) {
    const label = file.webkitRelativePath || file.name
    if (!validLabel(label) || !file.size || (!candidate.test(file.name) && !file.type.startsWith('video/'))) continue
    const id = JSON.stringify([label, file.size, file.lastModified])
    unique.set(id, { id, label, file })
  }
  return [...unique.values()].sort((a, b) => names.compare(a.label, b.label))
}

export function parseVideo(value: unknown): VideoPrefs {
  const prefs = defaults()
  if (!value || typeof value !== 'object') return prefs
  const raw = value as Record<string, unknown>
  if (raw.v !== 1) return prefs
  for (const key of ['muted', 'loop', 'rememberTime', 'perPhase'] as const) {
    if (typeof raw[key] === 'boolean') prefs[key] = raw[key]
  }
  if (typeof raw.volume === 'number' && Number.isInteger(raw.volume) && raw.volume >= 0 && raw.volume <= 100) {
    prefs.volume = raw.volume
  }
  if (raw.order === 'sequence' || raw.order === 'shuffle') prefs.order = raw.order
  for (const key of ['last', 'focus', 'rest'] as const) prefs[key] = checkedId(raw[key])
  if (prefs.rememberTime && Array.isArray(raw.positions)) {
    const allowed = new Set([prefs.last, prefs.focus, prefs.rest].filter(Boolean))
    for (const item of raw.positions.slice(0, 3)) {
      if (!Array.isArray(item) || !allowed.has(item[0]) || !Number.isFinite(item[1]) || item[1] <= 0) continue
      allowed.delete(item[0])
      prefs.positions.push([item[0], item[1]])
    }
  }
  return prefs
}

export function remember(prefs: VideoPrefs, id: string, time: number): VideoPrefs {
  const positions = [[id, time], ...prefs.positions.filter(([key]) => key !== id)]
  return parseVideo({ ...prefs, positions })
}

export function resumeAt(prefs: VideoPrefs, id: string, duration: number) {
  const position = prefs.positions.find(([key]) => key === id)?.[1] ?? 0
  return prefs.rememberTime && Number.isFinite(duration) && position < duration - .5 ? position : 0
}

export function loadVideo(): VideoPrefs {
  try {
    const raw = localStorage.getItem(VIDEO_KEY)
    return raw && raw.length < 20000 ? parseVideo(JSON.parse(raw)) : defaults()
  } catch { return defaults() }
}

export function saveVideo(prefs: VideoPrefs) {
  try { localStorage.setItem(VIDEO_KEY, JSON.stringify(parseVideo(prefs))) }
  catch { /* Playback still works without persistent storage. */ }
}

export function buildQueue(ids: string[], current: string, order: Order): string[] {
  if (order !== 'shuffle') return [...ids]
  const others = ids.filter(id => id !== current)
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[others[i], others[j]] = [others[j], others[i]]
  }
  return ids.includes(current) ? [current, ...others] : others
}

export function advance(queue: string[], id: string, order: Order, loop: boolean): string | null {
  const i = queue.indexOf(id)
  if (i < 0) return null
  if (order === 'single') return loop ? id : null
  return queue[i + 1] ?? (loop ? queue[0] : null)
}

/** Two thresholds prevent frequent text color changes as exposure varies. */
export function darkInk(sample: number, brightness: number, previouslyDark: boolean) {
  return sample * brightness / 100 > (previouslyDark ? 132 : 166)
}
