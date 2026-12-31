import { quotes, type Quote } from '../data/quotes'

export const libraryKey = 'still-focus.quotes.v1'
export const textLimit = 80
export const authorLimit = 24
export interface Library { version: 1; hidden: string[]; custom: Quote[] }

export function customQuote(text: string, author: string): Quote {
  return { id: 'custom-' + crypto.randomUUID(), text: text.trim(), author: author.trim() }
}

export function readLibrary(raw: string | null): Library {
  const result: Library = { version: 1, hidden: [], custom: [] }
  try {
    const data = JSON.parse(raw ?? 'null')
    if (data?.version !== 1 || !Array.isArray(data.hidden) || !Array.isArray(data.custom)) return result
    result.hidden = quotes.filter(q => data.hidden.includes(q.id)).map(q => q.id)
    const seen = new Set<string>()
    for (const item of data.custom) {
      const { id, text, author } = item ?? {}
      if (typeof id !== 'string' || !/^custom-[a-f0-9-]{36}$/.test(id) || seen.has(id)
        || typeof text !== 'string' || !text.trim() || text.length > textLimit
        || typeof author !== 'string' || author.length > authorLimit) continue
      seen.add(id)
      result.custom.push({ id, text: text.trim(), author: author.trim() })
    }
  } catch { /* Malformed storage leaves the built-in list intact. */ }
  return result
}

export function visibleQuotes({ custom, hidden }: Library) {
  return [...custom, ...quotes.filter(q => !hidden.includes(q.id))]
}
