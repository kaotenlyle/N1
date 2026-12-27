import { createServer } from 'node:http'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { createApi } from './api.js'
import { supportUrl } from './config.js'

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' }
const files = new Map()
for (const name of ['index.html', 'theme.js', ...readdirSync('dist/assets').map(file => 'assets/' + file)]) {
  const type = types[extname(name)]
  if (type) files.set('/' + name, { type, data: readFileSync(resolve('dist', name)) })
}
const config = JSON.stringify({ supportUrl: supportUrl(process.env.RUANG_SUPPORT_URL) })
const dir = process.env.RUANG_DATA_DIR || '.data'
mkdirSync(dir, { recursive: true, mode: 0o700 })
const api = createApi(resolve(dir, 'ruang.sqlite'))
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'")
  res.setHeader('Cache-Control', 'no-store')
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (path === '/healthz' || path === '/api/config') {
      res.setHeader('Content-Type', 'application/json')
      return res.end(path === '/healthz' ? '{"ok":true}' : config)
    }
    const file = files.get(path === '/' ? '/index.html' : path)
    if (file) {
      res.setHeader('Content-Type', file.type + '; charset=utf-8')
      if (path.startsWith('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      return res.end(file.data)
    }
  }
  api.middleware(req, res, () => { res.writeHead(404); res.end() })
})
server.listen(Number(process.env.PORT ?? 3000), process.env.HOST || '127.0.0.1', () => {
  console.log('Ruang aktif di port', server.address().port)
  process.send?.(server.address().port)
})
server.on('close', api.close)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => server.close())
