import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useCommandCenter() {
  return useQuery({
    queryKey: ['commandCenter'],
    queryFn: () => api.getCommandCenter().then(r => r.data),
    refetchInterval: 5 * 60 * 1000, // background refetch tiap 5 menit
  })
}

export function useSummary() {
  return useQuery({
    queryKey: ['summary'],
    queryFn: () => api.getSummary().then(r => r.data),
    refetchInterval: 2 * 60 * 1000,
  })
}

export function useHistory(sheetName, namaInstalasi, enabled) {
  return useQuery({
    queryKey: ['history', sheetName, namaInstalasi],
    queryFn: () => api.getHistory(sheetName, namaInstalasi),
    enabled: !!enabled,
    staleTime: 0, // history selalu fresh
  })
}

export function useUpdateStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sheetName, rowIndex, colName, newValue }) =>
      api.updateStatus(sheetName, rowIndex, colName, newValue),
    onSuccess: (data, vars) => {
      if (data.success) {
        // Optimistic update: patch CC cache langsung tanpa re-fetch
        qc.setQueryData(['commandCenter'], old => {
          if (!old) return old
          return old.map(r => {
            if (r.sheetName !== vars.sheetName || r.rowIndex !== vars.rowIndex) return r
            const updated = { ...r }
            if (vars.colName === 'UP3') {
              updated.statusUp3 = vars.newValue
            } else {
              updated.statusPusertif = vars.newValue
              if (vars.newValue === 'Perlu Perbaikan' || vars.newValue === 'Selesai')
                updated.statusUp3 = vars.newValue
              if (vars.newValue === 'Menunggu Verifikasi')
                updated.statusUp3 = 'Menunggu Verifikasi'
            }
            return updated
          })
        })
        qc.invalidateQueries({ queryKey: ['summary'] })
      }
    }
  })
}

export function useUpdateLinkDrive() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ sheetName, rowIndex, newLink }) =>
      api.updateLinkDrive(sheetName, rowIndex, newLink),
    onSuccess: (data, vars) => {
      if (data.success) {
        qc.setQueryData(['commandCenter'], old => {
          if (!old) return old
          return old.map(r => {
            if (r.sheetName !== vars.sheetName || r.rowIndex !== vars.rowIndex) return r
            return { ...r, linkDrive: vars.newLink, statusUp3: 'Menunggu Verifikasi', statusPusertif: 'Menunggu Verifikasi' }
          })
        })
      }
    }
  })
}
