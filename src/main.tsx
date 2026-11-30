import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/pixelify-sans/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './index.css'
import { App } from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Development only: lets automated playtests drive the human seat from the browser console.
if (import.meta.env.DEV) {
  void import('./game/table').then((t) => {
    ;(window as unknown as { mahjitos: typeof t }).mahjitos = t
  })
}
