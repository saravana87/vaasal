import { StrictMode, useEffect } from 'react'
import type { ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
// One family for Tamil and English, with its width axis: the headings are set narrow and heavy.
import '@fontsource-variable/anek-tamil/wdth.css'
import './index.css'
import App from './App.tsx'

/** Tells the page the app has started (see the script in index.html). */
function Started({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.remove('wait')
  }, [])
  return children
}

// The home, about and gallery pages arrive with their HTML already in place
// (scripts/prerender.mjs). The app draws itself fresh over that copy rather
// than adopting it: the copy is in English and carries no date, and what the
// app draws depends on the reader's language and on today's date.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Started>
      <App />
    </Started>
  </StrictMode>,
)
