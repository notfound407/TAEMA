import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { FavoritesProvider } from './hooks/useFavorites'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FavoritesProvider><App /></FavoritesProvider>
  </StrictMode>,
)
