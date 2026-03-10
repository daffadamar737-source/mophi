import React from 'react'
import { statusClass } from '../lib/utils'
import { useUpdateStatus } from '../hooks/useCommandCenter'

const OPTIONS = ['', 'Perlu Perbaikan', 'Menunggu Verifikasi', 'Selesai']

export default function StatusSelect({ value, sheetName, rowIndex, colName }) {
  const { mutate, isPending } = useUpdateStatus()

  function handleChange(e) {
    const newValue = e.target.value
    if (!newValue || newValue === value) return
    mutate({ sheetName, rowIndex, colName, newValue }, {
      onError: () => alert('Gagal menyimpan status'),
      onSuccess: (data) => {
        if (data?.blocked) alert('⚠️ Hanya Pusertif yang dapat set status Selesai')
      }
    })
  }

  const cls = statusClass(value)

  return (
    <select
      value={value || ''}
      onChange={handleChange}
      disabled={isPending}
      className={`text-[11px] font-semibold rounded-md px-1 py-1 border w-full max-w-[148px] cursor-pointer
        outline-none focus:ring-1 focus:ring-white/50 transition-colors disabled:opacity-60
        ${cls || 'border-slate-200 bg-white text-slate-700 dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200'}`}
    >
      {OPTIONS.map(o => (
        <option key={o} value={o}>{o || '— Pilih Status —'}</option>
      ))}
    </select>
  )
}
