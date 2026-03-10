import { useQuery } from '@tanstack/react-query'
import { api } from '../lib/api'

export function useSheetData(sheet, page) {
  const fetcher = sheet === 'GTT' ? api.getGtt : api.getSutrsutm
  return useQuery({
    queryKey: ['sheet', sheet, page],
    queryFn: () => fetcher(page),
    placeholderData: prev => prev, // tampilkan data lama saat loading halaman baru
    staleTime: 5 * 60 * 1000,
  })
}
