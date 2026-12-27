import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApi } from './api.js'

function client(api) {
  let cookie = ''
  return (action, body = {}) => new Promise(resolve => {
    const req = Object.assign(Readable.from([Buffer.from(JSON.stringify(body))]), {
      method: 'POST', url: '/api/' + action, headers: { cookie, 'x-ruang': '1' }, socket: { remoteAddress: 'local' },
    })
    const res = {
      setHeader(name, value) {
        if (name === 'Set-Cookie') cookie = value.split(';')[0]
      },
      writeHead(status) { this.statusCode = status },
      end(value) { resolve({ status: this.statusCode, ...JSON.parse(value) }) },
    }
    api.middleware(req, res)
  })
}

const login = { name: 'satu', password: 'contoh-pengujian' }
const tasks = [{ title: 'Catatan', done: false, id: 0, priority: 'Tinggi' }]

test('account tasks persist after database restart and logout returns to guest access', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'ruang-'))
  const path = join(dir, 'test.sqlite')
  let api = createApi(path)
  t.after(() => { api.close(); rmSync(dir, { recursive: true }) })
  const first = client(api)
  assert.equal((await first('state')).status, 401)
  assert.equal((await first('register', login)).status, 200)
  assert.equal((await first('save', { tasks, name: login.name, version: 0 })).version, 1)
  await first('logout')
  assert.equal((await first('state')).status, 401)
  api.close()
  api = createApi(path)
  const next = client(api)
  assert.deepEqual((await next('login', login)).tasks, tasks)
})

test('separate accounts and stale snapshots', async t => {
  const api = createApi(':memory:')
  t.after(api.close)
  const one = client(api), two = client(api), otherDevice = client(api)
  const original = await one('register', { ...login, tasks })
  assert.deepEqual(original.tasks, tasks)
  assert.deepEqual((await two('register', { ...login, name: 'dua' })).tasks, [])
  assert.deepEqual((await otherDevice('login', login)).tasks, tasks)
  assert.equal((await one('save', { ...original, tasks: [] })).status, 200)
  assert.equal((await otherDevice('save', original)).status, 409)
  assert.deepEqual((await otherDevice('state')).tasks, [])
  assert.deepEqual((await two('state')).tasks, [])
})
