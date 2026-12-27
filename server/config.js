export function supportUrl(value) {
  if (!value) return null
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password) {
    throw new Error('RUANG_SUPPORT_URL harus berupa tautan HTTPS publik tanpa kredensial.')
  }
  return url.href
}
