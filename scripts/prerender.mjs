import { readFile, writeFile, mkdir, rm } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { base, localizedRoutes, render, routes } from '../.prerender/entry-server.js'

const origin = 'https://utilearning.com'
const template = await readFile('dist/index.html', 'utf8')
for (const path of [...localizedRoutes, '404/']) {
  const page = render(path)
  const output = template.replace('<div id="root"></div>', `<div id="root">${page.html}</div>`)
    .replace('<html lang="en">', `<html lang="${page.language}">`)
    .replace(/<title>.*?<\/title>/, `<title>${page.title}</title>`)
    .replace('</head>', `${page.head}</head>`)
  const file = path === '404/' ? 'dist/404.html' : join('dist', path, 'index.html')
  await mkdir(join(file, '..'), { recursive: true })
  await writeFile(file, output)
}

// Last commit date of the files a page is built from (needs full git history; omitted if unavailable).
const lastModified = (...files) => {
  try { return execFileSync('git', ['log', '-1', '--format=%cs', '--', ...files], { encoding: 'utf8' }).trim() || null }
  catch { return null }
}
const sources = path => {
  const article = path.match(/^blog\/(.+)\/$/)?.[1]
  if (article) {
    const name = { 'learning-mandarin-one-step-at-a-time': 'chino', 'understanding-before-the-answer': 'mastery', 'knowledge-should-be-a-shared-resource': 'public' }[article]
    return [`src/articles/${name}.en.md`, `src/articles/${name}.es.md`]
  }
  if (path === 'privacy/') return ['src/legal']
  return ['src/content.ts', 'src/App.tsx']
}
const entry = (loc, lastmod, alternates = []) => `<url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}${alternates.map(([lang, href]) => `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`).join('')}</url>`
const urls = []
for (const path of routes) {
  const en = `${origin}${base}${path}`, es = `${origin}${base}es/${path}`
  const alternates = [['en', en], ['es', es], ['x-default', en]]
  const lastmod = lastModified(...sources(path))
  urls.push(entry(en, lastmod, alternates), entry(es, lastmod, alternates))
}
urls.push(entry(`${origin}/chino-100-practice/`, lastModified('apps/chino-100-practice')))
for (const app of ['chino-100/', 'one-dsa/', 'one-dsa/dsa-mastery/']) urls.push(entry(`${origin}/${app}`))
await writeFile('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${urls.join('')}</urlset>`)
await writeFile('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}${base}sitemap.xml\n`)
await rm('.prerender', { recursive: true, force: true })
console.log(`Prerendered ${localizedRoutes.length} routes and the not-found page.`)
