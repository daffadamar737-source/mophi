import React from 'react'
import { useHistory } from '../hooks/useCommandCenter'
import { statusBgClass } from '../lib/utils'

export default function HistoryModal({ row, onClose }) {
  const { data, isLoading } = useHistory(row.sheetName, row.namaInstalasi, true)
  const items    = data?.items    ?? []
  const userEmail = data?.userEmail ?? ''

  return (
    <div className="fixed inset-0 bg-black/50 z-[9998] flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-slate-900 w-full max-w-lg max-h-[90vh] flex flex-col
        rounded-t-2xl sm:rounded-xl shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-700">
          <h3 className="text-sm font-bold text-pln-700 dark:text-pln-100">
            Riwayat: {row.namaTt || row.namaInstalasi}
          </h3>
          <button onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-xl px-2 rounded">✕</button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto flex-1 p-4 space-y-2">
          {isLoading ? (
            <div className="text-center py-8 text-slate-400">⏳ Memuat...</div>
          ) : (
            <>
              {userEmail && (
                <div className="inline-flex items-center gap-2 bg-sky-100 text-sky-700
                  dark:bg-sky-900 dark:text-sky-300 rounded-full px-3 py-1 text-xs font-semibold mb-3">
                  👤 {userEmail}
                </div>
              )}
              {!items.length ? (
                <div className="text-center py-8 text-slate-400 text-sm">Belum ada riwayat perubahan.</div>
              ) : items.map((h, i) => {
                const st = (h.sesudah || '').toLowerCase()
                const cls = st.includes('selesai') ? 'selesai' : st.includes('perlu') ? 'perlu' : st.includes('verif') ? 'verif' : ''
                return (
                  <div key={i}
                    className={`px-3 py-2 rounded-lg border-l-4 text-sm
                      ${cls === 'selesai' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950'
                        : cls === 'perlu'   ? 'border-red-500 bg-red-50 dark:bg-red-950'
                        : cls === 'verif'   ? 'border-amber-500 bg-amber-50 dark:bg-amber-950'
                        : 'border-slate-200 bg-slate-50 dark:bg-slate-800'}`}>
                    <div className="text-[10px] text-slate-400 font-mono mb-1">{h.timestamp}</div>
                    <span className="font-bold">{h.kolom}</span>
                    <span className="text-slate-400"> {h.sebelum || '—'}</span>
                    <span> → </span>
                    <span className="font-bold">{h.sesudah || '—'}</span>
                  </div>
                )
              })}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
