import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { FAVORITES_KEY, loadFavorites, saveFavorites } from '../lib/favorites'
import type { Film } from '../lib/youtube'

const Favorites = createContext<{ items: Film[]; commit: (next: Film[]) => boolean } | null>(null)

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState(() => loadFavorites())
  useEffect(() => {
    const reload = (e: StorageEvent) => {
      if (e.key === null || e.key === FAVORITES_KEY) setItems(loadFavorites())
    }
    window.addEventListener('storage', reload)
    return () => window.removeEventListener('storage', reload)
  }, [])
  function commit(next: Film[]) {
    if (!saveFavorites(next)) return false
    setItems(next)
    return true
  }
  return <Favorites.Provider value={{ items, commit }}>{children}</Favorites.Provider>
}

export function useFavorites() {
  const value = useContext(Favorites)
  if (!value) throw Error('Missing FavoritesProvider')
  return value
}
