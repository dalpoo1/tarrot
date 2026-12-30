import { createRoot } from 'react-dom/client'
import '@fontsource-variable/fraunces/full.css'
import '@fontsource-variable/fraunces/full-italic.css'
import '@fontsource-variable/plus-jakarta-sans/index.css'
import './styles/base.css'
import './styles/ui.css'
import App from './App'
import { useGame } from './store/game'

if (import.meta.env.DEV) {
  // Kait bantu untuk pengujian lokal (tidak ikut ke build produksi).
  ;(window as unknown as { __meja?: typeof useGame }).__meja = useGame
}

createRoot(document.getElementById('root')!).render(<App />)
