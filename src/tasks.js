export const key = 'ruang.tasks.v1'

const examples = [
  'Susun rencana kerja mingguan',
  'Tinjau desain halaman utama',
  'Kirim proposal ke klien',
  'Rapikan catatan rapat',
  'Perbarui kalender proyek',
].map((title, id) => ({ title, id, done: id >= 3 }))

export function readTasks(raw) {
  if (raw === null) return examples
  const tasks = JSON.parse(raw)
  if (!Array.isArray(tasks) || !tasks.every(task =>
    Number.isSafeInteger(task?.id) && typeof task.title === 'string' &&
    task.title.trim() && typeof task.done === 'boolean' && validDetails(task)
  ) || new Set(tasks.map(task => task.id)).size !== tasks.length) {
    throw new Error('Data tugas tidak valid')
  }
  return tasks
}

export function loadTasks() {
  try {
    return { tasks: readTasks(localStorage.getItem(key)), readable: true }
  } catch {
    return { tasks: [], readable: false }
  }
}

export function filterTasks(tasks, filter, query, { priority, category, due, today = localDay() } = {}) {
  const text = query.trim().toLowerCase()
  return tasks.filter(task =>
    (filter === 'Semua' || task.done === (filter === 'Selesai')) &&
    (!priority || task.priority === priority) &&
    (!category || task.category === category) &&
    (!due || dueStatus(task, today) === due) &&
    [task.title, task.category].some(value => value?.toLowerCase().includes(text))
  )
}

export function restoreTask(tasks, { task, nextId }) {
  const index = tasks.findIndex(item => item.id === nextId)
  return tasks.toSpliced(index < 0 ? tasks.length : index, 0, task)
}

export const priorities = ['Tinggi', 'Sedang', 'Rendah']

export function localDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return [date.getFullYear(), month, day].join('-')
}

export function dueStatus(task, today) {
  if (task.done || !task.due) return ''
  if (task.due < today) return 'Terlambat'
  return task.due === today ? 'Hari ini' : ''
}

function validDetails({ priority, category, due }) {
  if (priority !== undefined && priority !== '' && !priorities.includes(priority)) return false
  if (category !== undefined && typeof category !== 'string') return false
  if (due === undefined || due === '') return true
  if (typeof due !== 'string' || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(due)) return false
  const date = new Date(due + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(due)
}
