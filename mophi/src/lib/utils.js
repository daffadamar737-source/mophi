export function statusClass(s) {
  if (!s) return ''
  const l = s.toLowerCase()
  if (l.includes('perlu'))    return 'status-r'
  if (l.includes('menunggu')) return 'status-o'
  if (l.includes('selesai'))  return 'status-g'
  return ''
}

export function statusBgClass(s) {
  if (!s) return ''
  const l = s.toLowerCase()
  if (l.includes('perlu'))    return 'bg-red-50 border-red-200 dark:bg-red-950'
  if (l.includes('menunggu')) return 'bg-amber-50 border-amber-200 dark:bg-amber-950'
  if (l.includes('selesai'))  return 'bg-emerald-50 border-emerald-200 dark:bg-emerald-950'
  return ''
}

export function jenisBadgeClass(jenis) {
  const j = (jenis || '').toLowerCase()
  if (j === 'jtm')   return 'badge-jtm'
  if (j === 'jtr')   return 'badge-jtr'
  return 'badge-gardu'
}

export function formatCoord(koordinat, sheetName) {
  if (!koordinat) return null
  if (sheetName === 'GTT') {
    return [{ label: '', value: koordinat }]
  }
  return koordinat.split('\n')
    .filter(ln => ln.trim())
    .map(ln => {
      const [label, ...rest] = ln.split(': ')
      return { label, value: rest.join(': ') }
    })
}

export function mapsUrl(coord) {
  return `https://maps.google.com/?q=${encodeURIComponent(coord)}`
}
