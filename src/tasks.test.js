import test from 'node:test'
import assert from 'node:assert/strict'
import { filterTasks, readTasks, restoreTask } from './tasks.js'

test('examples only appear on first visit', () => {
  assert.ok(readTasks(null).length)
  assert.deepEqual(readTasks('[]'), [])
})

test('stored completion survives reload', () => {
  const tasks = [{ id: 1, title: 'Baca', done: true }]
  assert.deepEqual(readTasks(JSON.stringify(tasks)), tasks)
})

test('reject malformed storage and duplicate ids', () => {
  const task = { id: 1, title: 'Baca', done: true }
  for (const raw of ['{', 'null', '[{}]', JSON.stringify([task, task])]) {
    assert.throws(() => readTasks(raw))
  }
})

const sample = [
  { id: 1, title: 'Baca buku', done: false },
  { id: 2, title: 'Baca pesan', done: true },
  { id: 3, title: 'Menulis', done: false },
]

test('search combines with status and ignores case and surrounding whitespace', () => {
  assert.deepEqual(filterTasks(sample, 'Aktif', ' BACA '), [sample[0]])
  assert.deepEqual(filterTasks(sample, 'Selesai', 'baca'), [sample[1]])
  assert.deepEqual(filterTasks(sample, 'Semua', ' '), sample)
})

test('undo keeps the original order even after adding another task', () => {
  const added = { id: 4, title: 'Baru', done: false }
  assert.deepEqual(restoreTask([added, sample[0], sample[2]], {
    task: sample[1], nextId: 3,
  }), [added, ...sample])
  assert.deepEqual(restoreTask(sample.slice(0, 2), { task: sample[2] }), sample)
})

test('old and detailed tasks can be loaded together', () => {
  const tasks = [sample[0], { ...sample[1], priority: 'Tinggi', category: 'Kerja', due: '2028-02-29' }]
  assert.deepEqual(readTasks(JSON.stringify(tasks)), tasks)
  for (const invalid of [{ priority: 'X' }, { category: 42 }, { due: '2026-02-29' }]) {
    assert.throws(() => readTasks(JSON.stringify([{ ...sample[0], ...invalid }])))
  }
})

test('date filters exclude completed tasks and combine with category and priority', () => {
  const today = '2026-12-27'
  const late = { ...sample[0], priority: 'Tinggi', category: 'Kerja', due: '2026-12-26' }
  const current = { ...sample[2], due: today }
  const tasks = [late, current, { ...sample[1], due: late.due }]
  assert.deepEqual(filterTasks(tasks, 'Semua', '', { today, due: 'Terlambat' }), [late])
  assert.deepEqual(filterTasks(tasks, 'Aktif', '', { today, due: 'Hari ini' }), [current])
  assert.deepEqual(filterTasks(tasks, 'Aktif', 'kerja', { category: 'Kerja', priority: 'Tinggi' }), [late])
  assert.deepEqual(filterTasks(tasks, 'Semua', '', { priority: 'Rendah' }), [])
})
