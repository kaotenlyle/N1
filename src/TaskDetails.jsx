import React from 'react'
import { CalendarDays, Flag, Tag } from 'lucide-react'
import { priorities, dueStatus } from './tasks.js'

const field = 'mt-1 block w-full min-w-0 rounded-lg border border-slate-200 bg-white p-2 text-sm text-slate-800'
const colors = {
  Tinggi: 'bg-red-50 text-red-700',
  Sedang: 'bg-amber-50 text-amber-800',
  Rendah: 'bg-teal-50 text-teal-700',
}

export function readDetails(form) {
  const data = new FormData(form)
  return { priority: data.get('priority'), category: data.get('category').trim(), due: data.get('due') }
}

export function DetailFields({ task = {} }) {
  return (
    <div className="grid gap-3 py-3 text-xs font-medium text-slate-600 sm:grid-cols-3">
      <label className="min-w-0">Prioritas
        <select name="priority" defaultValue={task.priority} className={field}>
          <option value="">Tanpa prioritas</option>
          {priorities.map(name => <option key={name}>{name}</option>)}
        </select>
      </label>
      <label className="min-w-0">Tenggat
        <input name="due" type="date" min="0001-01-01" max="9999-12-31" defaultValue={task.due} className={field} />
      </label>
      <label className="min-w-0">Kategori
        <input name="category" list="categories" maxLength={40} defaultValue={task.category} placeholder="Misalnya, Kerja" className={field} />
      </label>
    </div>
  )
}

export function Badges({ task, today }) {
  if (!task.priority && !task.category && !task.due) return null
  const status = dueStatus(task, today)
  return (
    <div className="flex flex-wrap items-center gap-2 pb-2 pl-9 text-xs text-slate-600">
      {task.priority && <span className={'flex items-center gap-1 rounded-md px-2 py-1 ' + colors[task.priority]}><Flag size={12} />{task.priority}</span>}
      {task.category && <span className="flex min-w-0 items-center gap-1 rounded-md bg-slate-100 px-2 py-1 wrap-anywhere"><Tag className="shrink-0" size={12} />{task.category}</span>}
      {task.due && <time dateTime={task.due} className={'flex items-center gap-1 ' + (status === 'Terlambat' ? 'font-semibold text-red-700' : '')}>
        <CalendarDays size={13} />{status && status + ' · '}{new Date(task.due + 'T12:00:00').toLocaleDateString('id-ID', { dateStyle: 'medium' })}
      </time>}
    </div>
  )
}

export function DetailFilters({ categories, value, onChange }) {
  const choices = [
    ['priority', 'Semua prioritas', priorities],
    ['due', 'Semua tenggat', ['Hari ini', 'Terlambat']],
    ['category', 'Semua kategori', categories],
  ]
  return (
    <div className="grid grid-cols-2 items-center gap-2 pt-3 text-xs text-slate-600 sm:flex sm:flex-wrap">
      {choices.map(([key, label, options]) => (
        <select key={key} aria-label={label} value={value[key] || ''}
          onChange={event => onChange({ ...value, [key]: event.target.value })}
          data-active={Boolean(value[key])} className="data-[active=true]:text-blue-700 data-[active=true]:border-blue-500 min-h-10 min-w-0 max-w-full rounded-lg border border-slate-200 px-1 sm:px-3">
          <option value="">{label}</option>
          {options.map(option => <option key={option}>{option}</option>)}
        </select>
      ))}
      {Object.values(value).some(Boolean) && <button className="p-2 font-medium text-blue-700" onClick={() => onChange({})}>Atur ulang detail</button>}
    </div>
  )
}
