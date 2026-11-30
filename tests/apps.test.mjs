import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile, access } from 'node:fs/promises'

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
