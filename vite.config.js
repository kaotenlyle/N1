import { supportUrl } from './server/config.js'
import tailwindcss from '@tailwindcss/vite'
import { mkdirSync } from 'node:fs'
import { createApi } from './server/api.js'

function attach(server) {
  const dir = process.env.RUANG_DATA_DIR || '.data'
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const api = createApi(dir + '/ruang.sqlite')
  const config = JSON.stringify({ supportUrl: supportUrl(process.env.RUANG_SUPPORT_URL) })
  server.middlewares.use('/api/config', (req, res) => {
    res.setHeader('Content-Type', 'application/json')
    res.end(config)
  })
  server.middlewares.use(api.middleware)
  server.httpServer?.once('close', api.close)
}

export default {
  server: { cors: false, fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.data/**', '**/*.sqlite*'] } },
  preview: { cors: false },
  plugins: [tailwindcss(), { name: 'ruang-api', configureServer: attach, configurePreviewServer: attach }],
}
