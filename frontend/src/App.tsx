import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'
import { Layout } from '@/components/Layout'
import { Pendencias } from '@/pages/Pendencias'
import { Lancamentos } from '@/pages/Lancamentos'
import { Dashboard } from '@/pages/Dashboard'
import { Cadastros } from '@/pages/Cadastros'

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/pendencias" replace />} />
            <Route path="pendencias" element={<Pendencias />} />
            <Route path="lancamentos" element={<Lancamentos />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="cadastros" element={<Cadastros />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
