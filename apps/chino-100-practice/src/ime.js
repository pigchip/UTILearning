// In-page pinyin IME: toneless pinyin ("shenti") -> ranked hanzi candidates. Data from public/ime.json.

let loading = null

export function loadIme() {
  loading ??= fetch(`${import.meta.env.BASE_URL}ime.json`)
    .then((r) => r.json())
    .then(({ syllables, words }) => {
      // Lone consonants (m, n, ng, hm...) make segmentation ambiguous; keep only "r" for erhua.
      const syl = new Set(syllables.filter((s) => s === 'r' || /[aeiouv]/.test(s)))
      const prefixes = new Set()
      for (const s of syl) for (let i = 1; i <= s.length; i++) prefixes.add(s.slice(0, i))
      return { syl, prefixes, words, keys: Object.keys(words).sort() }
    })
  return loading
}

/**
 * Splits raw input into syllables. Apostrophes force a boundary.
 * Returns [{ text, end }] where end is the raw index after the syllable; the last may be partial.
 */
export function segment(ime, raw) {
  const result = []
  let offset = 0
  for (const chunk of raw.split("'")) {
    const parts = splitChunk(ime, chunk)
    if (!parts) return null
    let pos = offset
    for (const p of parts) {
      pos += p.length
      result.push({ text: p, end: pos, partial: !ime.syl.has(p) })
    }
    offset += chunk.length + 1
  }
  return result
}

function splitChunk(ime, s) {
  if (!s) return []
  // Prefer the longest syllable whose remainder can still be segmented ("xian" stays one syllable).
  for (let len = Math.min(6, s.length); len > 0; len--) {
    const head = s.slice(0, len)
    if (ime.syl.has(head)) {
      const rest = splitChunk(ime, s.slice(len))
      if (rest) return [head, ...rest]
    }
  }
  return ime.prefixes.has(s) ? [s] : null
}

function lowerBound(keys, target) {
  let lo = 0
  let hi = keys.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (keys[mid] < target) lo = mid + 1
    else hi = mid
  }
  return lo
}

function composePhrase(ime, syls) {
  let phrase = ''
  let i = 0
  while (i < syls.length) {
    let found = null
    for (let k = Math.min(4, syls.length - i); k > 0 && !found; k--) {
      const part = syls.slice(i, i + k)
      if (part.some((s) => s.partial)) continue
      const entry = ime.words[part.map((s) => s.text).join(' ')]
      if (entry) found = [entry[1].split(' ')[0], k]
    }
    if (!found) return null
    phrase += found[0]
    i += found[1]
  }
  return phrase
}

/** Candidates for the current composition: [{ word, end }] where end = raw chars consumed. */
export function candidates(ime, raw, limit = 90) {
  const syls = segment(ime, raw)
  if (!syls?.length) return []
  const out = []
  const seen = new Set()
  const add = (words, end) => {
    for (const w of words.split(' ')) {
      if (seen.has(w)) continue
      seen.add(w)
      out.push({ word: w, end })
    }
  }

  // No dictionary entry covers everything: compose a phrase greedily from the longest known words.
  if (syls.length > 1 && !ime.words[syls.map((s) => s.text).join(' ')]) {
    const phrase = composePhrase(ime, syls)
    if (phrase) add(phrase, raw.length)
  }

  for (let k = syls.length; k > 0 && out.length < limit; k--) {
    const head = syls.slice(0, k).map((s) => s.text).join(' ')
    const end = k === syls.length ? raw.length : syls[k - 1].end
    const exact = !syls[k - 1].partial && ime.words[head]
    if (exact) add(exact[1], end)
    // Last syllable incomplete (or more input expected): words whose key starts with it.
    if (k === syls.length && (syls[k - 1].partial || !exact)) {
      const matches = []
      for (let i = lowerBound(ime.keys, head); i < ime.keys.length && ime.keys[i].startsWith(head); i++) {
        const key = ime.keys[i]
        if (key.split(' ').length === k) matches.push(ime.words[key])
        if (matches.length > 400) break
      }
      matches.sort((a, b) => b[0] - a[0])
      for (const m of matches) add(m[1], end)
    }
  }
  return out.slice(0, limit)
}
