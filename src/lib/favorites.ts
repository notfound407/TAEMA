import { films, parseFilm, watchUrl, type Film } from './youtube'

export const FAVORITES_KEY = 'still-focus:favorites:v1'
export const TITLE_LIMIT = 80
type Reader = Pick<Storage, 'getItem'>

export function loadFavorites(store?: Reader): Film[] {
  try {
    const raw = (store ?? window.localStorage).getItem(FAVORITES_KEY)
    if (!raw) return films
    const data: unknown = JSON.parse(raw)
    if (!data || typeof data !== 'object' || !('v' in data) || data.v !== 1 ||
        !('items' in data) || !Array.isArray(data.items)) return films
    const found = new Map<string, Film>()
    for (const row of data.items) {
      if (typeof row?.url !== 'string' || typeof row.title !== 'string') continue
      const film = parseFilm(row.url)
      const title = row.title.trim()
      if (film && title && title.length <= TITLE_LIMIT) found.set(watchUrl(film), { ...film, title })
    }
    return [...found.values()]
  } catch { return films }
}

// The canonical URL includes the part and start point, but never tracking parameters.
export function withFavorite(items: Film[], film: Film, name: string) {
  const next = { ...film, title: name.trim().slice(0, TITLE_LIMIT) || film.title }
  const index = items.findIndex(item => watchUrl(item) === watchUrl(film))
  return index < 0 ? [next, ...items] : items.map((item, i) => i === index ? next : item)
}

export function saveFavorites(items: Film[], store?: Reader & Pick<Storage, 'setItem'>) {
  try {
    const db = store ?? window.localStorage
    const raw = JSON.stringify({ v: 1, items: items.map(f => ({ url: watchUrl(f), title: f.title })) })
    db.setItem(FAVORITES_KEY, raw)
    return db.getItem(FAVORITES_KEY) === raw
  } catch { return false }
}
