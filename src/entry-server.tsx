import { renderToString } from 'react-dom/server'
import App from './App'
import { base, localizedRoutes, routes } from './content'
import { pageHead } from './seo'

export { base, localizedRoutes, routes }
export function render(path: string) {
  return { html: renderToString(<App initialPath={path} />), ...pageHead(path) }
}
