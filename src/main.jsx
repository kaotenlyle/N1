import Support from './Support.jsx'
import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, Check, Circle, Layers, ListChecks, Plus, Trash2, Pencil, Search, X } from 'lucide-react'
import { filterTasks, localDay, restoreTask } from './tasks.js'
import { DetailFields, DetailFilters, Badges, readDetails } from './TaskDetails.jsx'
import { Account, Session, useTasks } from './Account.jsx'
import ThemePicker from './ThemePicker.jsx'
import landscape from './landscape.svg'
import './style.css'

function TaskForm({ onAdd }) {
  const [title, setTitle] = useState('')
  function submit(event) {
    event.preventDefault()
    if (!title.trim()) return
    onAdd({ title: title.trim(), ...readDetails(event.currentTarget) })
    event.currentTarget.reset()
    event.currentTarget.querySelector('details').open = false
    setTitle('')
    event.currentTarget.elements.title.focus()
  }
  return (
    <form onSubmit={submit}>
      <div className="flex items-center gap-2 rounded-xl border border-slate-200 p-1.5 pl-4 focus-within:border-blue-500">
        <Circle size={19} className="shrink-0 text-slate-300" />
        <input name="title" aria-label="Tugas baru" className="min-w-0 flex-1 px-1 text-sm outline-none! placeholder:text-slate-500" placeholder="Tambah tugas baru…" maxLength={180} required pattern=".*\S.*" value={title} onChange={event => setTitle(event.target.value)} />
        <button aria-label="Tambah tugas" className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-[#fff] hover:bg-[#1749c4]">
          <Plus size={18} /><span className="hidden sm:inline">Tambah</span>
        </button>
      </div>
      <details className="mt-2 px-1">
        <summary className="cursor-pointer text-sm font-medium text-blue-700">Prioritas, tenggat & kategori</summary>
        <DetailFields />
      </details>
    </form>
  )
}

function TaskList({ today, tasks, searching, onEdit, onToggle, onDelete }) {
  if (!tasks.length) return <p className="py-10 text-center text-sm text-slate-500">{searching ? 'Tidak ada tugas yang cocok.' : 'Tidak ada tugas di sini.'}</p>
  return (
    <ul className="mt-2 divide-y divide-slate-100">
      {tasks.map(task => (
        <TaskRow today={today} key={task.id} task={task} onEdit={onEdit} onToggle={onToggle} onDelete={onDelete} />
      ))}
    </ul>
  )
}

function TaskRow({ today, task, onEdit, onToggle, onDelete }) {
  const [draft, setDraft] = useState(null)
  function save(event) {
    event.preventDefault()
    if (!draft.trim()) return
    onEdit(task.id, { title: draft.trim(), ...readDetails(event.currentTarget) })
    setDraft(null)
  }
  if (draft !== null) return (
    <li className="py-3">
      <form onSubmit={save} onKeyDown={event => {
        if (event.key === 'Escape') setDraft(null)
      }}>
        <div className="flex items-center gap-1">
          <input autoFocus aria-label="Judul tugas" value={draft} maxLength={180} required
            onChange={event => setDraft(event.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-blue-400 p-2 text-sm" />
          <button aria-label="Simpan perubahan" disabled={!draft.trim()} className="rounded-lg bg-blue-600 p-2 text-[#fff] disabled:opacity-40"><Check size={18} /></button>
          <button type="button" aria-label="Batal edit" onClick={() => setDraft(null)} className="rounded-lg p-2 hover:bg-slate-100"><X size={18} /></button>
        </div>
        <DetailFields task={task} />
      </form>
    </li>
  )
  return (
    <li className="py-3">
      <div className="flex items-center justify-between gap-1">
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2 pl-1">
          <span className="relative flex shrink-0">
            <input type="checkbox" checked={task.done} onChange={() => onToggle(task.id)} className="size-5 appearance-none rounded-md border-2 border-slate-300 checked:border-blue-600 checked:bg-blue-600 hover:border-blue-500" />
            {task.done && <Check size={16} strokeWidth={3} className="pointer-events-none absolute left-0.5 top-0.5 text-[#fff]" />}
          </span>
          <span className={'wrap-anywhere text-[15px] ' + (task.done ? 'text-slate-500 line-through' : 'font-medium')}>{task.title}</span>
        </label>
        <button aria-label={'Edit ' + task.title} onClick={() => setDraft(task.title)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-blue-700"><Pencil size={17} /></button>
        <button aria-label={'Hapus ' + task.title} onClick={() => onDelete(task)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 size={17} /></button>
      </div>
      <Badges task={task} today={today} />
    </li>
  )
}

function App({ user, setUser, offline }) {
  const { tasks, setTasks, pending, error, retry } = useTasks(user)
  const [filter, setFilter] = useState('Semua')
  const [removed, setRemoved] = useState(null)
  const [query, setQuery] = useState('')
  const [details, setDetails] = useState({})
  const [today, setToday] = useState(localDay)
  useEffect(() => {
    const timer = setInterval(() => setToday(localDay()), 30000)
    return () => clearInterval(timer)
  }, [])
  const done = tasks.filter(task => task.done).length
  const percent = tasks.length ? Math.round(100 * done / tasks.length) : 0
  const categories = [...new Set(tasks.map(task => task.category).filter(Boolean))].sort()
  const visible = filterTasks(tasks, filter, query, { ...details, today })
  function edit(id, changes) {
    setTasks(previous => previous.map(task => task.id === id ? { ...task, ...changes } : task))
  }
  function add(fields) {
    const id = tasks.reduce((next, task) => Math.max(next, task.id + 1), (removed?.task.id ?? -1) + 1)
    setTasks(previous => [{ ...fields, done: false, id }, ...previous])
    setDetails({})
    setQuery('')
    setFilter('Semua')
  }
  function toggle(id) {
    setTasks(previous => previous.map(task => task.id === id ? { ...task, done: !task.done } : task))
  }
  function remove(task) {
    setRemoved({ task, nextId: tasks[tasks.indexOf(task) + 1]?.id })
    setTasks(previous => previous.filter(item => item.id !== task.id))
  }
  return (
    <main className="mx-auto max-w-4xl px-4 pb-12 sm:px-8">
      <header className="flex items-center justify-between gap-3 py-5 sm:py-7">
        <div className="flex items-center gap-2 text-xl font-bold tracking-tight"><Layers className="rounded-xl bg-blue-600 p-2 text-[#fff]" size={38} />Ruang</div>
        <div className="ml-auto hidden items-center gap-2 pr-3 text-sm font-medium text-slate-600 sm:flex"><CalendarDays size={16} />{new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}</div>
        <ThemePicker />
      </header>
      <section className="relative isolate overflow-hidden rounded-3xl bg-(--sky) px-5 py-6 sm:px-10 sm:py-9">
        <img src={landscape} alt="" className="absolute inset-y-0 right-0 -z-10 h-full max-w-none translate-x-44 opacity-30 sm:translate-x-20 sm:opacity-100 md:translate-x-0" />
        <p className="mb-2 text-xs font-medium sm:hidden">{new Date().toLocaleDateString('id-ID', { dateStyle: 'full' })}</p>
        <h1 className="mb-5 text-3xl font-bold tracking-tight sm:text-4xl">Tugas saya</h1>
        <div className="max-w-64 text-sm font-medium">
          <div className="mb-2 flex justify-between" aria-live="polite">{done} dari {tasks.length} tugas selesai <strong className="text-blue-700">{percent}%</strong></div>
          <div className="h-2 overflow-hidden rounded-full bg-white"><div className="h-full rounded-full bg-blue-600 transition-all" style={{width: percent + '%'}} /></div>
        </div>
      </section>
      <Account user={user} setUser={setUser} offline={offline} tasks={tasks} pending={pending} error={error} retry={retry} />
      <fieldset disabled={pending} className="min-w-0 mt-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:px-8 sm:pt-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 className="flex items-center gap-2 text-lg font-bold"><ListChecks size={22} className="text-blue-700" />Daftar tugas</h2>
          <div className="flex w-full rounded-xl bg-slate-100 sm:w-auto p-1 text-sm font-medium text-slate-600">
            {['Semua', 'Aktif', 'Selesai'].map(name => <button key={name} aria-pressed={filter === name} onClick={() => setFilter(name)} className="flex-1 rounded-lg px-2 py-1.5 sm:px-3 hover:text-blue-700 aria-pressed:bg-white aria-pressed:text-blue-700 aria-pressed:shadow-sm">{name}</button>)}
          </div>
        </div>
        <datalist id="categories">{categories.map(name => <option key={name} value={name} />)}</datalist>
        <TaskForm onAdd={add} />
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-slate-50 px-4 text-slate-500 focus-within:ring-2 focus-within:ring-blue-500">
          <Search size={18} />
          <input aria-label="Cari tugas" placeholder="Cari tugas atau kategori…" value={query} onChange={event => setQuery(event.target.value)} className="min-w-0 flex-1 py-3 text-sm text-slate-800 outline-none!" />
          {query && <button aria-label="Bersihkan pencarian" onClick={() => setQuery('')} className="p-2"><X size={16} /></button>}
        </div>
        <DetailFilters categories={details.category && !categories.includes(details.category) ? [...categories, details.category] : categories} value={details} onChange={setDetails} />
        <TaskList today={today} tasks={visible} searching={Boolean(query.trim()) || Object.values(details).some(Boolean)} onEdit={edit} onToggle={toggle} onDelete={remove} />
        {removed && <div role="status" className="flex justify-between rounded-lg bg-slate-100 p-3 text-sm">Tugas dihapus<button className="font-semibold text-blue-700" onClick={() => { setTasks(restoreTask(tasks, removed)); setRemoved(null) }}>Urungkan</button></div>}
      </fieldset>
      <Support />
    </main>
  )
}

createRoot(document.getElementById('root')).render(
  <Session>{(user, setUser, offline) => (
    <App key={user?.name || 'guest-mode'} user={user} setUser={setUser} offline={offline} />
  )}</Session>
)
