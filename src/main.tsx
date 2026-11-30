import { StrictMode } from 'react'
import { hydrateRoot, createRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/playfair-display/latin-400.css'
import '@fontsource/playfair-display/latin-500.css'
import '@fontsource/playfair-display/latin-400-italic.css'
import './index.css'
import App from './App.tsx'
import { localizedPath, pathFromLocation, routes, splitPath } from './content'
import { savedLanguage } from './language'

const { language, path } = splitPath(pathFromLocation())
const preferred = savedLanguage()
if (preferred && preferred !== language && routes.includes(path)) {
  location.replace(localizedPath(path, preferred) + location.hash)
} else {
  const root = document.getElementById('root')!
  const app = (
    <StrictMode>
      <App />
    </StrictMode>
  )
  // Unknown URLs get a fallback page (404.html) that may not match this path's language, so render fresh.
  if (root.hasChildNodes() && routes.includes(path)) hydrateRoot(root, app)
  else {
    root.replaceChildren()
    createRoot(root).render(app)
  }
}
