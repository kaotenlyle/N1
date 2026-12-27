import React, { useEffect, useState } from 'react'
import { Heart, ExternalLink } from 'lucide-react'

export default function Support() {
  const [url, setUrl] = useState(null)
  useEffect(() => {
    fetch('/api/config').then(response => response.json()).then(config => {
      if (config.supportUrl?.startsWith('https://')) setUrl(config.supportUrl)
    }).catch(() => setUrl(null))
  }, [])
  if (!url) return null
  return (
    <footer className="mt-6 text-center text-sm text-slate-600">
      <p>Ruang gratis digunakan. Dukungan Anda membantu pengembangan fitur baru.</p>
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 font-medium text-blue-700 hover:bg-slate-100">
        <Heart size={16} /> Dukung Ruang <ExternalLink size={14} />
      </a>
      <p className="mt-1 text-xs">Pembayaran melalui {new URL(url).hostname}</p>
    </footer>
  )
}
