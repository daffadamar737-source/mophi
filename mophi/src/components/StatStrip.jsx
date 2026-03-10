import React from 'react'
import { useCommandCenter } from '../hooks/useCommandCenter'

function Stat({ label, value, color, onClick }) {
  return (
    <button onClick={onClick}
      className={`bg-white dark:bg-slate-800 rounded-xl p-3 text-center border border-slate-200
        dark:border-slate-700 hover:-translate-y-0.5 hover:shadow-md transition-all relative overflow-hidden`}>
      <div className={`absolute bottom-0 left-0 right-0 h-0.5 ${color}`}/>
      <div className="text-2xl font-black leading-none mb-1">{value}</div>
      <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wide">{label}</div>
    </button>
  )
}

export default function StatStrip({ onFilter }) {
  const { data = [] } = useCommandCenter()

  let gtt=0, sutm=0, perlu=0, verif=0, selesai=0
  data.forEach(r => {
    r.sheetName === 'GTT' ? gtt++ : sutm++
    const st = r.statusPusertif || ''
    if (st.includes('Perlu')) perlu++
    else if (st.includes('Menunggu')) verif++
    else if (st.includes('Selesai')) selesai++
  })

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 mb-3">
      <Stat label="GTT"           value={gtt}      color="bg-gradient-to-r from-violet-500 to-indigo-500" onClick={() => onFilter('sheet','GTT')} />
      <Stat label="SUTRSUTM"      value={sutm}     color="bg-gradient-to-r from-cyan-500 to-blue-500"    onClick={() => onFilter('sheet','SUTRSUTM')} />
      <Stat label="Perlu Perbaikan" value={perlu}  color="bg-red-500"     onClick={() => onFilter('statusPusertif','Perlu Perbaikan')} />
      <Stat label="Menunggu Verif"  value={verif}  color="bg-amber-500"   onClick={() => onFilter('statusPusertif','Menunggu Verifikasi')} />
      <Stat label="Selesai"         value={selesai} color="bg-emerald-500" onClick={() => onFilter('statusPusertif','Selesai')} />
      <Stat label="Total"           value={data.length} color="bg-pln-700" onClick={() => onFilter('reset','')} />
    </div>
  )
}
