import React from 'react'
import { useSummary } from '../hooks/useCommandCenter'

const NAV = [
  { id: 'd1', icon: '🏠', label: 'Command Center' },
  { id: 'd2', icon: '🔌', label: 'Data GTT',      badge: 'gtt' },
  { id: 'd3', icon: '⚡', label: 'Data SUTRSUTM', badge: 'sutm' },
]

export default function Sidebar({ page, onPage, dark, onDark, onRefresh }) {
  const { data: summary } = useSummary()
  const gtt  = summary?.GTT?.total  ?? '—'
  const sutm = summary?.SUTRSUTM?.total ?? '—'
  const badges = { gtt, sutm }

  return (
    <aside className="w-[230px] fixed inset-y-0 left-0 z-50 flex flex-col
      bg-gradient-to-b from-[#07305a] to-[#0b4f8a] shadow-xl">
      {/* Brand */}
      <div className="flex items-center gap-3 px-4 py-4 border-b border-white/10">
        <img src="https://upload.wikimedia.org/wikipedia/commons/9/97/Logo_PLN.png"
          className="h-9 flex-shrink-0" alt="PLN"/>
        <div>
          <div className="text-white font-black text-lg tracking-widest leading-none">MOPHI</div>
          <div className="text-white/45 text-[9px] mt-1 leading-tight">
            Monitoring Pending Hasil Inspeksi
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest px-3 pb-1 pt-2">
          Dashboard
        </p>
        {NAV.map(n => (
          <button key={n.id}
            onClick={() => onPage(n.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all
              ${page === n.id
                ? 'bg-white/15 text-white font-bold'
                : 'text-white/65 hover:bg-white/10 hover:text-white'
              }`}
          >
            <span className="w-5 text-center text-base">{n.icon}</span>
            <span className="flex-1 text-left">{n.label}</span>
            {n.badge && (
              <span className="bg-white/20 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {badges[n.badge]}
              </span>
            )}
          </button>
        ))}
      </nav>

      {/* Footer */}
      <div className="px-2 py-2 border-t border-white/10 space-y-0.5">
        <button onClick={onDark}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/45 text-xs hover:bg-white/8 hover:text-white/85 transition-all">
          <span>{dark ? '☀️' : '🌙'}</span> {dark ? 'Light Mode' : 'Dark Mode'}
        </button>
        <button onClick={onRefresh}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-white/45 text-xs hover:bg-white/8 hover:text-white/85 transition-all">
          <span>↺</span> Refresh Data
        </button>
      </div>
    </aside>
  )
}
