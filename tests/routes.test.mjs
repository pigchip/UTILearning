import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

test('production article deep links contain rendered content and canonical metadata', async () => {
  const html = await readFile('dist/blog/knowledge-should-be-a-shared-resource/index.html', 'utf8')
  assert.match(html, /Knowledge should be a shared resource/)
  assert.match(html, /Open code needs clear rights/)
  assert.match(html, /rel="canonical" href="https:\/\/utilearning.com\/blog\/knowledge-should-be-a-shared-resource\/"/)
  assert.doesNotMatch(html, /<div id="root"><\/div>/)
})

test('all project detail routes expose distinct public app destinations', async () => {
  for (const [slug, live] of [['chino-100', 'chino-100/'], ['one-dsa', 'one-dsa/'], ['dsa-mastery', 'one-dsa/dsa-mastery/']]) {
    const html = await readFile(`dist/projects/${slug}/index.html`, 'utf8')
    assert.ok(html.includes(`href="https://utilearning.com/${live}"`))
    if (slug === 'chino-100') {
      assert.doesNotMatch(html, /github\.com\/pigchip\/chino/)
      assert.match(html, /source repository remains private/)
    } else assert.match(html, /Explore the code/)
  }
  const missing = await readFile('dist/404.html', 'utf8')
  assert.match(missing, /name="robots" content="noindex"/)
})

test('privacy policy is prerendered, linked from the footer, and in the sitemap', async () => {
  const html = await readFile('dist/privacy/index.html', 'utf8')
  assert.match(html, /<h1>Privacy policy<\/h1>/)
  assert.match(html, /No personal data/)
  assert.match(html, /contact@utilearning\.com/)
  assert.match(await readFile('dist/index.html', 'utf8'), /href="\/privacy\/"/)
  assert.match(await readFile('dist/sitemap.xml', 'utf8'), /https:\/\/utilearning\.com\/privacy\//)
})

test('every page is prerendered in English and Spanish with reciprocal hreflang, SEO-sized meta and valid JSON-LD', async () => {
  const sitemap = await readFile('dist/sitemap.xml', 'utf8')
  const localized = [...sitemap.matchAll(/<url><loc>https:\/\/utilearning\.com\/([^<]*)<\/loc>(?:<lastmod>[^<]*<\/lastmod>)?<xhtml:link/g)].map(m => m[1])
  assert.ok(localized.length >= 20 && localized.includes('es/') && localized.includes('es/privacy/'))
  for (const path of localized) {
    const html = await readFile(`dist/${path}index.html`, 'utf8')
    const language = path.startsWith('es/') ? 'es' : 'en'
    const english = path.replace(/^es\//, '')
    assert.match(html, new RegExp(`<html lang="${language}">`), path)
    assert.ok(html.includes(`<link rel="canonical" href="https://utilearning.com/${path}">`), path)
    assert.ok(html.includes(`hreflang="en" href="https://utilearning.com/${english}"`), path)
    assert.ok(html.includes(`hreflang="es" href="https://utilearning.com/es/${english}"`), path)
    assert.ok(html.includes(`hreflang="x-default" href="https://utilearning.com/${english}"`), path)
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, path)
    const title = html.match(/<title>(.*?)<\/title>/)[1]
    const description = html.match(/<meta name="description" content="([^"]*)"/)[1]
    assert.ok(title.length <= 65, `${path} title is ${title.length} chars`)
    assert.ok(description.length >= 50 && description.length <= 160, `${path} description is ${description.length} chars`)
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
    assert.ok(graph.some(node => node['@type'] === (english === '' ? 'WebSite' : 'BreadcrumbList')), path)
    if (language === 'es') assert.doesNotMatch(html.match(/<main[\s\S]*<\/main>/)[0], /href="\/(blog|projects|privacy)\//, `${path} links to English pages`)
  }
  assert.match(sitemap, /<loc>https:\/\/utilearning\.com\/chino-100-practice\/<\/loc>/)
  assert.match(sitemap, /<loc>https:\/\/utilearning\.com\/one-dsa\/dsa-mastery\/<\/loc>/)
})
