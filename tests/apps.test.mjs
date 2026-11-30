import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'

const PRACTICE = 'apps/chino-100-practice'
const VOICES = ['', '.m']
const readJson = async (path) => JSON.parse(await readFile(path, 'utf8'))
const audioName = (text, suffix = '') => [...text].map((c) => c.codePointAt(0).toString(16)).join('-') + suffix + '.mp3'

test('chino-100-practice is nested with its own base path and offline worker', async () => {
  const html = await readFile('dist/chino-100-practice/index.html', 'utf8')
  assert.match(html, /src="\/chino-100-practice\/assets\//)
  await access('dist/chino-100-practice/sw.js')
  await access('dist/chino-100-practice/ime.json')
  const manifest = JSON.parse(await readFile('dist/chino-100-practice/manifest.webmanifest', 'utf8'))
  assert.equal(manifest.scope, '/chino-100-practice/')
})

test('external apps are nested when the full site is assembled', { skip: !process.env.UTL_FULL }, async () => {
  for (const path of ['chino-100/index.html', 'one-dsa/index.html', 'one-dsa/dsa-mastery/index.html']) {
    await access(`dist/${path}`)
  }
})

test('chino-100-practice data is consistent and fully voiced', async () => {
  const lesson = await readJson(`${PRACTICE}/src/data/lesson8.json`)
  const dictionary = await readJson(`${PRACTICE}/src/data/dictionary.json`)
  const used = new Set()
  for (const section of lesson.sections) {
    for (const s of section.sentences) {
      for (const key of ['qEs', 'qEn', 'aEs', 'aEn']) assert.ok(s[key], `${s.q.join('')} missing ${key}`)
      for (const tokens of [s.q, s.a]) {
        for (const t of tokens) {
          if (/^[？。，！]$/.test(t)) continue
          assert.ok(dictionary[t], `"${t}" is not in the dictionary`)
          used.add(t)
        }
        for (const v of VOICES) await access(`${PRACTICE}/public/audio/${audioName(tokens.join(''), v)}`)
      }
    }
  }
  for (const [word, entry] of Object.entries(dictionary)) {
    assert.ok(used.has(word), `"${word}" is never used`)
    assert.equal(entry.pinyin.split(' ').length, [...word].length, `${word} pinyin syllables`)
    for (const v of VOICES) {
      await access(`${PRACTICE}/public/audio/${audioName(word, v)}`)
      await access(`${PRACTICE}/public/audio/${audioName(word, '.es' + v)}`)
    }
  }
})
