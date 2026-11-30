import chinoEn from './articles/chino.en.md?raw'
import chinoEs from './articles/chino.es.md?raw'
import masteryEn from './articles/mastery.en.md?raw'
import masteryEs from './articles/mastery.es.md?raw'
import publicEn from './articles/public.en.md?raw'
import publicEs from './articles/public.es.md?raw'
import privacyEn from './legal/privacy.en.md?raw'
import privacyEs from './legal/privacy.es.md?raw'

export const privacy = { en: privacyEn, es: privacyEs }

export type Language = 'en' | 'es'
export type Translation = Record<Language, string>
export const base = '/'
export const origin = 'https://utilearning.com'
export const languages = ['en', 'es'] as const
export const text = (en: string, es: string): Translation => ({ en, es })

// Spanish pages live under /es/; English keeps the unprefixed URLs.
export function splitPath(fullPath: string): { language: Language; path: string } {
  if (fullPath === 'es/' || fullPath.startsWith('es/')) return { language: 'es', path: fullPath.slice(3) }
  return { language: 'en', path: fullPath }
}
export const localizedPath = (path: string, language: Language) => `${base}${language === 'es' ? 'es/' : ''}${path}`
export function pathFromLocation() {
  if (typeof window === 'undefined') return ''
  const path = window.location.pathname
  if (!path.startsWith(base)) return '404/'
  return path.slice(base.length).replace(/\/?$/, '/').replace(/^\/$/, '')
}

export const projects = [
  {
    id: 'chino-100', name: 'Chino 100', number: '01', color: 'chino',
    seoTitle: text('Chino 100 · Learn Mandarin Chinese free (HSK 1–2)', 'Chino 100 · Aprende chino mandarín gratis (HSK 1–2)'),
    seoDescription: text('Free Mandarin course for Spanish speakers: HSK 1–2 vocabulary, character strokes, listening and mock oral exams. No account needed.', 'Curso gratis de chino mandarín para hispanohablantes: vocabulario HSK 1–2, trazos, audio y simulacros de examen oral. Sin cuenta.'),
    category: text('LANGUAGE & LEARNING', 'IDIOMAS Y APRENDIZAJE'),
    title: text('A new way to learn Mandarin.', 'Otra forma de aprender mandarín.'),
    description: text('Characters, conversations, and small moments of understanding. Practice Mandarin with a curriculum built for Spanish-speaking learners.', 'Caracteres, conversaciones y pequeños momentos de comprensión. Practica mandarín con un currículo para estudiantes hispanohablantes.'),
    features: [
      text('Guided HSK 1–2 vocabulary and everyday structures', 'Vocabulario HSK 1–2 y estructuras de uso cotidiano'),
      text('Character strokes, listening, and visual practice', 'Trazos, comprensión auditiva y práctica visual'),
      text('Sections, mock exams, and progress saved on your device', 'Práctica por secciones, simulacros y progreso en tu dispositivo'),
    ],
    live: 'https://utilearning.com/chino-100/',
    repository: null,
    image: 'chino-preview.webp',
  },
  {
    id: 'one-dsa', name: 'One-DSA', number: '02', color: 'patterns',
    seoTitle: text('One-DSA · Python data structures & algorithm patterns', 'One-DSA · Patrones de estructuras de datos en Python'),
    seoDescription: text('Free, open-source library of Python data structures and algorithm patterns with practice, references and a learning roadmap.', 'Biblioteca gratuita y de código abierto de patrones de estructuras de datos y algoritmos en Python, con práctica y ruta de estudio.'),
    category: text('CODE & KNOWLEDGE', 'CÓDIGO Y CONOCIMIENTO'),
    title: text('See the pattern. Build the solution.', 'Encuentra el patrón. Crea la solución.'),
    description: text('A place to connect algorithms, explore reusable patterns, and turn scattered notes into a clearer path through computer science.', 'Un espacio para conectar algoritmos, explorar patrones reutilizables y convertir apuntes dispersos en una ruta más clara por la informática.'),
    features: [
      text('A searchable library of algorithmic patterns', 'Una biblioteca de patrones algorítmicos'),
      text('Practice, reference material, and a learning roadmap', 'Práctica, material de referencia y una ruta de aprendizaje'),
      text('An approachable workspace for building understanding', 'Un espacio accesible para construir conocimiento'),
    ],
    live: 'https://utilearning.com/one-dsa/',
    repository: 'https://github.com/pigchip/one-dsa',
    image: 'one-dsa-preview.webp',
  },
  {
    id: 'dsa-mastery', name: 'DSA Mastery', number: '03', color: 'mastery',
    seoTitle: text('DSA Mastery · Practice Python algorithms with recall', 'DSA Mastery · Practica algoritmos en Python gratis'),
    seoDescription: text('Practice coding interview patterns in Python with active recall. Code runs in your browser, works offline, with optional on-device AI hints.', 'Practica patrones de entrevistas de programación en Python con recuperación activa. Corre en tu navegador, sin conexión y con IA local.'),
    category: text('PRACTICE & PROGRESS', 'PRÁCTICA Y PROGRESO'),
    title: text('Less memorizing. More understanding.', 'Menos memorizar. Más comprender.'),
    description: text('Recall first, write Python, and learn from your attempts. A focused practice companion with optional on-device AI hints.', 'Recuerda, escribe Python y aprende de tus intentos. Un compañero de práctica con pistas opcionales de IA en tu dispositivo.'),
    features: [
      text('Active recall and sequential pattern mastery', 'Recuperación activa y dominio progresivo de patrones'),
      text('Python runs in a dedicated browser worker', 'Python se ejecuta en un worker del navegador'),
      text('Deterministic feedback, with optional local AI wording', 'Retroalimentación determinista e IA local opcional'),
    ],
    live: 'https://utilearning.com/one-dsa/dsa-mastery/',
    repository: 'https://github.com/pigchip/one-dsa',
    image: 'mastery-preview.webp',
  },
  {
    id: 'chino-100-practice', name: 'Chino 100 Practice', number: '04', color: 'practice',
    seoTitle: text('Chino 100 Practice · Write hanzi & pinyin with audio', 'Chino 100 Practice · Practica hanzi y pinyin con audio'),
    seoDescription: text('Free Chinese writing practice: type each word in pinyin with tones and in hanzi, hear native-like audio, and review your mistakes. Works offline.', 'Práctica gratis de escritura china: escribe cada palabra en pinyin con tonos y en hanzi, escucha su audio y repasa tus errores. Sin conexión.'),
    category: text('WRITING & LISTENING', 'ESCRITURA Y AUDIO'),
    title: text('Write it. Hear it. Remember it.', 'Escríbelo. Escúchalo. Recuérdalo.'),
    description: text('Mark the words you do not know in a Chino 100 lesson, then type each one in pinyin and in hanzi until it sticks, hear it spoken, and review the words you missed most.', 'Marca las palabras que no conoces de una lección de Chino 100 y escribe cada una en pinyin y en hanzi hasta dominarla; escúchala y repasa las palabras en las que más fallaste.'),
    features: [
      text('Pinyin and hanzi repetitions with a built-in tone and character keyboard', 'Repeticiones en pinyin y hanzi con teclado de tonos y caracteres integrado'),
      text('Neural Mandarin audio with Spanish meanings, female or male voice', 'Audio en mandarín con significado en español, voz femenina o masculina'),
      text('Works offline after the first visit, with an end-of-session error summary', 'Funciona sin conexión tras la primera visita, con resumen de errores al final'),
    ],
    live: 'https://utilearning.com/chino-100-practice/',
    repository: 'https://github.com/pigchip/UTILearning/tree/main/apps/chino-100-practice',
    image: 'practice-preview.webp',
  },
] as const

export const articles = [
  {
    slug: 'learning-mandarin-one-step-at-a-time', project: 'chino-100', category: text('PROJECT NOTES', 'NOTAS DE PROYECTO'),
    title: text('Learning Mandarin, one small step at a time.', 'Aprender mandarín, un pequeño paso a la vez.'),
    excerpt: text('Why characters, context, and a little repetition belong together.', 'Por qué los caracteres, el contexto y un poco de repetición van juntos.'),
    reading: 3, published: '2026-10-13', updated: '2026-10-13', body: { en: chinoEn, es: chinoEs },
  },
  {
    slug: 'understanding-before-the-answer', project: 'dsa-mastery', category: text('LEARNING IN PUBLIC', 'APRENDER EN ABIERTO'),
    title: text('Understanding before the answer.', 'Comprender antes de responder.'),
    excerpt: text('A more thoughtful way to practice code patterns with active recall.', 'Una forma más consciente de practicar patrones con recuperación activa.'),
    reading: 3, published: '2026-10-13', updated: '2026-10-13', body: { en: masteryEn, es: masteryEs },
  },
  {
    slug: 'knowledge-should-be-a-shared-resource', project: null, category: text('OUR APPROACH', 'NUESTRO ENFOQUE'),
    title: text('Knowledge should be a shared resource.', 'El conocimiento debería ser un recurso compartido.'),
    excerpt: text('Free access, transparent tools, and the work of building useful public goods.', 'Acceso gratuito, herramientas transparentes y el trabajo de crear bienes públicos útiles.'),
    reading: 2, published: '2026-10-13', updated: '2026-11-29', body: { en: publicEn, es: publicEs },
  },
] as const

export const routes = [
  '', 'blog/', ...projects.map(p => `projects/${p.id}/`),
  ...articles.map(a => `blog/${a.slug}/`), 'privacy/',
]
export const localizedRoutes = languages.flatMap(language => routes.map(path => localizedPath(path, language).slice(base.length)))

export function pageMeta(path: string, language: Language) {
  const project = projects.find(p => path === `projects/${p.id}/`)
  const article = articles.find(a => path === `blog/${a.slug}/`)
  if (project) return { title: project.seoTitle[language], description: project.seoDescription[language] }
  if (article) return { title: `${article.title[language].replace(/\.$/, '')} · UTILearning`, description: article.excerpt[language] }
  if (path === 'privacy/') return { title: text('Privacy policy · UTILearning', 'Aviso de privacidad · UTILearning')[language], description: text('UTILearning collects no personal data: no accounts, analytics, or cookies.', 'UTILearning no recopila datos personales: sin cuentas, analítica ni cookies.')[language] }
  if (path === 'blog/') return { title: text('Blog · Learning Mandarin and algorithms · UTILearning', 'Blog · Aprender chino y algoritmos · UTILearning')[language], description: text('Notes on learning Mandarin Chinese and Python algorithms, active recall, and building free open educational tools.', 'Notas sobre aprender chino mandarín y algoritmos en Python, recuperación activa y crear herramientas educativas abiertas.')[language] }
  if (path && !routes.includes(path)) return { title: text('Page not found · UTILearning', 'Página no encontrada · UTILearning')[language], description: text('This page could not be found.', 'No se encontró esta página.')[language] }
  return { title: text('UTILearning · Free tools to learn Mandarin and Python', 'UTILearning · Aprende chino mandarín y Python gratis')[language], description: text('Free learning tools: practice Mandarin Chinese (hanzi, pinyin, audio) and Python data structures & algorithms. No account needed.', 'Herramientas gratuitas: practica chino mandarín (hanzi, pinyin, audio) y estructuras de datos y algoritmos en Python. Sin cuenta.')[language] }
}
