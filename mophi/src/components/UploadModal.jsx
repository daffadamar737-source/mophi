import React, { useState } from 'react'
import { useUpdateLinkDrive } from '../hooks/useCommandCenter'

export default function UploadModal({ row, onClose }) {
  const [link, setLink] = useState('')
  const { mutate, isPending } = useUpdateLinkDrive()

  function handleSubmit() {
    if (!link.trim()) { alert('Link tidak boleh kosong'); return }
    mutate({ sheetName: row.sheetName, rowIndex: row.rowIndex, newLink: link.trim() }, {
      onSuccess: () => onClose(),
      onError: () => alert('Gagal menyimpan link')
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4"
      onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="bg-white dark:bg-slate-900 rounded-xl p-5 w-full max-w-sm shadow-2xl">
        <h3 className="text-sm font-bold text-pln-700 dark:text-pln-100 mb-1">📎 Upload Link Google Drive</h3>
        <p className="text-xs text-slate-500 mb-3">
          Status UP3 & Pusertif otomatis jadi <b>Menunggu Verifikasi</b> dan notifikasi WA terkirim.
        </p>
        <input
          type="text" value={link} onChange={e => setLink(e.target.value)}
          placeholder="https://drive.google.com/..."
          className="w-full border border-slate-200 dark:border-slate-600 rounded-lg px-3 py-2
            text-sm mb-3 bg-white dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-pln-500"
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          autoFocus
        />
        <div className="flex gap-2 justify-end">
          <button onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-100 dark:bg-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors">
            Batal
          </button>
          <button onClick={handleSubmit} disabled={isPending}
            className="px-4 py-2 rounded-lg bg-pln-700 text-white text-sm font-semibold hover:bg-pln-500 transition-colors disabled:opacity-60">
            {isPending ? '⏳ Menyimpan...' : '💾 Simpan'}
          </button>
        </div>
      </div>
    </div>
  )
}
