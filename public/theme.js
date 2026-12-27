let theme = 'system'
try {
  const saved = localStorage.getItem('ruang.theme')
  if (saved === 'dark' || saved === 'light') theme = saved
} catch {}
document.documentElement.dataset.theme = theme
