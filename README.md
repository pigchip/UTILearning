# UTILearning

A light, bilingual digital-public-goods showcase built with Vite, React,
TypeScript, and Tailwind CSS, published at https://utilearning.com. It
introduces Chino 100, One-DSA, DSA Mastery, and Chino 100 Practice through
actual project screenshots, detail pages, and Markdown articles.

## Development

```sh
npm ci
npm run dev
```

English or Spanish is selected from the browser language and can be changed
in the header. The preference stays on the device.

## Build and publish

```sh
npm run lint
npm run build            # showcase site -> dist/
npm run build:practice   # apps/chino-100-practice -> its own dist/
npm run assemble         # nests the practice app into dist/chino-100-practice/
npm test
```

The build prerenders every known page into `dist`, plus a not-found page,
sitemap, and metadata. Articles live in `src/articles` with English and
Spanish Markdown versions; their navigation metadata lives in `src/content.ts`.

The Pages workflow (`.github/workflows/pages.yml`) deploys a single site to the
custom domain `utilearning.com` (DNS on Cloudflare, `www` redirects to the apex):

| Path | Source |
| --- | --- |
| `/` | this repository |
| `/chino-100-practice/` | `apps/chino-100-practice` (offline PWA) |
| `/chino-100/` | compiled `site/` from `pigchip/chino-100` |
| `/one-dsa/`, `/one-dsa/dsa-mastery/` | build of `pigchip/one-dsa` |

The workflow runs on every push, on demand, and weekly so updates to the other
repositories are picked up. Run it manually after changing them.

## Assets and claims

The UTILearning identity comes from the supplied initiative artwork. Inter and
Playfair Display are bundled locally through Fontsource, under their SIL
Open Font Licenses. Screenshots show the actual project interfaces.

These projects are not presented as certified DPGA registry entries.
Free access and public source do not automatically imply an open-source
license; the site asks readers to check each repository before reuse.
Chino 100 is free to use, but its source remains private and no public source
link is shown for it. Only its compiled website is published.
