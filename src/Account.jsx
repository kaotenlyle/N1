import React, { useEffect, useState } from 'react'
import { UserRound, RefreshCw } from 'lucide-react'
import { key, loadTasks } from './tasks.js'

async function request(action, data = {}) {
  const response = await fetch('/api/' + action, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Ruang': '1' },
    body: JSON.stringify(data), signal: AbortSignal.timeout(15000),
  })
  if (!response.ok) throw Object.assign(new Error(), { status: response.status })
  return response.json()
}

export function Session({ children }) {
  const [user, setUser] = useState(undefined)
  const [offline, setOffline] = useState(false)
  useEffect(() => {
    request('state').then(setUser).catch(error => {
      setOffline(error.status !== 401)
      setUser(null)
    })
  }, [])
  if (user === undefined) return <p className="p-8 text-center">Memuat ruang kerja…</p>
  return children(user, setUser, offline)
}

export function useTasks(user) {
  const [initial] = useState(() => user || loadTasks())
  const [tasks, setTasks] = useState(initial.tasks)
  const [stored, setStored] = useState(initial)
  const [error, setError] = useState(initial.readable === false ? 'Data lokal tidak dapat dibaca. Perubahan tidak tersimpan.' : '')
  const pending = Boolean(user && stored.tasks !== tasks)
  useEffect(() => {
    if (user || !initial.readable) return
    try {
      localStorage.setItem(key, JSON.stringify(tasks))
      setError('')
    } catch { setError('Penyimpanan browser penuh atau tidak tersedia.') }
  }, [tasks, initial, user])
  useEffect(() => {
    if (!pending || error) return
    request('save', { name: user.name, version: stored.version, tasks })
      .then(result => setStored({ ...result, tasks }))
      .catch(err => {
        const messages = {
          401: 'Sesi berakhir. Muat ulang dan masuk kembali.',
          409: 'Akun atau daftar di server berubah. Muat ulang untuk mengambil data server.',
          413: 'Ukuran daftar melebihi 1 MB.',
        }
        setError(messages[err.status] || 'Gagal menyimpan ke server.')
      })
  }, [pending, stored, user, error, tasks])
  useEffect(() => {
    if (!pending) return
    const warn = event => { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [pending])
  return { tasks, setTasks, pending, error, retry: () => setError('') }
}

const button = 'rounded-lg px-3 py-2 font-medium text-blue-700 hover:bg-slate-100 disabled:opacity-50'
const field = 'mt-1 block w-full rounded-lg border border-slate-200 bg-white p-2'

export function Account({ user, setUser, offline, tasks, pending, error, retry }) {
  const [mode, setMode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const register = mode === 'register'
  function open(next) {
    setMessage('')
    setMode(next)
  }
  async function submit(event) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setBusy(true)
    try {
      const result = await request(mode, {
        name: data.get('name'), password: data.get('password'),
        tasks: register && data.has('copy') ? tasks : [],
      })
      setUser(result)
    } catch (err) {
      const messages = { 401: 'Nama pengguna atau kata sandi salah.', 409: 'Nama pengguna sudah dipakai.', 429: 'Coba lagi dalam satu menit.', 413: 'Daftar terlalu besar untuk disalin.' }
      setMessage(messages[err.status] || 'Gagal menghubungi server akun.')
    } finally { setBusy(false) }
  }
  async function logout() {
    setBusy(true)
    try {
      await request('logout')
      setUser(null)
    } catch { setMessage('Gagal keluar. Coba lagi.') }
    finally { setBusy(false) }
  }
  return (
    <section className="mt-4 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-1">
        <UserRound size={17} className="mx-1 text-slate-500" />
        <span className="mr-auto min-w-0 truncate font-medium">{user ? '@' + user.name : 'Mode lokal'}</span>
        {user ? <>
          <span role="status" className="text-xs text-slate-600">{error ? 'Belum tersimpan' : pending ? 'Menyimpan…' : 'Tersimpan'}</span>
          <button className={button} aria-label="Muat ulang tugas" title="Muat ulang tugas" disabled={busy || pending && !error} onClick={() => location.reload()}><RefreshCw size={16} /></button>
          <button disabled={busy || pending} onClick={logout} className={button}>Keluar</button>
        </> : <>
          <button disabled={busy} className={button} onClick={() => open('login')}>Masuk</button>
          <button disabled={busy} className={button} onClick={() => open('register')}>Daftar</button>
        </>}
      </div>
      {offline && !user && <p role="status">Server akun tidak tersedia. Muat ulang untuk mencoba lagi.</p>}
      {mode && <form key={mode} onSubmit={submit} className="grid gap-3 border-t border-slate-200 p-2 pt-4 sm:grid-cols-2">
        <label>Nama pengguna<input className={field} name="name" required autoComplete="username" pattern="[a-zA-Z0-9_]{3,32}" placeholder="3–32 huruf, angka, atau _" /></label>
        <label>Kata sandi<input className={field} name="password" required type="password" minLength={12} maxLength={128} autoComplete={register ? 'new-password' : 'current-password'} placeholder="Minimal 12 karakter" /></label>
        {register && tasks.length > 0 && <label className="sm:col-span-2"><input type="checkbox" name="copy" /> Salin {tasks.length} tugas lokal ke akun baru</label>}
        <div className="flex gap-2 sm:col-span-2">
          <button disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-[#fff]">{register ? 'Buat akun' : 'Masuk ke akun'}</button>
          <button type="button" disabled={busy} className={button} onClick={() => open('')}>Batal</button>
        </div>
      </form>}
      {message && <p role="alert" className="p-2 text-red-700">{message}</p>}
      {error && <div role="alert" className="p-2 text-red-700">{error} {user && <>
        Perubahan yang belum tersimpan hilang saat dimuat ulang.
        <button className={button} onClick={retry}>Coba lagi</button>
        <a className={button} download="tugas.json" href={'data:application/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(tasks))}>Unduh salinan</a>
      </>}</div>}
    </section>
  )
}
