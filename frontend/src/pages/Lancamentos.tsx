import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { lancamentosApi } from '@/lib/api'
import { formatarData, formatarMoeda, formatarCompetencia, gerarCompetencias } from '@/lib/utils'
import { PaymentBadge } from '@/components/PaymentBadge'
import { Trash2, ChevronLeft, ChevronRight, ChevronDown, Search, X, Sheet, Pencil, Save } from 'lucide-react'
import type { Lancamento } from '@/types'
import * as Dialog from '@radix-ui/react-dialog'
import { cn } from '@/lib/utils'

export function Lancamentos() {
  const [competencia, setCompetencia] = useState('')
  const [page, setPage] = useState(1)
  const [buscaFornecedor, setBuscaFornecedor] = useState('')
  const [buscaNF, setBuscaNF] = useState('')
  const [filtroNfLancada, setFiltroNfLancada] = useState<boolean | undefined>(undefined)
  const [editando, setEditando] = useState<Lancamento | null>(null)
  const [editForm, setEditForm] = useState({ nf_numero: '', valor_realizado: '', data_vencimento: '', observacoes: '' })
  const qc = useQueryClient()
  const competencias = gerarCompetencias(24)

  const abrirEdicao = (l: Lancamento) => {
    setEditForm({
      nf_numero: l.nf_numero ?? '',
      valor_realizado: l.valor_realizado != null ? String(l.valor_realizado) : '',
      data_vencimento: l.data_vencimento ? l.data_vencimento.slice(0, 10) : '',
      observacoes: l.observacoes ?? '',
    })
    setEditando(l)
  }

  const resetPage = () => setPage(1)

  const { data, isLoading } = useQuery({
    queryKey: ['lancamentos', competencia, buscaFornecedor, buscaNF, filtroNfLancada, page],
    queryFn: () =>
      lancamentosApi.listar({
        competencia: competencia || undefined,
        fornecedor: buscaFornecedor || undefined,
        nf_numero: buscaNF || undefined,
        nf_lancada: filtroNfLancada,
        page,
        limit: 50,
      }),
  })

  const temFiltro = buscaFornecedor || buscaNF || filtroNfLancada !== undefined

  const limparFiltros = () => {
    setBuscaFornecedor('')
    setBuscaNF('')
    setFiltroNfLancada(undefined)
    resetPage()
  }

  const deletar = useMutation({
    mutationFn: (id: string) => lancamentosApi.deletar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['lancamentos'] }),
  })

  const atualizar = useMutation({
    mutationFn: (vars: { id: string; data: Partial<Lancamento> }) => lancamentosApi.atualizar(vars.id, vars.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      setEditando(null)
    },
  })

  const salvarEdicao = () => {
    if (!editando) return
    atualizar.mutate({
      id: editando.id,
      data: {
        nf_numero: editForm.nf_numero || null,
        valor_realizado: editForm.valor_realizado ? parseFloat(editForm.valor_realizado.replace(',', '.')) : null,
        data_vencimento: editForm.data_vencimento || null,
        observacoes: editForm.observacoes || null,
      },
    })
  }

  const totalPages = data ? Math.ceil(data.total / 50) : 1

  const exportarExcel = () => {
    const params = new URLSearchParams()
    if (competencia) params.set('competencia', competencia)
    if (buscaFornecedor) params.set('fornecedor', buscaFornecedor)
    if (buscaNF) params.set('nf_numero', buscaNF)
    if (filtroNfLancada !== undefined) params.set('nf_lancada', String(filtroNfLancada))
    window.open(`/api/export/lancamentos?${params.toString()}`, '_blank')
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-title text-2xl font-bold text-cedisa-navy dark:text-white">
            Lançamentos
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Histórico de NFs lançadas
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportarExcel}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold bg-green-600 hover:bg-green-700 text-white transition-colors"
            title="Exportar para Excel"
          >
            <Sheet size={16} />
            Exportar Excel
          </button>
          <div className="relative">
          <select
            className="input appearance-none pr-8 cursor-pointer"
            value={competencia}
            onChange={(e) => { setCompetencia(e.target.value); resetPage() }}
          >
            <option value="">Todas as competências</option>
            {competencias.map((c) => (
              <option key={c} value={c}>{formatarCompetencia(c)}</option>
            ))}
          </select>
          <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="card px-4 py-3 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-40">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-8"
            placeholder="Fornecedor..."
            value={buscaFornecedor}
            onChange={(e) => { setBuscaFornecedor(e.target.value); resetPage() }}
          />
        </div>
        <div className="relative min-w-36">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-8"
            placeholder="Nº NF..."
            value={buscaNF}
            onChange={(e) => { setBuscaNF(e.target.value); resetPage() }}
          />
        </div>
        <div className="flex gap-1 flex-wrap">
          {[
            { label: 'NF Lançada', value: true, key: 'nf' },
            { label: 'NF Pendente', value: false, key: 'nf' },
          ].map(({ label, value }) => (
            <button
              key={label}
              onClick={() => { setFiltroNfLancada(filtroNfLancada === value ? undefined : value); resetPage() }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                filtroNfLancada === value
                  ? 'bg-cedisa-navy text-white dark:bg-cedisa-dda'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {temFiltro && (
          <button
            className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 ml-auto"
            onClick={limparFiltros}
          >
            <X size={13} /> Limpar filtros
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-cedisa-navy border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="card overflow-hidden mb-4">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Competência</th>
                    <th className="table-header">Fornecedor</th>
                    <th className="table-header">NF</th>
                    <th className="table-header">Tipo</th>
                    <th className="table-header">Valor</th>
                    <th className="table-header">Vencimento</th>
                    <th className="table-header w-20" />
                  </tr>
                </thead>
                <tbody>
                  {!data?.data.length ? (
                    <tr>
                      <td colSpan={7} className="table-cell text-center text-gray-400 py-12">
                        Nenhum lançamento encontrado
                      </td>
                    </tr>
                  ) : (
                    data.data.map((l) => (
                      <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="table-cell font-medium">
                          {formatarCompetencia(l.competencia)}
                        </td>
                        <td className="table-cell">
                          <p className="font-semibold text-gray-800 dark:text-gray-200">{l.fornecedor}</p>
                          <p className="text-xs text-gray-500">{l.descricao}</p>
                        </td>
                        <td className="table-cell font-mono text-xs">{l.nf_numero ?? '—'}</td>
                        <td className="table-cell">
                          <PaymentBadge tipo={l.forma_pagamento} />
                        </td>
                        <td className="table-cell font-medium">{formatarMoeda(l.valor_realizado)}</td>
                        <td className="table-cell">{formatarData(l.data_vencimento)}</td>
                        <td className="table-cell">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => abrirEdicao(l)}
                              className="p-1 rounded text-gray-400 hover:text-cedisa-navy dark:hover:text-cedisa-dda hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                              title="Editar"
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Remover este lançamento?')) {
                                  deletar.mutate(l.id)
                                }
                              }}
                              className="p-1 rounded text-gray-400 hover:text-cedisa-alert hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
                              title="Remover"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm text-gray-500">
              <span>{data?.total ?? 0} registros</span>
              <div className="flex items-center gap-2">
                <button
                  className="btn-ghost p-1.5"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft size={16} />
                </button>
                <span>
                  {page} / {totalPages}
                </span>
                <button
                  className="btn-ghost p-1.5"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal de edição */}
      <Dialog.Root open={!!editando} onOpenChange={(open) => { if (!open) setEditando(null) }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
          <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 bg-white dark:bg-gray-900 rounded-xl shadow-2xl p-6 w-full max-w-md">
            <Dialog.Title className="font-title text-lg font-bold text-cedisa-navy dark:text-white mb-1">
              Editar Lançamento
            </Dialog.Title>
            {editando && (
              <p className="text-sm text-gray-500 mb-5">
                {editando.fornecedor} · {formatarCompetencia(editando.competencia)}
              </p>
            )}

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Nº NF</label>
                <input
                  className="input w-full"
                  placeholder="Ex: 001234"
                  value={editForm.nf_numero}
                  onChange={(e) => setEditForm((f) => ({ ...f, nf_numero: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor Realizado (R$)</label>
                <input
                  className="input w-full"
                  placeholder="Ex: 1500,00"
                  value={editForm.valor_realizado}
                  onChange={(e) => setEditForm((f) => ({ ...f, valor_realizado: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data de Vencimento</label>
                <input
                  type="date"
                  className="input w-full"
                  value={editForm.data_vencimento}
                  onChange={(e) => setEditForm((f) => ({ ...f, data_vencimento: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observações</label>
                <textarea
                  className="input w-full h-20 resize-none"
                  placeholder="Observações..."
                  value={editForm.observacoes}
                  onChange={(e) => setEditForm((f) => ({ ...f, observacoes: e.target.value }))}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Dialog.Close asChild>
                <button className="btn-ghost px-4 py-2 text-sm">Cancelar</button>
              </Dialog.Close>
              <button
                onClick={salvarEdicao}
                disabled={atualizar.isPending}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold bg-cedisa-navy hover:bg-cedisa-navy/90 text-white transition-colors disabled:opacity-50"
              >
                <Save size={15} />
                {atualizar.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

