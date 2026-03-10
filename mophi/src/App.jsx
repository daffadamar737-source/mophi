import React, { useState, useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import Sidebar from './components/Sidebar'
import CommandCenter from './components/CommandCenter'
import SheetTable from './components/SheetTable'

export default function App() {
  const [page, setPage]   = useState('d1')
  const [dark, setDark]   = useState(() => localStorage.getItem('mophi-dark') === '1')
  const [sbOpen, setSb]   = useState(false)
  const [refTime, setRefTime] = useState(new Date())
  const qc = useQueryClient()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
    localStorage.setItem('mophi-dark', dark ? '1' : '0')
  }, [dark])

  // Update "X menit lalu" timer
  useEffect(() => {
    const t = setInterval(() => setRefTime(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  function handleRefresh() {
    qc.invalidateQueries()
    setRefTime(new Date())
  }

  const PAGE_TITLE = {
    d1: { title: 'Command Center', sub: 'Monitoring GTT + SUTRSUTM' },
    d2: { title: 'Data GTT Lengkap', sub: 'Seluruh kolom sheet GTT' },
    d3: { title: 'Data SUTRSUTM Lengkap', sub: 'Seluruh kolom sheet SUTRSUTM' },
  }

  return (
    <div className={`flex min-h-screen ${dark ? 'dark' : ''}`}>
      {/* Sidebar overlay (mobile) */}
      {sbOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSb(false)}/>
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 transition-transform duration-300
        ${sbOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}>
        <Sidebar
          page={page}
          onPage={p => { setPage(p); setSb(false) }}
          dark={dark}
          onDark={() => setDark(d => !d)}
          onRefresh={handleRefresh}
        />
      </div>

      {/* Main */}
      <div className="flex-1 flex flex-col min-h-screen lg:ml-[230px]">
        {/* Topbar */}
        <header className="sticky top-0 z-30 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700
          px-4 h-14 flex items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            {/* Hamburger (mobile) */}
            <button onClick={() => setSb(true)}
              className="lg:hidden w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800 text-lg">
              ☰
            </button>
            <div>
              <div className="text-sm font-bold leading-tight">{PAGE_TITLE[page].title}</div>
              <div className="text-xs text-slate-400">{PAGE_TITLE[page].sub}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-400 font-mono hidden sm:block">
              ↺ {Math.round((new Date() - refTime) / 60000)}m lalu
            </span>
            <button onClick={handleRefresh}
              className="w-9 h-9 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800
                text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-base">
              ↺
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 p-4 overflow-hidden" style={{ display: 'flex', flexDirection: 'column' }}>
          {page === 'd1' && <CommandCenter />}
          {page === 'd2' && <SheetTable sheet="GTT" />}
          {page === 'd3' && <SheetTable sheet="SUTRSUTM" />}
        </main>
      </div>
    </div>
  )
}
