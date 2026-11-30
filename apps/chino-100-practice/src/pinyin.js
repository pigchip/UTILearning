const TONES = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
const SYLLABLE =
  /^(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(iang|iong|uang|ang|eng|ing|ong|ian|iao|uai|uan|üan|van|ai|ao|an|ei|en|er|ia|ie|in|iu|ou|ua|ue|ui|un|uo|üe|ve|ün|vn|a|e|i|o|u|ü|v)$/i

function applyTone(syllable, tone) {
  const s = syllable.replace(/v/g, 'ü').replace(/V/g, 'Ü')
  if (tone === 5) return s
  const low = s.toLowerCase()
  let pos = low.indexOf('a')
  if (pos < 0) pos = low.indexOf('e')
  if (pos < 0) pos = low.indexOf('ou')
  if (pos < 0) {
    for (let i = low.length - 1; i >= 0; i--) {
      if ('iouü'.includes(low[i])) {
        pos = i
        break
      }
    }
  }
  const ch = s[pos]
  let marked = TONES[ch.toLowerCase()][tone - 1]
  if (ch !== ch.toLowerCase()) marked = marked.toUpperCase()
  return s.slice(0, pos) + marked + s.slice(pos + 1)
}

/** Converts numbered pinyin to tone marks: "shen1ti3" -> "shēntǐ". Invalid syllables are left as typed. */
export function numbersToTones(text) {
  return text.replace(/([a-zü]+)([1-5])/gi, (match, letters, digit) => {
    for (let len = Math.min(letters.length, 6); len > 0; len--) {
      const syl = letters.slice(-len)
      if (SYLLABLE.test(syl)) return letters.slice(0, -len) + applyTone(syl, Number(digit))
    }
    return match
  })
}
