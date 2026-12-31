export interface Film {
  platform: 'YouTube' | 'Bilibili'
  id: string
  title: string
  start: number
  part?: number
}

export const films: Film[] = [
  { platform: 'YouTube', id: 'TuTzuVDeGAc', title: '橫濱港未來夜景', start: 1055 },
  { platform: 'YouTube', id: 'Yz-mnZjab6s', title: '夏日海景', start: 0 },
  { platform: 'YouTube', id: '7JPTlqRRf1w', title: '東京日出', start: 0 },
]

// Launch URLs may only open the three original presets. Imports need an explicit action.
export function readFilm(url: URL) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  const id = url.searchParams.get('youtube')
  return films.find(film => film.id === id) ?? null
}

function seconds(raw: string) {
  if (/^\d{1,9}(?:\.\d+)?$/.test(raw)) return Math.floor(Number(raw))
  const time = /^(?:(\d{1,5})h)?(?:(\d{1,5})m)?(?:(\d{1,9})s)?$/i.exec(raw)
  return time ? Number(time[1] || 0) * 3600 + Number(time[2] || 0) * 60 + Number(time[3] || 0) : 0
}

export function parseFilm(input: string): Film | null {
  if (input.length > 4096) return null
  let url: URL
  try { url = new URL(input.trim()) } catch { return null }
  if (!['https:', 'http:'].includes(url.protocol) || url.port || url.username || url.password) return null
  const { hostname, pathname, searchParams: params } = url
  const start = seconds(params.get('t') ?? params.get('start') ?? new URLSearchParams(url.hash.slice(1)).get('t') ?? '')
  if (['bilibili.com', 'www.bilibili.com', 'm.bilibili.com'].includes(hostname)) {
    const id = /^\/video\/(BV[a-zA-Z0-9]{10}|av[1-9]\d{0,15})\/?$/.exec(pathname)?.[1]
    if (!id) return null
    const p = params.get('p') ?? ''
    const part = /^[1-9]\d{0,4}$/.test(p) ? Number(p) : 1
    return { platform: 'Bilibili', id, part, start, title: id + (part > 1 ? ' · P' + part : '') }
  }
  let id: string | null | undefined
  if (hostname === 'youtu.be') id = /^\/([^/]+)\/?$/.exec(pathname)?.[1]
  else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'].includes(hostname)) {
    id = pathname === '/watch' ? params.get('v') : /^\/(?:shorts|live|embed)\/([^/]+)\/?$/.exec(pathname)?.[1]
  }
  if (!id || !/^[\w-]{11}$/.test(id)) return null
  return { platform: 'YouTube', id, start, title: films.find(f => f.id === id)?.title ?? id }
}

export function embedUrl({ platform, id, start, part }: Film) {
  if (platform === 'Bilibili') {
    const url = new URL('https://player.bilibili.com/player.html')
    const params = url.searchParams
    if (id.startsWith('BV')) params.set('bvid', id)
    else params.set('aid', id.slice(2))
    params.set('p', String(part ?? 1))
    if (start) params.set('t', String(start))
    params.set('danmaku', '0')
    params.set('autoplay', '0')
    return url.href
  }
  return 'https://www.youtube.com/embed/' + id + (start ? '?start=' + start : '')
}

export function watchUrl({ platform, id, start, part }: Film) {
  if (platform === 'Bilibili') {
    const url = new URL('https://www.bilibili.com/video/' + id + '/')
    if (part && part > 1) url.searchParams.set('p', String(part))
    if (start) url.searchParams.set('t', String(start))
    return url.href
  }
  return 'https://www.youtube.com/watch?v=' + id + (start ? '&t=' + start + 's' : '')
}
