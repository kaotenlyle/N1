import assert from 'node:assert/strict'
import { fork } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { supportUrl } from '../server/config.js'

test('support is optional and requires public HTTPS links', () => {
  assert.equal(supportUrl(''), null)
  assert.throws(() => supportUrl('http://example.org'))
  assert.throws(() => supportUrl('https://user@example.org'))
})

test('production build serves assets, support configuration and persistent accounts', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'ruang-prod-'))
  let child
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode) return
    const closed = once(child, 'exit')
    child.kill()
    await closed
  }
  t.after(async () => {
    await stop()
    rmSync(dir, { recursive: true })
  })
  async function start(url = '') {
    child = fork('server/start.js', { env: { ...process.env, HOST: '127.0.0.1', PORT: '0', RUANG_DATA_DIR: dir, RUANG_SUPPORT_URL: url } })
    const [port] = await Promise.race([
      once(child, 'message'),
      once(child, 'exit').then(() => { throw new Error('Server berhenti sebelum siap') }),
    ])
    return (path, options) => fetch('http://127.0.0.1:' + port + path, options)
  }
  let get = await start()
  assert.deepEqual(await (await get('/healthz')).json(), { ok: true })
  assert.equal((await (await get('/api/config')).json()).supportUrl, null)
  const html = await (await get('/')).text()
  assert.match(html, /Ruang/)
  for (const [, asset] of html.matchAll(/(?:src|href)="([^" ]+)"/g)) assert.equal((await get(asset)).status, 200)
  const tasks = [{ id: 1, title: 'Uji produksi', done: false }]
  const headers = { 'X-Ruang': '1', 'Content-Type': 'application/json' }
  const signup = await get('/api/register', { method: 'POST', headers,
    body: JSON.stringify({ name: 'contoh', password: 'khusus pengujian', tasks }) })
  assert.equal(signup.status, 200)
  headers.cookie = signup.headers.get('set-cookie').split(';')[0]
  await stop()
  const link = 'https://example.org/dukungan'
  get = await start(link)
  assert.equal((await (await get('/api/config')).json()).supportUrl, link)
  const state = await get('/api/state', { method: 'POST', headers, body: '{}' })
  assert.deepEqual((await state.json()).tasks, tasks)
})
