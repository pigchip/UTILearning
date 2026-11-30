# UTILearning

Free, bilingual (English/Spanish) learning tools, published at
**https://utilearning.com**. UTILearning is a static website that introduces
and hosts four tools: Chino 100, Chino 100 Practice, One-DSA, and DSA Mastery.

- No accounts, analytics, ads, or cookies. See the [privacy policy](https://utilearning.com/privacy/).
- Progress and preferences stay in the learner's browser.
- Works on any modern browser; the practice app also works offline.

Owner and maintainer: **Andrés Miguel Guzmán Cruz** (Mexico) —
contact@utilearning.com.

## Architecture

```text
             GitHub Actions (.github/workflows/pages.yml)
   ┌───────────────┬──────────────────────┬──────────────────────┐
   │ this repo     │ apps/chino-100-      │ pigchip/one-dsa      │ pigchip/chino-100
   │ (Vite+React,  │ practice (Vite PWA)  │ (Vite+React)         │ (compiled site/)
   │  prerendered) │                      │                      │
   └──────┬────────┴──────────┬───────────┴──────────┬───────────┴──────┬──────
          ▼                   ▼                      ▼                  ▼
          /          /chino-100-practice/   /one-dsa/, /one-dsa/   /chino-100/
                                             dsa-mastery/
          └──────────── scripts/assemble.mjs → dist/ → GitHub Pages ───────────┘
```

| Path | Source | Notes |
| --- | --- | --- |
| `/` | this repository (`src/`) | Showcase site, blog, privacy policy |
| `/chino-100-practice/` | `apps/chino-100-practice` | Offline PWA, see its README |
| `/one-dsa/`, `/one-dsa/dsa-mastery/` | build of [`pigchip/one-dsa`](https://github.com/pigchip/one-dsa) | Python runs in the browser via Pyodide |
| `/chino-100/` | compiled `site/` of `pigchip/chino-100` | Source is private; not covered by this repository |
| `/logo.svg` | `public/logo.svg` | Full logo; `/logo` redirects to it |

Everything is static HTML, CSS, JavaScript, and media: there is no server
code or database. Any static host (GitHub Pages, Cloudflare Pages, Netlify,
nginx, Apache, an S3 bucket) can serve `dist/`.

### Main technologies

TypeScript, React 19, Vite, Tailwind CSS, react-markdown, Fontsource fonts
(Inter, Playfair Display, Anton), and Node.js 22 for building. No proprietary
or closed-source dependencies are required.

### Repository layout

```text
src/
  App.tsx            pages: home, projects, blog, privacy, 404
  content.ts         project and article metadata (EN/ES), routes, page metadata
  seo.ts             <head> tags per page: canonical, hreflang, Open Graph, JSON-LD
  articles/*.md      blog articles, one Markdown file per language
  legal/*.md         privacy policy (EN/ES)
  Logo.tsx           animated SVG logo
  language.ts        remembers the language picked in the switch (localStorage)
  entry-server.tsx   server render entry used for prerendering
scripts/
  prerender.mjs      renders every route in English (/) and Spanish (/es/) to static
                     HTML + sitemap.xml (with hreflang and lastmod) + robots.txt
  assemble.mjs       nests the other apps into dist/
apps/chino-100-practice/   the Chino 100 Practice app
public/                    images, logo, static files copied as-is
tests/                     node:test checks on the built output
```

### Content format

All content is plain text in open formats and can be copied, exported, or
imported without special tools:

- Articles and legal pages: Markdown (`src/articles`, `src/legal`).
- Project and article metadata: TypeScript objects in `src/content.ts`.
- Practice sentences, replies and dictionary: JSON in `apps/chino-100-practice/src/data` (CC BY 4.0).
- Built site: HTML plus `sitemap.xml`.

## Run locally

Requirements: Node.js 22 or newer (CI uses 24) and npm.

```sh
git clone https://github.com/pigchip/UTILearning.git
cd UTILearning
npm ci
npm run dev            # http://localhost:5173
```

## Build, test, and deploy

```sh
npm run lint
npm run build            # showcase site -> dist/ (prerendered)
npm run build:practice   # apps/chino-100-practice -> its own dist/
npm run assemble         # nests the practice app into dist/chino-100-practice/
npm test
npx vite preview         # serve dist/ locally
```

`npm run build` empties `dist/`, so run `assemble` before `npm test`.

Pushing to `main` runs `.github/workflows/pages.yml`, which builds every app,
assembles `dist/`, runs the tests, and deploys to GitHub Pages. It also runs
weekly and on demand so updates in the other repositories are picked up.
To self-host, run the same steps and upload `dist/` to any static host.

### Add an article or project

1. Add `src/articles/<name>.en.md` and `<name>.es.md`.
2. Register it in `articles` (or `projects`) in `src/content.ts`; English and
   Spanish routes, prerendering, structured data, and the sitemap update
   automatically. Articles need `published`/`updated` dates; projects need an
   `seoTitle` (≤ 60 characters) and `seoDescription` (≤ 155).
3. Run the build and tests.

## Community

- [Contributing guide](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md) (Contributor Covenant 2.1)
- [Security policy](SECURITY.md)
- [Privacy policy](https://utilearning.com/privacy/)

## License

- **Code:** [MIT](LICENSE) © 2026 Andrés Miguel Guzmán Cruz.
- **Written content** (articles, privacy policy, descriptions): [CC BY 4.0](LICENSES/CC-BY-4.0.txt).
- **Chino 100 Practice data and audio** (original sentences, replies, dictionary,
  Kokoro-generated audio): CC BY 4.0, see `apps/chino-100-practice/README.md`.
- **Not licensed:** the UTILearning name and logo (trademarks).
- Fonts are bundled through Fontsource under the SIL Open Font License.

These projects are not certified Digital Public Goods registry entries.