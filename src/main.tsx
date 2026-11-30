import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/pixelify-sans/700.css'
import '@fontsource/nunito/400.css'
import '@fontsource/nunito/600.css'
import '@fontsource/nunito/700.css'
import '@fontsource/nunito/800.css'
import './index.css'
import { App } from './App'

/** The faces the screens draw with: the pixel title and the body text, in the weights the first screens use. */
const FIRST_FONTS = ['700 1em "Pixelify Sans"', '400 1em Nunito', '600 1em Nunito', '700 1em Nunito', '800 1em Nunito']
/** The longest the first render waits for them on a slow connection, in milliseconds. */
const FONT_WAIT_MS = 1500

/**
 * Waits (briefly) for the fonts before the first render, so no text is laid out in a fallback face
 * and then jumps when the real one swaps in: a layout shift, one of Core Web Vitals. The page is the
 * intro's dark color meanwhile, so the wait doesn't show.
 */
function fontsReady(): Promise<void> {
  if (!document.fonts?.load) return Promise.resolve()
  const loaded = Promise.all(FIRST_FONTS.map((f) => document.fonts.load(f))).then(
    () => undefined,
    () => undefined,
  )
  return Promise.race([loaded, new Promise<void>((resolve) => setTimeout(resolve, FONT_WAIT_MS))])
}

void fontsReady().then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
)

// Development only: lets automated playtests drive the human seat from the browser console.
if (import.meta.env.DEV) {
  void import('./game/table').then((t) => {
    ;(window as unknown as { mahjitos: typeof t }).mahjitos = t
  })
}
