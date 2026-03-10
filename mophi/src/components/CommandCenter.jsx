import React, { useState, useMemo, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useCommandCenter } from '../hooks/useCommandCenter'
import { jenisBadgeClass, formatCoord, mapsUrl } from '../lib/utils'
import StatStrip from './StatStrip'
import StatusSelect from './StatusSelect'
import HistoryModal from './HistoryModal'
import UploadModal from './UploadModal'

const ROW_H = 56 // estimated row height px

export default function CommandCenter() {
  const { data = [], isLoading, isError, error, refetch } = useCommandCenter()

  const [search,  setSearch]  = useState('')
  const [filters, setFilters] = useState({})
  const [histRow, setHistRow] = useState(null)
  const [upRow,   setUpRow]   = useState(null)
  const [showFP,  setShowFP]  = useState(false)

  const parentRef = useRef(null)

  // ── filter ──
  const filtered = useMemo(() => {
    const s = search.toLowerCase()
    return data.filter(r => {
      if (filters.sheet && r.sheetName !== filters.sheet) return false
      if (filters.jenis && r.jenis !== filters.jenis) return false
      if (filters.statusPusertif) {
        if (filters.statusPusertif === '_belum') { if (r.statusPusertif) return false }
        else if (r.statusPusertif !== filters.statusPusertif) return false
      }
      if (filters.statusUp3 && r.statusUp3 !== filters.statusUp3) return false
      if (filters.linkDrive === 'ada'   && !r.linkDrive) return false
      if (filters.linkDrive === 'belum' &&  r.linkDrive) return false
      if (s) {
        const hay = [r.namaInstalasi, r.namaTt, r.noGtt, r.penyulang, r.catatan, r.keterangan]
          .join(' ').toLowerCase()
        if (!hay.includes(s)) return false
      }
      return true
    })
  }, [data, search, filters])

  // ── virtualizer: hanya render baris yang terlihat di viewport ──
  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => ROW_H,
    overscan: 8,
  })

  function setFilter(key, value) {
    if (key === 'reset') { setFilters({}); setSearch(''); return }
    setFilters(prev => ({ ...prev, [key]: value || undefined }))
  }

  if (isLoading) return (
    <div className="flex items-center justify-center h-64 text-slate-400">
      <div className="text-center"><div className="text-3xl mb-2">⏳</div>Memuat data...</div>
    </div>
  )
  if (isError) return (
    <div className="flex items-center justify-center h-64 text-red-500">
      <div className="text-center">
        <div className="text-3xl mb-2">❌</div>
        <div className="text-sm mb-3">{error?.message}</div>
        <button onClick={refetch} className="px-4 py-2 bg-pln-700 text-white rounded-lg text-sm font-semibold">Coba Lagi</button>
      </div>
    </div>
  )

  return (
    <div className="flex flex-col h-full">
      <StatStrip onFilter={setFilter} />

      {/* Controls */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-2.5 mb-2 flex flex-wrap gap-2 items-center">
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Cari nama / penyulang / no GTT..."
          className="flex-1 min-w-[160px] border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm
            bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-pln-500"/>
        <select value={filters.jenis||''} onChange={e => setFilter('jenis', e.target.value)}
          className="border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-slate-900">
          <option value="">Semua Jenis</option>
          <option value="Gardu">Gardu (GTT)</option>
          <option value="JTR">JTR</option>
          <option value="JTM">JTM</option>
        </select>
        <select value={filters.sheet||''} onChange={e => setFilter('sheet', e.target.value)}
          className="border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-slate-900">
          <option value="">GTT + SUTRSUTM</option>
          <option value="GTT">GTT saja</option>
          <option value="SUTRSUTM">SUTRSUTM saja</option>
        </select>
        <button onClick={() => setShowFP(v => !v)}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors">
          ⚙ Filter
        </button>
        <button onClick={() => setFilter('reset')}
          className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors">
          ↺ Reset
        </button>
      </div>

      {/* Filter Panel */}
      {showFP && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-3 mb-2 flex flex-wrap gap-3">
          {[
            { key:'statusPusertif', label:'Status Pusertif', opts:['Perlu Perbaikan','Menunggu Verifikasi','Selesai','_belum:Belum Diisi'] },
            { key:'statusUp3',      label:'Status UP3',      opts:['Perlu Perbaikan','Menunggu Verifikasi','Selesai'] },
            { key:'linkDrive',      label:'Link Drive',      opts:['ada:Sudah Upload','belum:Belum Upload'] },
          ].map(({ key, label, opts }) => (
            <div key={key} className="flex flex-col gap-1 min-w-[130px]">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</label>
              <select value={filters[key]||''} onChange={e => setFilter(key, e.target.value)}
                className="border border-slate-200 dark:border-slate-600 rounded-lg px-2 py-1.5 text-sm bg-white dark:bg-slate-900">
                <option value="">Semua</option>
                {opts.map(o => {
                  const [v,l] = o.includes(':') ? o.split(':') : [o,o]
                  return <option key={v} value={v}>{l}</option>
                })}
              </select>
            </div>
          ))}
        </div>
      )}

      <div className="text-xs text-slate-400 font-mono mb-1.5 px-0.5">
        {filtered.length} dari {data.length} data
      </div>

      {/* Virtualized Table */}
      <div ref={parentRef}
        className="flex-1 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm bg-white dark:bg-slate-900"
        style={{ minHeight: 0 }}>
        <table className="w-full text-xs border-collapse" style={{ minWidth: 960 }}>
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-50 dark:bg-slate-800 text-slate-400 uppercase text-[9px] font-bold tracking-wide">
              {['No','Jenis','Nama TT','No GTT','Penyulang','Koordinat','Catatan / Pending',
                'Hasil Inspeksi / Status Item','Drive & Hist','Status UP3/ULP','Status Pusertif'
              ].map(h => (
                <th key={h} className="px-2 py-2 text-left border-b border-r border-slate-200 dark:border-slate-700 last:border-r-0 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Spacer atas */}
            {virtualizer.getVirtualItems()[0]?.start > 0 && (
              <tr><td colSpan={11} style={{ height: virtualizer.getVirtualItems()[0].start }} /></tr>
            )}
            {virtualizer.getVirtualItems().map(vRow => {
              const r = filtered[vRow.index]
              if (!r) return null
              return <CCRow key={r.sheetName+r.rowIndex} r={r} i={vRow.index}
                onHist={setHistRow} onUpload={setUpRow} />
            })}
            {/* Spacer bawah */}
            {(() => {
              const items = virtualizer.getVirtualItems()
              const last = items[items.length - 1]
              const remaining = last ? virtualizer.getTotalSize() - last.end : 0
              return remaining > 0 ? <tr><td colSpan={11} style={{ height: remaining }} /></tr> : null
            })()}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="text-center py-12 text-slate-400">Tidak ada data</div>
        )}
      </div>

      {/* Modals */}
      {histRow && <HistoryModal row={histRow} onClose={() => setHistRow(null)} />}
      {upRow   && <UploadModal  row={upRow}   onClose={() => setUpRow(null)} />}
    </div>
  )
}

// ── Memoized row — hanya re-render kalau datanya berubah ──
const CCRow = React.memo(function CCRow({ r, i, onHist, onUpload }) {
  const coords = formatCoord(r.koordinat, r.sheetName)

  return (
    <tr className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
      <td className="px-2 py-1.5 text-slate-400 text-center border-r border-slate-100 dark:border-slate-800">{i+1}</td>

      {/* Jenis */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800 whitespace-nowrap">
        <span className={jenisBadgeClass(r.jenis)}>{r.jenis}</span>
        <span className="ml-1 text-[9px] bg-pln-50 text-pln-700 dark:bg-slate-700 dark:text-slate-300 px-1 rounded font-semibold">
          {r.sheetName}
        </span>
      </td>

      {/* Nama TT */}
      <td className="px-2 py-1.5 font-semibold border-r border-slate-100 dark:border-slate-800 max-w-[110px]">
        {r.namaTt || r.namaInstalasi || '—'}
      </td>

      {/* No GTT */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800">
        {r.jenis === 'JTM'
          ? <span className="text-slate-300">—</span>
          : <span className="font-mono text-[11px]">{r.noGtt || '—'}</span>}
      </td>

      {/* Penyulang */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800">{r.penyulang || '—'}</td>

      {/* Koordinat */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800 max-w-[110px]">
        {!coords ? <span className="text-slate-300">—</span> : (
          <div className="space-y-0.5">
            {coords.map((c, ci) => (
              <div key={ci} className="flex items-center gap-1 text-[10px] leading-tight">
                {c.label && <b className="text-pln-700 text-[9px]">{c.label}</b>}
                {c.value
                  ? <a href={mapsUrl(c.value)} target="_blank" rel="noreferrer"
                      className="text-pln-700 hover:underline truncate max-w-[90px]">📍 {c.value}</a>
                  : <span className="text-slate-300">—</span>}
              </div>
            ))}
          </div>
        )}
      </td>

      {/* Catatan */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800 max-w-[160px]">
        <div className="whitespace-pre-wrap line-clamp-3">{r.catatan || '—'}</div>
      </td>

      {/* Keterangan */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800 max-w-[150px]">
        <div className="whitespace-pre-wrap line-clamp-3">{r.keterangan || '—'}</div>
      </td>

      {/* Drive & Hist */}
      <td className="px-2 py-1.5 text-center border-r border-slate-100 dark:border-slate-800">
        {r.linkDrive
          ? <a href={r.linkDrive} target="_blank" rel="noreferrer"
              className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold text-white bg-pln-700 hover:bg-pln-500">
              📁 Drive
            </a>
          : <button onClick={() => onUpload(r)}
              className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold text-white bg-slate-400 hover:bg-slate-500">
              ⬆ Upload
            </button>
        }
        <button onClick={() => onHist(r)}
          className="mt-1 flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold
            bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300 hover:bg-sky-200 w-full justify-center">
          📋 Hist
        </button>
      </td>

      {/* Status UP3 */}
      <td className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800">
        <StatusSelect value={r.statusUp3} sheetName={r.sheetName} rowIndex={r.rowIndex} colName="UP3" />
      </td>

      {/* Status Pusertif */}
      <td className="px-2 py-1.5">
        <StatusSelect value={r.statusPusertif} sheetName={r.sheetName} rowIndex={r.rowIndex} colName="Pusertif" />
      </td>
    </tr>
  )
})
