import React, { useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'

const themes = [
  ['system', 'Ikuti sistem', Monitor],
  ['light', 'Tema terang', Sun],
  ['dark', 'Tema gelap', Moon],
]

export default function ThemePicker() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)
  const [saved, setSaved] = useState(true)
  function select(value) {
    document.documentElement.dataset.theme = value
    setTheme(value)
    try {
      localStorage.setItem('ruang.theme', value)
      setSaved(true)
    } catch { setSaved(false) }
  }
  return (
    <div className="relative">
      <div role="group" aria-label="Tema tampilan" className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
        {themes.map(([value, label, Icon]) => (
          <button key={value} title={label} aria-label={label} aria-pressed={theme === value}
            onClick={() => select(value)}
            className="rounded-lg p-2.5 text-slate-600 hover:bg-slate-50 aria-pressed:bg-slate-100 aria-pressed:text-blue-700">
            <Icon size={17} />
          </button>
        ))}
      </div>
      {!saved && <p role="status" className="absolute right-0 w-max text-xs text-red-700">Tema tidak tersimpan.</p>}
    </div>
  )
}
