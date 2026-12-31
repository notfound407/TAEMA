import { useEffect, useMemo, useRef, useState } from 'react'
import type { Quote } from '../data/quotes'
import { libraryKey, readLibrary, visibleQuotes, type Library } from '../lib/quoteLibrary'

export function useQuoteLibrary() {
  const [library, setLibrary] = useState(() => {
    try { return readLibrary(localStorage.getItem(libraryKey)) }
    catch { return readLibrary(null) }
  })
  const [error, setError] = useState(false)
  const entries = useMemo(() => visibleQuotes(library), [library])
  function save(next: Library) {
    try {
      localStorage.setItem(libraryKey, JSON.stringify(next))
      setLibrary(next)
      setError(false)
      return true
    } catch {
      setError(true)
      return false
    }
  }
  return { library, entries, save, error }
}

export const QUOTE_ROTATION_MS = 30_000

/** Random order of quote indices; the first entry never equals `avoidFirst`. */
function shuffled(n: number, avoidFirst = -1) {
  const a = Array.from({ length: n }, (_, i) => i)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  if (n > 1 && a[0] === avoidFirst) [a[0], a[1]] = [a[1], a[0]]
  return a
}

interface Deck {
  order: number[]
  pos: number
}

const nextDeck = (d: Deck, size: number): Deck =>
  d.pos + 1 < d.order.length ? { order: d.order, pos: d.pos + 1 } : { order: shuffled(size, d.order[d.pos]), pos: 0 }

/**
 * Rotates automatically every 30 s through a shuffled deck: every quote is shown once before any
 * repeats, and a new deck never starts on the quote just shown. Independent of the timer and audio.
 * Ticks are skipped while the tab is hidden; on return, a quote that is already overdue rotates at once.
 * Handles 0 or 1 quotes without creating a timer.
 */
export function useQuoteDeck(enabled: boolean, quotes: Quote[]): Quote | null {
  const [deck, setDeck] = useState<Deck>(() => ({ order: shuffled(quotes.length), pos: 0 }))
  const [previous, setPrevious] = useState(quotes)
  if (quotes !== previous) {
    setPrevious(quotes)
    const order = shuffled(quotes.length)
    // Preview a newly added custom entry immediately.
    if (quotes[0]?.id.startsWith('custom-') && !previous.includes(quotes[0])) {
      const index = order.indexOf(0)
      ;[order[0], order[index]] = [order[index], order[0]]
    }
    setDeck({ order, pos: 0 })
  }
  const lastChange = useRef(Date.now())

  useEffect(() => {
    if (!enabled || quotes.length < 2) return
    lastChange.current = Date.now()
    const advance = () => {
      lastChange.current = Date.now()
      setDeck(d => nextDeck(d, quotes.length))
    }
    const id = window.setInterval(() => {
      if (!document.hidden) advance()
    }, QUOTE_ROTATION_MS)
    const onVisible = () => {
      if (!document.hidden && Date.now() - lastChange.current >= QUOTE_ROTATION_MS) advance()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, quotes])

  return quotes.length ? quotes[deck.order[deck.pos]] : null
}
