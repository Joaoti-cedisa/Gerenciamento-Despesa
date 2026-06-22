export type FormaPagamento = 'DDA' | 'DEPOSITO'
export type Frequencia = 'MENSAL' | 'TRIMESTRAL' | 'SEMESTRAL' | 'ANUAL' | 'EVENTUAL'

export interface Fornecedor {
  id: string
  nome: string
  _count?: { cobracas: number }
  createdAt: string
  updatedAt: string
}

export interface Cobranca {
  id: string
  fornecedorId: string
  fornecedor: Fornecedor
  descricao: string
  valor_sugerido: number | null
  tem_contrato: boolean
  forma_pagamento: FormaPagamento
  padrao_emissao: number | null
  prazo_vencimento: number | null
  frequencia: Frequencia
  mes_inicio: number
  observacoes: string | null
  ativa: boolean
  createdAt: string
  updatedAt: string
}

export interface Orcamento {
  id: string
  fornecedorId: string
  fornecedor: Fornecedor
  ano: number
  valor_anual: number
  createdAt: string
  updatedAt: string
}

export interface LancamentoResumido {
  id: string
  nf_numero: string | null
  valor_realizado: number | null
  nf_lancada: boolean
  dda_confirmado: boolean
  email_enviado: boolean
  observacoes: string | null
}

export interface Pendencia {
  cobrancaId: string
  fornecedor: string
  descricao: string
  valor_sugerido: number | null
  forma_pagamento: FormaPagamento
  frequencia: Frequencia
  tem_contrato: boolean
  data_vencimento: string | null
  dias_restantes: number | null
  urgente: boolean
  lancamento: LancamentoResumido | null
}

export interface PendenciasResponse {
  competencia: string
  pendencias: Pendencia[]
}

export interface Lancamento {
  id: string
  competencia: string
  fornecedor: string
  descricao: string
  forma_pagamento: FormaPagamento
  nf_numero: string | null
  valor_realizado: number | null
  data_vencimento: string | null
  nf_lancada: boolean
  dda_confirmado: boolean
  email_enviado: boolean
  observacoes: string | null
  createdAt: string
  updatedAt: string
}

export interface LancamentosResponse {
  data: Lancamento[]
  total: number
  page: number
  limit: number
}

export interface DashboardFornecedor {
  fornecedor: string
  orcado: number
  realizado: number
  desvio: number
  desvioPercentual: number | null
}

export interface DashboardMes {
  competencia: string
  realizado: number
}

export interface DashboardResponse {
  ano: number
  totalOrcado: number
  totalRealizado: number
  desvioTotal: number
  limiteAnual: number | null
  limiteMensal: number | null
  porFornecedor: DashboardFornecedor[]
  porMes: DashboardMes[]
}

export interface Limite {
  id: string
  ano: number
  valor_anual: number
  createdAt: string
  updatedAt: string
}
