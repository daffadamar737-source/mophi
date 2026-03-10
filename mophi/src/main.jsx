import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,      // data dianggap fresh 5 menit
      gcTime:    10 * 60 * 1000,      // hapus cache setelah 10 menit unused
      retry: 2,
      refetchOnWindowFocus: false,    // tidak re-fetch saat tab aktif lagi
    }
  }
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>
)
