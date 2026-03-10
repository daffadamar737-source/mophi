/**
 * MOPHI — API Layer
 * Semua call ke Apps Script Web App melalui file ini.
 * Ganti GAS_URL dengan URL deployment Apps Script Anda.
 */

// ── GANTI INI dengan URL deploy Apps Script Anda ──
export const GAS_URL = import.meta.env.VITE_GAS_URL ||
  'https://script.google.com/macros/s/AKfycbzEhJzMFLlFkEz3ZTlvKB_4JXhZVM8-ykuhAx0xx-LRPCwmh9B7Ogrv4T_W7W3gm1mv/exec'

async function call(params) {
  const url = new URL(GAS_URL)
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v))
  const res = await fetch(url.toString(), { method: 'GET' })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (!data.success) throw new Error(data.error || 'Server error')
  return data
}

async function post(body) {
  const res = await fetch(GAS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body).toString()
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const data = await res.json()
  if (!data.success && !data.nochange && !data.blocked) throw new Error(data.error || 'Server error')
  return data
}

// ── QUERIES ──
export const api = {
  getCommandCenter: () => call({ action: 'getCC' }),
  getSummary:       () => call({ action: 'getSummary' }),
  getGtt:      (page) => call({ action: 'getGtt', page }),
  getSutrsutm: (page) => call({ action: 'getSutrsutm', page }),
  getHistory:  (sheetName, namaInstalasi) =>
    call({ action: 'getHistory', sheetName, namaInstalasi }),

  // ── MUTATIONS ──
  updateStatus: (sheetName, rowIndex, colName, newValue) =>
    post({ action: 'updateStatus', sheetName, rowIndex, colName, newValue }),
  updateLinkDrive: (sheetName, rowIndex, newLink) =>
    post({ action: 'updateLinkDrive', sheetName, rowIndex, newLink }),
}
