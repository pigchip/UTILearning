import type { Language } from './content'

// Only an explicit choice from the language switch is remembered; crawlers never have one.
const key = 'emho-language'
export function savedLanguage(): Language | null {
  try {
    const saved = localStorage.getItem(key)
    return saved === 'en' || saved === 'es' ? saved : null
  } catch { return null }
}

export function saveLanguage(language: Language) {
  try { localStorage.setItem(key, language) }
  catch (error) { console.warn('Language preference could not be saved.', error) }
}
