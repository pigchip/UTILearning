// Nests the other apps into dist/ so a single Pages deploy serves all of utilearning.com.
// Usage: node scripts/assemble.mjs [--chino-100 <site dir>] [--one-dsa <dist dir>]
import { cp, access } from 'node:fs/promises'

const args = process.argv.slice(2)
const option = name => {
  const index = args.indexOf(`--${name}`)
  return index === -1 ? null : args[index + 1]
}
const apps = [
  ['apps/chino-100-practice/dist', 'chino-100-practice'],
  [option('chino-100'), 'chino-100'],
  [option('one-dsa'), 'one-dsa'],
].filter(([source]) => source)

for (const [source, target] of apps) {
  await access(`${source}/index.html`)
  await cp(source, `dist/${target}`, { recursive: true })
  console.log(`Copied ${source} -> dist/${target}/`)
}
