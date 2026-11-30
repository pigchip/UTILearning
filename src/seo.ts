import { articles, languages, localizedPath, origin, pageMeta, projects, routes, splitPath, text } from './content'
import type { Language } from './content'

const author = { '@type': 'Person', name: 'Andrés Miguel Guzmán Cruz', url: 'https://github.com/pigchip' }
const organization = {
  '@type': 'Organization', '@id': `${origin}/#organization`, name: 'UTILearning', url: `${origin}/`,
  logo: { '@type': 'ImageObject', url: `${origin}/images/utilearning-logo-512.png`, width: 512, height: 512 },
  sameAs: ['https://github.com/pigchip/UTILearning'],
}
const ogImage = `${origin}/images/og-utilearning.png`
const ogLocale: Record<Language, string> = { en: 'en_US', es: 'es_LA' }
const url = (path: string, language: Language) => origin + localizedPath(path, language)
const escape = (value: string) => value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)

function breadcrumbs(language: Language, items: { name: string; path: string }[]) {
  const trail = [{ name: text('Home', 'Inicio')[language], path: '' }, ...items]
  return { '@type': 'BreadcrumbList', itemListElement: trail.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, item: url(item.path, language) })) }
}

function structuredData(path: string, language: Language, title: string, description: string) {
  const canonical = url(path, language)
  const project = projects.find(p => path === `projects/${p.id}/`)
  const article = articles.find(a => path === `blog/${a.slug}/`)
  if (path === '') return [organization, {
    '@type': 'WebSite', '@id': `${origin}/#website`, url: `${origin}/`, name: 'UTILearning', description,
    inLanguage: [...languages], publisher: { '@id': organization['@id'] },
  }]
  if (project) return [{
    '@type': 'SoftwareApplication', name: project.name, description, url: project.live, image: `${origin}/images/${project.image}`,
    applicationCategory: 'EducationalApplication', operatingSystem: 'Web browser', isAccessibleForFree: true,
    inLanguage: project.id.startsWith('chino-100') ? ['es', 'zh'] : ['en'],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: organization,
  }, breadcrumbs(language, [{ name: project.name, path }])]
  if (article) return [{
    '@type': 'BlogPosting', headline: article.title[language], description, inLanguage: language,
    datePublished: article.published, dateModified: article.updated, author, publisher: organization,
    image: ogImage, mainEntityOfPage: canonical,
  }, breadcrumbs(language, [{ name: 'Blog', path: 'blog/' }, { name: article.title[language], path }])]
  if (path === 'blog/') return [{ '@type': 'Blog', name: title, description, url: canonical, inLanguage: language, publisher: organization }, breadcrumbs(language, [{ name: 'Blog', path }])]
  return [breadcrumbs(language, [{ name: title.replace(/ · UTILearning$/, ''), path }])]
}

/** Everything that goes into <head> for a prerendered path such as '', 'es/blog/' or '404/'. */
export function pageHead(fullPath: string) {
  const { language, path } = splitPath(fullPath)
  const { title, description } = pageMeta(path, language)
  const notFound = !routes.includes(path)
  const canonical = url(path, language)
  const article = articles.some(a => path === `blog/${a.slug}/`)
  const tags = [
    `<meta name="description" content="${escape(description)}">`,
    `<meta property="og:site_name" content="UTILearning">`,
    `<meta property="og:title" content="${escape(title)}">`,
    `<meta property="og:description" content="${escape(description)}">`,
    `<meta property="og:type" content="${article ? 'article' : 'website'}">`,
    `<meta property="og:locale" content="${ogLocale[language]}">`,
    `<meta property="og:image" content="${ogImage}">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="UTILearning">`,
    `<meta name="twitter:card" content="summary_large_image">`,
  ]
  if (notFound) tags.push('<meta name="robots" content="noindex">')
  else {
    tags.push(`<link rel="canonical" href="${canonical}">`, `<meta property="og:url" content="${canonical}">`)
    for (const other of languages) {
      tags.push(`<link rel="alternate" hreflang="${other}" href="${url(path, other)}">`)
      if (other !== language) tags.push(`<meta property="og:locale:alternate" content="${ogLocale[other]}">`)
    }
    tags.push(`<link rel="alternate" hreflang="x-default" href="${url(path, 'en')}">`)
    const graph = { '@context': 'https://schema.org', '@graph': structuredData(path, language, title, description) }
    tags.push(`<script type="application/ld+json">${JSON.stringify(graph).replace(/</g, '\\u003c')}</script>`)
  }
  return { language, title: escape(title), head: tags.join('') }
}
