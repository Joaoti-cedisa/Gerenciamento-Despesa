import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { pendenciasApi, lancamentosApi } from '@/lib/api'
import {
  formatarData,
  formatarMoeda,
  formatarCompetencia,
  competenciaAtual,
  gerarCompetencias,
  cn,
} from '@/lib/utils'
import { PaymentBadge } from '@/components/PaymentBadge'
import { LancamentoModal } from '@/components/LancamentoModal'
import { EmailModal, type EmailItem } from '@/components/EmailModal'
import type { Pendencia } from '@/types'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ChevronDown,
  Search,
  X,
  Mail,
  Send,
} from 'lucide-react'

export function Pendencias() {
  const [competencia, setCompetencia] = useState(competenciaAtual)
  const [selecionada, setSelecionada] = useState<Pendencia | null>(null)
  const [emailItems, setEmailItems] = useState<EmailItem[]>([])
  const [buscaFornecedor, setBuscaFornecedor] = useState('')
  const [filtroPagamento, setFiltroPagamento] = useState<'TODOS' | 'DDA' | 'DEPOSITO'>('TODOS')
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set()) // cobrancaIds

  const qc = useQueryClient()
  const competencias = gerarCompetencias(24)

  const { data, isLoading } = useQuery({
    queryKey: ['pendencias', competencia],
    queryFn: () => pendenciasApi.listar(competencia),
  })

  // Apenas pendentes (nf_lancada = false)
  const todasPendencias = (data?.pendencias ?? []).filter((p) => !p.lancamento?.nf_lancada)

  const pendenciasFiltradas = todasPendencias.filter((p) => {
    const matchFornecedor = buscaFornecedor
      ? p.fornecedor.toLowerCase().includes(buscaFornecedor.toLowerCase()) ||
        p.descricao.toLowerCase().includes(buscaFornecedor.toLowerCase())
      : true
    const matchPagamento =
      filtroPagamento === 'TODOS' ? true : p.forma_pagamento === filtroPagamento
    return matchFornecedor && matchPagamento
  })

  const depositosSemEmail = pendenciasFiltradas.filter(
    (p) => p.forma_pagamento === 'DEPOSITO' && p.lancamento && !p.lancamento.email_enviado
  )

  const toggleSelecao = (cobrancaId: string) => {
    setSelecionados((prev) => {
      const next = new Set(prev)
      if (next.has(cobrancaId)) next.delete(cobrancaId)
      else next.add(cobrancaId)
      return next
    })
  }

  const selecionarTodosDeposito = () => {
    const ids = depositosSemEmail.map((p) => p.cobrancaId)
    if (ids.every((id) => selecionados.has(id))) {
      setSelecionados(new Set())
    } else {
      setSelecionados(new Set(ids))
    }
  }

  const enviarEmailSelecionados = () => {
    const items: EmailItem[] = pendenciasFiltradas
      .filter(
        (p) =>
          selecionados.has(p.cobrancaId) &&
          p.forma_pagamento === 'DEPOSITO' &&
          p.lancamento?.id
      )
      .map((p) => ({
        lancamentoId: p.lancamento!.id,
        fornecedor: p.fornecedor,
        nfNumero: p.lancamento?.nf_numero ?? '',
      }))
    if (items.length) setEmailItems(items)
  }

  const enviarEmailUnico = (p: Pendencia) => {
    if (!p.lancamento?.id) return
    setEmailItems([
      {
        lancamentoId: p.lancamento.id,
        fornecedor: p.fornecedor,
        nfNumero: p.lancamento.nf_numero ?? '',
      },
    ])
  }

  const urgentes = pendenciasFiltradas.filter((p) => p.urgente).length

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div>
          <h1 className="font-title text-2xl font-bold text-cedisa-navy dark:text-white">
            Pendências
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Cobranças pendentes de lançamento de NF
          </p>
        </div>
        <div className="relative">
          <select
            className="input appearance-none pr-8 cursor-pointer font-medium"
            value={competencia}
            onChange={(e) => { setCompetencia(e.target.value); setSelecionados(new Set()) }}
          >
            {competencias.map((c) => (
              <option key={c} value={c}>{formatarCompetencia(c)}</option>
            ))}
          </select>
          <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Barra de filtros */}
      <div className="card px-4 py-3 mb-4 flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-8"
            placeholder="Buscar fornecedor ou descrição..."
            value={buscaFornecedor}
            onChange={(e) => setBuscaFornecedor(e.target.value)}
          />
        </div>
        <div className="flex gap-1">
          {(['TODOS', 'DDA', 'DEPOSITO'] as const).map((tipo) => (
            <button
              key={tipo}
              onClick={() => { setFiltroPagamento(tipo); setSelecionados(new Set()) }}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                filtroPagamento === tipo
                  ? 'bg-cedisa-navy text-white dark:bg-cedisa-dda'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-gray-700'
              )}
            >
              {tipo === 'TODOS' ? 'Todos' : tipo}
            </button>
          ))}
        </div>
        {(buscaFornecedor || filtroPagamento !== 'TODOS') && (
          <button
            className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
            onClick={() => { setBuscaFornecedor(''); setFiltroPagamento('TODOS') }}
          >
            <X size={13} /> Limpar
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-cedisa-navy border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          {/* Resumo + ação em lote */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex gap-3 text-sm">
              <span className="flex items-center gap-1.5 text-gray-500">
                <Clock size={14} />
                {pendenciasFiltradas.length} pendente{pendenciasFiltradas.length !== 1 ? 's' : ''}
              </span>
              {urgentes > 0 && (
                <span className="flex items-center gap-1.5 text-cedisa-alert font-semibold">
                  <AlertTriangle size={14} />
                  {urgentes} urgente{urgentes !== 1 ? 's' : ''}
                </span>
              )}
            </div>
            {selecionados.size > 0 && (
              <button
                className="btn-primary flex items-center gap-2 text-xs"
                onClick={enviarEmailSelecionados}
              >
                <Send size={14} />
                Enviar e-mail em lote ({selecionados.size} selecionado{selecionados.size !== 1 ? 's' : ''})
              </button>
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    {depositosSemEmail.length > 0 && (
                      <th className="table-header w-10">
                        <input
                          type="checkbox"
                          className="w-4 h-4 accent-cedisa-navy"
                          checked={
                            depositosSemEmail.length > 0 &&
                            depositosSemEmail.every((p) => selecionados.has(p.cobrancaId))
                          }
                          onChange={selecionarTodosDeposito}
                          title="Selecionar todos os Depósitos"
                        />
                      </th>
                    )}
                    <th className="table-header">Fornecedor / Descrição</th>
                    <th className="table-header">Tipo</th>
                    <th className="table-header">Valor</th>
                    <th className="table-header">Vencimento</th>
                    <th className="table-header">NF / E-mail</th>
                    <th className="table-header w-24" />
                  </tr>
                </thead>
                <tbody>
                  {pendenciasFiltradas.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="table-cell text-center text-gray-400 py-12"
                      >
                        {todasPendencias.length === 0
                          ? 'Nenhuma pendência para esta competência 🎉'
                          : 'Nenhum resultado para os filtros aplicados'}
                      </td>
                    </tr>
                  ) : (
                    pendenciasFiltradas.map((p) => (
                      <PendenciaRow
                        key={p.cobrancaId}
                        pendencia={p}
                        selecionado={selecionados.has(p.cobrancaId)}
                        mostrarCheckbox={depositosSemEmail.length > 0}
                        onToggle={() => toggleSelecao(p.cobrancaId)}
                        onEdit={() => setSelecionada(p)}
                        onEmail={() => enviarEmailUnico(p)}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {selecionada && (
        <LancamentoModal
          open={!!selecionada}
          onClose={() => setSelecionada(null)}
          pendencia={selecionada}
          competencia={competencia}
        />
      )}

      {emailItems.length > 0 && (
        <EmailModal
          open={emailItems.length > 0}
          onClose={() => { setEmailItems([]); setSelecionados(new Set()) }}
          items={emailItems}
        />
      )}
    </div>
  )
}

function PendenciaRow({
  pendencia: p,
  selecionado,
  mostrarCheckbox,
  onToggle,
  onEdit,
  onEmail,
}: {
  pendencia: Pendencia
  selecionado: boolean
  mostrarCheckbox: boolean
  onToggle: () => void
  onEdit: () => void
  onEmail: () => void
}) {
  const urgente = p.urgente
  const temNF = !!p.lancamento?.nf_numero
  const emailEnviado = p.lancamento?.email_enviado
  const ehDeposito = p.forma_pagamento === 'DEPOSITO'
  const podeEnviarEmail = ehDeposito && temNF && !emailEnviado

  return (
    <tr
      className={cn(
        'transition-colors',
        urgente
          ? 'bg-red-50 dark:bg-red-950/20 hover:bg-red-100 dark:hover:bg-red-950/30'
          : 'hover:bg-gray-50 dark:hover:bg-gray-800/30'
      )}
    >
      {mostrarCheckbox && (
        <td className="table-cell">
          {podeEnviarEmail && (
            <input
              type="checkbox"
              className="w-4 h-4 accent-cedisa-navy"
              checked={selecionado}
              onChange={onToggle}
            />
          )}
        </td>
      )}
      <td className="table-cell">
        <div className="flex items-center gap-2">
          {urgente && <AlertTriangle size={14} className="text-cedisa-alert flex-shrink-0" />}
          <div>
            <p className="font-semibold text-gray-800 dark:text-gray-200">{p.fornecedor}</p>
            <p className="text-xs text-gray-500">{p.descricao}</p>
          </div>
        </div>
      </td>
      <td className="table-cell">
        <PaymentBadge tipo={p.forma_pagamento} />
      </td>
      <td className="table-cell font-medium">
        {p.lancamento?.valor_realizado != null
          ? formatarMoeda(p.lancamento.valor_realizado)
          : p.valor_sugerido != null
          ? <span className="text-gray-400">{formatarMoeda(p.valor_sugerido)}</span>
          : '—'}
      </td>
      <td className="table-cell">
        <div>
          <p className={cn('font-medium', urgente ? 'text-cedisa-alert' : '')}>
            {formatarData(p.data_vencimento)}
          </p>
          {p.dias_restantes !== null && (
            <p className={cn('text-xs', urgente ? 'text-cedisa-alert font-semibold' : 'text-gray-400')}>
              {p.dias_restantes < 0
                ? `${Math.abs(p.dias_restantes)}d atrasado`
                : p.dias_restantes === 0
                ? 'Vence hoje'
                : `${p.dias_restantes}d restantes`}
            </p>
          )}
        </div>
      </td>

      {/* Coluna NF / E-mail */}
      <td className="table-cell">
        {!p.lancamento ? (
          <span className="text-xs text-gray-400">—</span>
        ) : emailEnviado ? (
          <span className="flex items-center gap-1 text-xs text-green-600 font-medium">
            <CheckCircle2 size={13} /> E-mail enviado
          </span>
        ) : temNF && ehDeposito ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
              NF {p.lancamento.nf_numero}
            </span>
            <button
              onClick={onEmail}
              className="flex items-center gap-1 text-xs text-cedisa-navy dark:text-cedisa-dda font-semibold hover:underline"
            >
              <Mail size={12} /> Enviar e-mail
            </button>
          </div>
        ) : temNF ? (
          <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
            NF {p.lancamento.nf_numero}
          </span>
        ) : (
          <span className="text-xs text-amber-500">NF pendente</span>
        )}
      </td>

      <td className="table-cell">
        <button onClick={onEdit} className="btn-primary text-xs py-1.5 px-3">
          {p.lancamento ? 'Editar' : 'Lançar'}
        </button>
      </td>
    </tr>
  )
}
