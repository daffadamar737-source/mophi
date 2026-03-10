# MOPHI — Monitoring Pending Hasil Inspeksi

React + Vite frontend · Google Apps Script backend

---

## 🚀 Setup (jalankan sekali)

### 1. Install dependencies
```bash
npm install
```

### 2. Set URL Apps Script
Buat file `.env.local` di root project:
```
VITE_GAS_URL=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

### 3. Dev mode
```bash
npm run dev
# buka http://localhost:3000
```

### 4. Build untuk production
```bash
npm run build
# output di folder /dist
```

---

## ☁️ Deploy ke Vercel (gratis)

1. Push project ke GitHub
2. Buka [vercel.com](https://vercel.com) → New Project → Import repo
3. Di Environment Variables tambahkan:
   - `VITE_GAS_URL` = URL Apps Script Anda
4. Klik Deploy → selesai ✅

---

## 📋 Update Code.gs

1. Paste `Code.gs` ke Apps Script Editor
2. **Jalankan `setupAll()`** sekali (tambah kolom baru ke sheet)
3. Deploy → **New Deployment** → Web App
   - Execute as: **Me**
   - Who has access: **Anyone**
4. Copy URL deployment → paste ke `VITE_GAS_URL`

---

## 📁 Struktur Project

```
mophi/
├── src/
│   ├── components/
│   │   ├── CommandCenter.jsx   ← tabel utama (virtualized)
│   │   ├── SheetTable.jsx      ← data GTT/SUTRSUTM (paginated)
│   │   ├── Sidebar.jsx
│   │   ├── StatStrip.jsx
│   │   ├── StatusSelect.jsx
│   │   ├── HistoryModal.jsx
│   │   └── UploadModal.jsx
│   ├── hooks/
│   │   ├── useCommandCenter.js ← TanStack Query + optimistic update
│   │   └── useSheetData.js
│   ├── lib/
│   │   ├── api.js              ← semua call ke Apps Script
│   │   └── utils.js
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── Code.gs                     ← Apps Script backend (taruh di GAS)
├── index.html                  ← entry point Vite
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## ⚡ Kenapa lebih ringan dari versi HTML lama?

| | HTML lama (GAS iframe) | React + Vite (Vercel) |
|---|---|---|
| Render | Rebuild innerHTML setiap update | Virtual DOM, hanya update yang berubah |
| Tabel 1000+ baris | Semua di DOM | **Virtualisasi** — DOM hanya ~20 baris yang terlihat |
| Data cache | Tidak ada | TanStack Query: 5 menit stale, background refetch |
| Auto-refresh | Setiap 60 detik (fetch + render ulang) | Setiap 5 menit, hanya jika tab aktif |
| Memory D2/D3 | Akumulasi semua halaman | 1 halaman (300 baris) per request |
| Load awal | 1-3 detik (GAS cold start + iframe) | < 500ms (static asset dari Vercel CDN) |
