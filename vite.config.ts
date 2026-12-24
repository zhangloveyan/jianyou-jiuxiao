import { copyFileSync, mkdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { defineConfig } from 'vite'
import bank from './src/audio-bank.json'

// pages/ also contains a prebuilt game. Only these runtime files belong in a new build.
const assets = [
  'qinglan-c.glb', 'heaven.png', 'granite.png', 'shanhe.jpg', 'seal.svg',
  'opening-qiyun.webp', 'opening-mist.webp', 'mark-tinglan.png', 'mark-fenxiao.png',
  'trip0.jpg', 'trip1.jpg', 'trip2.jpg', 'trip3.jpg',
  'fonts/title.woff2', 'fonts/OFL.txt', 'three-license.txt', 'gait-license.txt',
  ...Object.values(bank.files).map(path => {
    if (!/^\/audio\/[\w-]+\.mp3$/.test(path)) throw new Error('Invalid audio path')
    return path.slice(1)
  })
]

export default defineConfig({
  publicDir: 'pages',
  build: { copyPublicDir: false },
  plugins: [{
    name: 'jianyou-static-assets',
    configureServer(server) {
      // An explicit index.html request must also load source, not the deployed HTML.
      server.middlewares.use((req, _res, next) => {
        req.url = req.url?.replace(/^\/index\.html(?=\?|$)/, '/')
        next()
      })
    },
    writeBundle({ dir }) {
      if (!dir) throw new Error('Missing output directory')
      for (const file of assets) {
        const from = join('pages', file)
        if (statSync(from).size > 25 * 1024 * 1024) throw new Error('Asset exceeds 25 MiB: ' + file)
        const dest = join(dir, file)
        mkdirSync(dirname(dest), { recursive: true })
        copyFileSync(from, dest)
      }
    }
  }]
})
