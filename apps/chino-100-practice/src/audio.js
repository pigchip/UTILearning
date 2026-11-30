const cache = new Map()
let current = null
// Bump when MP3s are regenerated so browsers don't play stale cached files.
const AUDIO_VERSION = 'kokoro-1'
// File suffix per voice; must match VOICES in scripts/gen-audio.py
const VOICE_SUFFIX = { female: '', male: '.m' }

export function audioName(word, suffix = '') {
  // Must match audio_name() in scripts/gen-audio.py
  return [...word].map((c) => c.codePointAt(0).toString(16)).join('-') + suffix + '.mp3'
}

function getAudio(file) {
  let audio = cache.get(file)
  if (!audio) {
    audio = new Audio(`${import.meta.env.BASE_URL}audio/${file}?v=${AUDIO_VERSION}`)
    cache.set(file, audio)
  }
  return audio
}

function speakFallback(text, lang) {
  if (!('speechSynthesis' in window)) return Promise.resolve()
  return new Promise((resolve) => {
    const all = speechSynthesis.getVoices()
    const exact = all.filter((v) => v.lang.toLowerCase().replace('_', '-') === lang.toLowerCase())
    const family = all.filter((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2).toLowerCase()))
    const voices = exact.length ? exact : family
    // Never fall back to a voice in another language (e.g. an English default voice).
    if (!voices.length) return resolve()
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.rate = 0.9
    u.voice = voices.find((v) => /natural/i.test(v.name)) ?? voices[0]
    u.onend = u.onerror = resolve
    speechSynthesis.speak(u)
  })
}

function play(file, text, lang, isCurrent, onStart) {
  return new Promise((resolve) => {
    if (!isCurrent()) return resolve()
    const audio = getAudio(file)
    audio.currentTime = 0
    audio.onended = resolve
    audio
      .play()
      .then(() => onStart?.(audio))
      .catch((err) => {
        // AbortError = interrupted by another word; only fall back when the file can't play.
        if (err?.name === 'AbortError' || !isCurrent()) return resolve()
        speakFallback(text, lang).then(resolve)
      })
  })
}

export function stopAudio() {
  current = null
  stopAll()
}

function stopAll() {
  for (const audio of cache.values()) audio.pause()
  if ('speechSynthesis' in window) speechSynthesis.cancel()
}

/**
 * Plays the Chinese pronunciation, then the Spanish meaning. A new call interrupts the previous one.
 * onZhStart(audio) fires when the Chinese clip starts, so the UI can sync to audio.currentTime.
 */
export async function playWord(word, meaning, { onZhStart, delay = 0, voice = 'female' } = {}) {
  const v = VOICE_SUFFIX[voice] ?? ''
  stopAll()
  const token = {}
  current = token
  const isCurrent = () => current === token
  if (meaning) getAudio(audioName(word, '.es' + v)).preload = 'auto'
  if (delay) await new Promise((r) => setTimeout(r, delay))
  await play(audioName(word, v), word, 'zh-CN', isCurrent, onZhStart)
  if (meaning) await play(audioName(word, '.es' + v), meaning.replace(/\s*\([^)]*\)/g, ''), 'es-MX', isCurrent)
}

/** Plays a whole lesson sentence or reply in Chinese. */
export function playSentence(text, { voice = 'female' } = {}) {
  stopAll()
  const token = {}
  current = token
  return play(audioName(text, VOICE_SUFFIX[voice] ?? ''), text, 'zh-CN', () => current === token)
}
