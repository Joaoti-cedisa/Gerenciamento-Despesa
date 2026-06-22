import axios from 'axios'
import type {
  PendenciasResponse,
  LancamentosResponse,
  Lancamento,
  Fornecedor,
  Cobranca,
  Orcamento,
  DashboardResponse,
  Limite,
} from '@/types'

const api = axios.create({ baseURL: '/api' })

export const pendenciasApi = {
  listar: (competencia?: string) =>
    api.get<PendenciasResponse>('/pendencias', { params: { competencia } }).then((r) => r.data),
}

export const lancamentosApi = {
  listar: (params?: {
    competencia?: string
    fornecedor?: string
    nf_numero?: string
    nf_lancada?: boolean
    dda_confirmado?: boolean
    email_enviado?: boolean
    page?: number
    limit?: number
  }) => api.get<LancamentosResponse>('/lancamentos', { params }).then((r) => r.data),

  criar: (data: {
    cobrancaId: string
    competencia: string
    nf_numero?: string
    valor_realizado?: number
    data_vencimento?: string
    nf_lancada?: boolean
    dda_confirmado?: boolean
    email_enviado?: boolean
    observacoes?: string
  }) => api.post<Lancamento>('/lancamentos', data).then((r) => r.data),

  atualizar: (
    id: string,
    data: Partial<{
      nf_numero: string
      valor_realizado: number
      data_vencimento: string
      nf_lancada: boolean
      dda_confirmado: boolean
      email_enviado: boolean
      observacoes: string
    }>
  ) => api.patch<Lancamento>(`/lancamentos/${id}`, data).then((r) => r.data),

  deletar: (id: string) => api.delete(`/lancamentos/${id}`),
}

export const fornecedoresApi = {
  listar: () => api.get<Fornecedor[]>('/fornecedores').then((r) => r.data),
  criar: (nome: string) => api.post<Fornecedor>('/fornecedores', { nome }).then((r) => r.data),
  atualizar: (id: string, nome: string) =>
    api.patch<Fornecedor>(`/fornecedores/${id}`, { nome }).then((r) => r.data),
  deletar: (id: string) => api.delete(`/fornecedores/${id}`),
}

export const cobrancasApi = {
  listar: (fornecedorId?: string) =>
    api.get<Cobranca[]>('/cobrancas', { params: { fornecedorId } }).then((r) => r.data),
  criar: (data: Omit<Cobranca, 'id' | 'fornecedor' | 'createdAt' | 'updatedAt'>) =>
    api.post<Cobranca>('/cobrancas', data).then((r) => r.data),
  atualizar: (id: string, data: Partial<Cobranca>) =>
    api.patch<Cobranca>(`/cobrancas/${id}`, data).then((r) => r.data),
  deletar: (id: string) => api.delete(`/cobrancas/${id}`),
}

export const orcamentosApi = {
  listar: (ano?: number) =>
    api.get<Orcamento[]>('/orcamentos', { params: { ano } }).then((r) => r.data),
  criar: (data: { fornecedorId: string; ano: number; valor_anual: number }) =>
    api.post<Orcamento>('/orcamentos', data).then((r) => r.data),
  atualizar: (id: string, valor_anual: number) =>
    api.patch<Orcamento>(`/orcamentos/${id}`, { valor_anual }).then((r) => r.data),
  deletar: (id: string) => api.delete(`/orcamentos/${id}`),
  copiarAno: (anoOrigem: number, anoDestino: number) =>
    api
      .post<{ copiados: number; ignorados: number; total: number }>('/orcamentos/copiar', {
        anoOrigem,
        anoDestino,
      })
      .then((r) => r.data),
}

export const dashboardApi = {
  obter: (ano?: number) =>
    api.get<DashboardResponse>('/dashboard', { params: { ano } }).then((r) => r.data),
}

export const limitesApi = {
  listar: (ano?: number) =>
    api.get<Limite[]>('/limites', { params: { ano } }).then((r) => r.data),
  salvar: (ano: number, valor_anual: number) =>
    api.post<Limite>('/limites', { ano, valor_anual }).then((r) => r.data),
  deletar: (id: string) => api.delete(`/limites/${id}`),
}
