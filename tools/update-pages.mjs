import { copyFile, mkdir, readFile, readdir, unlink } from 'node:fs/promises'
import { join } from 'node:path'

// npm run build:pages first finishes a normal build in dist/. Never empty pages/,
// which is also the source of the character, artwork, audio and licensing files.
const oldIndex = await readFile('pages/index.html', 'utf8')
const generated = await readdir('dist/assets')
const previous = new Set(Array.from(
  oldIndex.matchAll(/(?:src|href)="\/assets\/(index-[\w-]+\.(?:css|js))"/g), match => match[1]
))
await mkdir('pages/assets', { recursive: true })
for (const name of generated) {
  await copyFile(join('dist/assets', name), join('pages/assets', name))
  previous.delete(name)
}
await copyFile('dist/index.html', 'pages/index.html')
for (const name of previous) await unlink(join('pages/assets', name))
console.log('Updated pages/index.html and pages/assets/')
