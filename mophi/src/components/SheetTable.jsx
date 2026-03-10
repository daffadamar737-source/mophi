import React, { useState } from 'react'
import { useSheetData } from '../hooks/useSheetData'

export default function SheetTable({ sheet }) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const { data, isLoading, isFetching, isError } = useSheetData(sheet, page)

  const headers = data?.headers ?? []
  const rows    = data?.data    ?? []
  const total   = data?.total   ?? 0
  const totalPg = data?.totalPages ?? 1

  const filtered = search
    ? rows.filter(r => Object.values(r).join(' ').toLowerCase().includes(search.toLowerCase()))
    : rows

  return (
    <div className="flex flex-col h-full gap-2">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-black">{sheet === 'GTT' ? '🔌' : '⚡'} Data {sheet}</span>
          <span className="bg-pln-700 text-white text-xs font-bold px-2 py-0.5 rounded-full">
            {total} data
          </span>
          {isFetching && <span className="text-xs text-slate-400">⏳</span>}
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="🔍 Cari..."
          className="border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-1.5 text-sm
            bg-white dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-pln-500 min-w-[180px]"/>
      </div>

      {/* Info & Pagination */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <span className="text-xs text-slate-400 font-mono">
          Hal {page}/{totalPg} | {filtered.length} baris | Total {total}
        </span>
        <div className="flex items-center gap-1.5">
          <button disabled={page<=1} onClick={() => setPage(1)}
            className="px-2 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-200">
            «
          </button>
          <button disabled={page<=1} onClick={() => setPage(p=>p-1)}
            className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-200">
            ← Prev
          </button>
          <span className="text-xs text-slate-500 px-2">
            {page} / {totalPg}
          </span>
          <button disabled={page>=totalPg} onClick={() => setPage(p=>p+1)}
            className="px-3 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-200">
            Next →
          </button>
          <button disabled={page>=totalPg} onClick={() => setPage(totalPg)}
            className="px-2 py-1 rounded text-xs font-semibold bg-slate-100 dark:bg-slate-700 disabled:opacity-30 hover:bg-slate-200">
            »
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm bg-white dark:bg-slate-900"
        style={{ minHeight: 0 }}>
        {isLoading ? (
          <div className="flex items-center justify-center h-48 text-slate-400">⏳ Memuat...</div>
        ) : isError ? (
          <div className="flex items-center justify-center h-48 text-red-500">❌ Gagal memuat data</div>
        ) : (
          <table className="w-full text-xs border-collapse whitespace-nowrap">
            <thead className="sticky top-0 z-10">
              <tr className="bg-slate-50 dark:bg-slate-800">
                <th className="px-2 py-2 text-left text-[9px] font-bold text-slate-400 uppercase border-b border-r border-slate-200 dark:border-slate-700 w-8">#</th>
                {headers.map((h, i) => (
                  <th key={i} className="px-2 py-2 text-left text-[9px] font-bold text-slate-400 uppercase border-b border-r border-slate-200 dark:border-slate-700 last:border-r-0">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((row, ri) => (
                <tr key={ri} className={`border-b border-slate-100 dark:border-slate-800 ${ri%2===1?'bg-slate-50/50 dark:bg-slate-800/30':''} hover:bg-pln-50/30`}>
                  <td className="px-2 py-1.5 text-slate-400 text-center border-r border-slate-100 dark:border-slate-800">{ri+1}</td>
                  {headers.map((h, hi) => {
                    const v = row[hi]
                    const sv = v instanceof Date ? v.toLocaleDateString('id-ID') : String(v ?? '')
                    return (
                      <td key={hi} className="px-2 py-1.5 border-r border-slate-100 dark:border-slate-800 last:border-r-0 max-w-[200px] overflow-hidden text-ellipsis">
                        {sv.startsWith('http')
                          ? <a href={sv} target="_blank" rel="noreferrer"
                              className="text-pln-700 font-semibold text-[10px] hover:underline">🔗 Link</a>
                          : sv}
                      </td>
                    )
                  })}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={headers.length+1} className="text-center py-12 text-slate-400">Tidak ada data</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
