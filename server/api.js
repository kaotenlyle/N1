import { DatabaseSync } from 'node:sqlite'
import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readTasks } from '../src/tasks.js'

const derive = promisify(scrypt)
const digest = value => createHash('sha256').update(value).digest('hex')
const lifetime = 7 * 86400
const maxBytes = 1024 * 1024

function serialize(tasks) {
  if (!Array.isArray(tasks)) throw new Error()
  const raw = JSON.stringify(tasks)
  const valid = readTasks(raw)
  if (valid.some(task => task.title.length > 180 || task.category?.length > 40)) throw new Error()
  return JSON.stringify(valid.map(({ id, title, done, priority, due, category }) =>
    ({ id, title, done, priority, due, category })))
}

export function createApi(path) {
  const db = new DatabaseSync(path)
  db.exec(`CREATE TABLE IF NOT EXISTS users (
    name TEXT PRIMARY KEY, salt TEXT NOT NULL, hash BLOB NOT NULL,
    tasks TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 0
  ); CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY, name TEXT NOT NULL REFERENCES users(name), expires INTEGER NOT NULL
  );`)
  const attempts = new Map()
  async function handle(req, res) {
    res.setHeader('Content-Type', 'application/json')
    res.setHeader('Cache-Control', 'no-store')
    function send(status, body = {}) {
      res.writeHead(status)
      res.end(JSON.stringify(body))
    }
    if (req.method !== 'POST' || req.headers['x-ruang'] !== '1' ||
        req.headers['sec-fetch-site'] === 'cross-site') return send(403)
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > maxBytes) return send(413)
      chunks.push(chunk)
    }
    let body
    try { body = JSON.parse(Buffer.concat(chunks).toString()) } catch { return send(400) }
    if (!body || typeof body !== 'object') return send(400)
    const token = digest(req.headers.cookie?.match(/(?:^|; *)ruang=([a-f0-9]{64})(?:;|$)/)?.[1] || '')
    function cookie(value, age) {
      const secure = req.socket.encrypted || req.headers.origin?.startsWith('https://')
      res.setHeader('Set-Cookie', 'ruang=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure ? '; Secure' : ''))
    }
    const action = req.url
    if (action === '/api/logout') {
      db.prepare('DELETE FROM sessions WHERE token=?').run(token)
      cookie('', 0)
      return send(200)
    }
    let name
    if (action === '/api/register' || action === '/api/login') {
      name = body.name?.trim?.().toLowerCase()
      if (!name || !/^[a-z0-9_]{3,32}$/.test(name) || typeof body.password !== 'string' ||
          body.password.length < 12 || body.password.length > 128) return send(400)
      const ip = req.socket.remoteAddress
      const now = Date.now()
      for (const [key, limit] of attempts) if (limit.until <= now) attempts.delete(key)
      if (!attempts.has(ip)) attempts.set(ip, { count: 0, until: now + 60000 })
      if (++attempts.get(ip).count > 20) return send(429)
      const register = action === '/api/register'
      const user = db.prepare('SELECT salt, hash FROM users WHERE name=?').get(name)
      const salt = user?.salt ?? randomBytes(16).toString('hex')
      const hash = await derive(body.password, salt, 64, { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
      if (register) {
        let tasks
        try { tasks = serialize(body.tasks ?? []) } catch { return send(400) }
        const result = db.prepare('INSERT OR IGNORE INTO users(name,salt,hash,tasks) VALUES(?,?,?,?)').run(name, salt, hash, tasks)
        if (!result.changes) return send(409)
      } else if (!user || !timingSafeEqual(user.hash, hash)) return send(401)
      const session = randomBytes(32).toString('hex')
      db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(now, token)
      db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session), name, now + lifetime * 1000)
      cookie(session, lifetime)
    } else {
      name = db.prepare('SELECT name FROM sessions WHERE token=? AND expires>?').get(token, Date.now())?.name
      if (!name) return send(401)
      if (action === '/api/save') {
        if (body.name !== name || !Number.isSafeInteger(body.version)) return send(409)
        let tasks
        try { tasks = serialize(body.tasks) } catch { return send(400) }
        const result = db.prepare('UPDATE users SET tasks=?, version=version+1 WHERE name=? AND version=?').run(tasks, name, body.version)
        if (!result.changes) return send(409)
      } else if (action !== '/api/state') return send(404)
    }
    const row = db.prepare('SELECT tasks, version FROM users WHERE name=?').get(name)
    send(200, { name, version: row.version, tasks: JSON.parse(row.tasks) })
  }
  return {
    close: () => db.close(),
    middleware(req, res, next) {
      if (!req.url.startsWith('/api/')) return next()
      handle(req, res).catch(() => { res.statusCode = 500; res.end('{}') })
    },
  }
}
