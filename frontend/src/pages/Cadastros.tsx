import { useState, Fragment } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as Tabs from '@radix-ui/react-tabs'
import { fornecedoresApi, cobrancasApi, orcamentosApi, limitesApi } from '@/lib/api'
import { formatarMoeda } from '@/lib/utils'
import { PaymentBadge } from '@/components/PaymentBadge'
import type { Cobranca, Fornecedor, Orcamento } from '@/types'
import { Plus, Pencil, Trash2, X, Save, Copy } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Cadastros() {
  return (
    <div>
      <h1 className="font-title text-2xl font-bold text-cedisa-navy dark:text-white mb-6">
        Cadastros
      </h1>

      <Tabs.Root defaultValue="fornecedores">
        <Tabs.List className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg w-fit mb-6">
          {[
            { value: 'fornecedores', label: 'Fornecedores' },
            { value: 'cobracas', label: 'Cobranças' },
            { value: 'orcamentos', label: 'Orçamentos' },
            { value: 'limites', label: 'Limites' },
          ].map(({ value, label }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className={cn(
                'px-4 py-2 rounded-md text-sm font-medium transition-colors',
                'data-[state=active]:bg-white dark:data-[state=active]:bg-gray-900',
                'data-[state=active]:text-cedisa-navy dark:data-[state=active]:text-white',
                'data-[state=active]:shadow-sm',
                'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              )}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="fornecedores">
          <FornecedoresTab />
        </Tabs.Content>
        <Tabs.Content value="cobracas">
          <CobrancasTab />
        </Tabs.Content>
        <Tabs.Content value="orcamentos">
          <OrcamentosTab />
        </Tabs.Content>
        <Tabs.Content value="limites">
          <LimitesTab />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  )
}

function FornecedoresTab() {
  const qc = useQueryClient()
  const [editando, setEditando] = useState<Fornecedor | null>(null)
  const [novoNome, setNovoNome] = useState('')
  const [showForm, setShowForm] = useState(false)

  const { data = [] } = useQuery({ queryKey: ['fornecedores'], queryFn: fornecedoresApi.listar })

  const criar = useMutation({
    mutationFn: (nome: string) => fornecedoresApi.criar(nome),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fornecedores'] }); setNovoNome(''); setShowForm(false) },
  })

  const atualizar = useMutation({
    mutationFn: ({ id, nome }: { id: string; nome: string }) => fornecedoresApi.atualizar(id, nome),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fornecedores'] }); setEditando(null) },
  })

  const deletar = useMutation({
    mutationFn: (id: string) => fornecedoresApi.deletar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['fornecedores'] }),
  })

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <p className="text-sm text-gray-500">{data.length} fornecedores</p>
        <button className="btn-primary flex items-center gap-1.5" onClick={() => setShowForm(true)}>
          <Plus size={15} /> Novo
        </button>
      </div>

      {showForm && (
        <div className="card p-4 mb-4 flex gap-3 items-end">
          <div className="flex-1">
            <label className="label">Nome do Fornecedor</label>
            <input
              className="input"
              placeholder="Ex: MICROSOFT"
              value={novoNome}
              onChange={(e) => setNovoNome(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && criar.mutate(novoNome)}
              autoFocus
            />
          </div>
          <button className="btn-primary flex items-center gap-1.5" onClick={() => criar.mutate(novoNome)} disabled={!novoNome.trim()}>
            <Save size={15} /> Salvar
          </button>
          <button className="btn-ghost" onClick={() => setShowForm(false)}><X size={15} /></button>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header">Nome</th>
              <th className="table-header">Cobranças</th>
              <th className="table-header w-20" />
            </tr>
          </thead>
          <tbody>
            {data.map((f) => (
              <tr key={f.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                <td className="table-cell">
                  {editando?.id === f.id ? (
                    <input
                      className="input"
                      defaultValue={f.nome}
                      onBlur={(e) => atualizar.mutate({ id: f.id, nome: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') atualizar.mutate({ id: f.id, nome: e.currentTarget.value })
                        if (e.key === 'Escape') setEditando(null)
                      }}
                      autoFocus
                    />
                  ) : (
                    <span className="font-medium">{f.nome}</span>
                  )}
                </td>
                <td className="table-cell text-gray-500">{f._count?.cobracas ?? 0}</td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => setEditando(f)} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => confirm(`Remover ${f.nome}?`) && deletar.mutate(f.id)}
                      className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-cedisa-alert"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const FREQUENCIAS = ['MENSAL', 'TRIMESTRAL', 'SEMESTRAL', 'ANUAL', 'EVENTUAL'] as const
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

type CobrancaForm = {
  fornecedorId: string
  descricao: string
  valor_sugerido: string
  tem_contrato: boolean
  forma_pagamento: 'DDA' | 'DEPOSITO'
  padrao_emissao: string
  prazo_vencimento: string
  frequencia: typeof FREQUENCIAS[number]
  mes_inicio: string
  observacoes: string
}

const FORM_VAZIO: CobrancaForm = {
  fornecedorId: '',
  descricao: '',
  valor_sugerido: '',
  tem_contrato: false,
  forma_pagamento: 'DDA',
  padrao_emissao: '',
  prazo_vencimento: '',
  frequencia: 'MENSAL',
  mes_inicio: '1',
  observacoes: '',
}

function CobrancaFormInline({
  form,
  set,
  fornecedores,
  isPending,
  onSalvar,
  onCancelar,
  titulo,
}: {
  form: CobrancaForm
  set: (k: string, v: unknown) => void
  fornecedores: Fornecedor[]
  isPending: boolean
  onSalvar: () => void
  onCancelar: () => void
  titulo: string
}) {
  return (
    <div className="bg-blue-50/60 dark:bg-gray-800/80 border border-blue-200 dark:border-gray-700 rounded-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-title font-semibold text-cedisa-navy dark:text-white flex items-center gap-2">
          <Pencil size={15} className="text-cedisa-navy dark:text-cedisa-dda" />
          {titulo}
        </h3>
        <button onClick={onCancelar} className="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-400">
          <X size={16} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="col-span-2 sm:col-span-1">
          <label className="label">Fornecedor *</label>
          <select className="input" value={form.fornecedorId} onChange={(e) => set('fornecedorId', e.target.value)}>
            <option value="">Selecione...</option>
            {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <label className="label">Frequência *</label>
          <select className="input" value={form.frequencia} onChange={(e) => set('frequencia', e.target.value)}>
            {FREQUENCIAS.map((f) => <option key={f}>{f}</option>)}
          </select>
        </div>
        <div className="col-span-2">
          <label className="label">Descrição *</label>
          <input className="input" value={form.descricao} onChange={(e) => set('descricao', e.target.value)} autoFocus />
        </div>
        <div>
          <label className="label">Forma de Pagamento *</label>
          <select className="input" value={form.forma_pagamento} onChange={(e) => set('forma_pagamento', e.target.value)}>
            <option value="DDA">DDA</option>
            <option value="DEPOSITO">DEPÓSITO</option>
          </select>
        </div>
        <div>
          <label className="label">Valor Sugerido (R$)</label>
          <input className="input" type="number" step="0.01" value={form.valor_sugerido} onChange={(e) => set('valor_sugerido', e.target.value)} />
        </div>
        <div>
          <label className="label">Padrão Emissão (dia)</label>
          <input className="input" type="number" min="1" max="31" placeholder="1-31" value={form.padrao_emissao} onChange={(e) => set('padrao_emissao', e.target.value)} />
        </div>
        <div>
          <label className="label">Prazo Vencimento (dias)</label>
          <input className="input" type="number" min="0" value={form.prazo_vencimento} onChange={(e) => set('prazo_vencimento', e.target.value)} />
        </div>
        {form.frequencia !== 'MENSAL' && form.frequencia !== 'EVENTUAL' && (
          <div>
            <label className="label">Mês de Início</label>
            <select className="input" value={form.mes_inicio} onChange={(e) => set('mes_inicio', e.target.value)}>
              {MESES.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
            </select>
          </div>
        )}
        <div className="col-span-2">
          <label className="label">Observações</label>
          <textarea className="input resize-none" rows={2} value={form.observacoes} onChange={(e) => set('observacoes', e.target.value)} />
        </div>
        <div className="col-span-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" className="w-4 h-4 accent-cedisa-navy" checked={form.tem_contrato} onChange={(e) => set('tem_contrato', e.target.checked)} />
            <span className="text-sm font-medium">Tem contrato</span>
          </label>
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button className="btn-ghost" onClick={onCancelar}><X size={15} className="inline mr-1" />Cancelar</button>
        <button
          className="btn-primary flex items-center gap-1.5"
          onClick={onSalvar}
          disabled={isPending || !form.fornecedorId || !form.descricao}
        >
          <Save size={15} />{isPending ? 'Salvando...' : 'Salvar'}
        </button>
      </div>
    </div>
  )
}

function CobrancasTab() {
  const qc = useQueryClient()
  const [showNovoForm, setShowNovoForm] = useState(false)
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [form, setForm] = useState<CobrancaForm>(FORM_VAZIO)
  const [filtroFornecedor, setFiltroFornecedor] = useState('')

  const { data: fornecedores = [] } = useQuery({ queryKey: ['fornecedores'], queryFn: fornecedoresApi.listar })
  const { data: cobrancas = [] } = useQuery({ queryKey: ['cobrancas'], queryFn: () => cobrancasApi.listar() })

  const filtradas = filtroFornecedor
    ? cobrancas.filter((c) => c.fornecedorId === filtroFornecedor)
    : cobrancas

  const set = (k: string, v: unknown) => setForm((p) => ({ ...p, [k]: v }))

  const abrirNovo = () => {
    setForm(FORM_VAZIO)
    setEditandoId(null)
    setShowNovoForm(true)
  }

  const abrirEdicao = (c: Cobranca) => {
    setShowNovoForm(false)
    setForm({
      fornecedorId: c.fornecedorId,
      descricao: c.descricao,
      valor_sugerido: c.valor_sugerido != null ? String(c.valor_sugerido) : '',
      tem_contrato: c.tem_contrato,
      forma_pagamento: c.forma_pagamento,
      padrao_emissao: c.padrao_emissao != null ? String(c.padrao_emissao) : '',
      prazo_vencimento: c.prazo_vencimento != null ? String(c.prazo_vencimento) : '',
      frequencia: c.frequencia,
      mes_inicio: String(c.mes_inicio),
      observacoes: c.observacoes ?? '',
    })
    setEditandoId(editandoId === c.id ? null : c.id)
  }

  const criar = useMutation({
    mutationFn: () =>
      cobrancasApi.criar({
        fornecedorId: form.fornecedorId,
        descricao: form.descricao,
        valor_sugerido: form.valor_sugerido ? parseFloat(form.valor_sugerido) : null,
        tem_contrato: form.tem_contrato,
        forma_pagamento: form.forma_pagamento,
        padrao_emissao: form.padrao_emissao ? parseInt(form.padrao_emissao) : null,
        prazo_vencimento: form.prazo_vencimento ? parseInt(form.prazo_vencimento) : null,
        frequencia: form.frequencia,
        mes_inicio: parseInt(form.mes_inicio),
        observacoes: form.observacoes || null,
        ativa: true,
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cobrancas'] }); setShowNovoForm(false) },
  })

  const atualizar = useMutation({
    mutationFn: (id: string) =>
      cobrancasApi.atualizar(id, {
        fornecedorId: form.fornecedorId,
        descricao: form.descricao,
        valor_sugerido: form.valor_sugerido ? parseFloat(form.valor_sugerido) : null,
        tem_contrato: form.tem_contrato,
        forma_pagamento: form.forma_pagamento,
        padrao_emissao: form.padrao_emissao ? parseInt(form.padrao_emissao) : null,
        prazo_vencimento: form.prazo_vencimento ? parseInt(form.prazo_vencimento) : null,
        frequencia: form.frequencia,
        mes_inicio: parseInt(form.mes_inicio),
        observacoes: form.observacoes || null,
      }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['cobrancas'] }); setEditandoId(null) },
  })

  const deletar = useMutation({
    mutationFn: (id: string) => cobrancasApi.deletar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['cobrancas'] }),
  })

  const isPending = criar.isPending || atualizar.isPending

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex gap-2 items-center">
          <p className="text-sm text-gray-500">{filtradas.length} cobranças</p>
          <select
            className="input w-auto text-xs py-1.5"
            value={filtroFornecedor}
            onChange={(e) => setFiltroFornecedor(e.target.value)}
          >
            <option value="">Todos fornecedores</option>
            {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
          </select>
        </div>
        <button className="btn-primary flex items-center gap-1.5" onClick={abrirNovo}>
          <Plus size={15} /> Nova Cobrança
        </button>
      </div>

      {showNovoForm && (
        <div className="mb-4">
          <CobrancaFormInline
            form={form}
            set={set}
            fornecedores={fornecedores}
            isPending={isPending}
            onSalvar={() => criar.mutate()}
            onCancelar={() => setShowNovoForm(false)}
            titulo="Nova Cobrança"
          />
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Fornecedor / Descrição</th>
                <th className="table-header">Tipo</th>
                <th className="table-header">Frequência</th>
                <th className="table-header">Valor</th>
                <th className="table-header">Emissão</th>
                <th className="table-header w-20" />
              </tr>
            </thead>
            <tbody>
              {filtradas.map((c) => (
                <Fragment key={c.id}>
                  <tr
                    className={cn(
                      'transition-colors',
                      editandoId === c.id
                        ? 'bg-blue-50/40 dark:bg-gray-800/60'
                        : 'hover:bg-gray-50 dark:hover:bg-gray-800/30',
                      !c.ativa && 'opacity-40'
                    )}
                  >
                    <td className="table-cell">
                      <p className="font-semibold text-gray-800 dark:text-gray-200">{c.fornecedor.nome}</p>
                      <p className="text-xs text-gray-500">{c.descricao}</p>
                    </td>
                    <td className="table-cell"><PaymentBadge tipo={c.forma_pagamento} /></td>
                    <td className="table-cell text-xs text-gray-500">{c.frequencia}</td>
                    <td className="table-cell">{formatarMoeda(c.valor_sugerido)}</td>
                    <td className="table-cell text-xs text-gray-500">
                      {c.padrao_emissao ? `Dia ${c.padrao_emissao} +${c.prazo_vencimento ?? 0}d` : '—'}
                    </td>
                    <td className="table-cell">
                      <div className="flex gap-1">
                        <button
                          onClick={() => abrirEdicao(c)}
                          className={cn(
                            'p-1.5 rounded transition-colors',
                            editandoId === c.id
                              ? 'bg-cedisa-navy text-white dark:bg-cedisa-dda'
                              : 'hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400'
                          )}
                          title="Editar"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => confirm(`Remover "${c.descricao}"?`) && deletar.mutate(c.id)}
                          className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-cedisa-alert"
                          title="Remover"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                  {editandoId === c.id && (
                    <tr>
                      <td colSpan={6} className="px-4 py-3 bg-blue-50/30 dark:bg-gray-800/40 border-b border-blue-100 dark:border-gray-700">
                        <CobrancaFormInline
                          form={form}
                          set={set}
                          fornecedores={fornecedores}
                          isPending={isPending}
                          onSalvar={() => atualizar.mutate(c.id)}
                          onCancelar={() => setEditandoId(null)}
                          titulo={`Editar — ${c.fornecedor.nome}`}
                        />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function OrcamentosTab() {
  const qc = useQueryClient()
  const [ano, setAno] = useState(new Date().getFullYear())
  const [editandoId, setEditandoId] = useState<string | null>(null)
  const [editValor, setEditValor] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [novoForm, setNovoForm] = useState({ fornecedorId: '', valor_anual: '' })

  const { data: fornecedores = [] } = useQuery({ queryKey: ['fornecedores'], queryFn: fornecedoresApi.listar })
  const { data: orcamentos = [] } = useQuery({ queryKey: ['orcamentos', ano], queryFn: () => orcamentosApi.listar(ano) })

  const criar = useMutation({
    mutationFn: () =>
      orcamentosApi.criar({ fornecedorId: novoForm.fornecedorId, ano, valor_anual: parseFloat(novoForm.valor_anual) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orcamentos'] }); setShowForm(false); setNovoForm({ fornecedorId: '', valor_anual: '' }) },
  })

  const copiarAno = useMutation({
    mutationFn: () => orcamentosApi.copiarAno(ano - 1, ano),
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ['orcamentos'] })
      alert(`✅ ${result.copiados} orçamento(s) copiado(s) de ${ano - 1} para ${ano}. ${result.ignorados > 0 ? `${result.ignorados} já existiam e foram mantidos.` : ''}`)
    },
  })

  const atualizar = useMutation({
    mutationFn: (id: string) => orcamentosApi.atualizar(id, parseFloat(editValor)),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['orcamentos'] }); setEditandoId(null) },
  })

  const deletar = useMutation({
    mutationFn: (id: string) => orcamentosApi.deletar(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orcamentos'] }),
  })

  const total = orcamentos.reduce((s, o) => s + o.valor_anual, 0)

  return (
    <div>
      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex gap-2 items-center">
          <p className="text-sm text-gray-500">{orcamentos.length} orçamentos · Total: {formatarMoeda(total)}</p>
          <select className="input w-auto" value={ano} onChange={(e) => setAno(parseInt(e.target.value))}>
            {[2024, 2025, 2026, 2027].map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            className="btn-ghost flex items-center gap-1.5 border border-gray-200 dark:border-gray-700"
            onClick={() => {
              if (confirm(`Copiar todos os orçamentos de ${ano - 1} para ${ano}? Orçamentos já existentes em ${ano} não serão sobrescritos.`)) {
                copiarAno.mutate()
              }
            }}
            disabled={copiarAno.isPending}
            title={`Copiar orçamentos de ${ano - 1} para ${ano}`}
          >
            <Copy size={15} />
            {copiarAno.isPending ? 'Copiando...' : `Copiar de ${ano - 1}`}
          </button>
          <button className="btn-primary flex items-center gap-1.5" onClick={() => setShowForm(true)}>
            <Plus size={15} /> Novo
          </button>
        </div>
      </div>

      {showForm && (
        <div className="card p-4 mb-4">
          <div className="grid grid-cols-3 gap-3 items-end">
            <div>
              <label className="label">Fornecedor</label>
              <select className="input" value={novoForm.fornecedorId} onChange={(e) => setNovoForm((p) => ({ ...p, fornecedorId: e.target.value }))}>
                <option value="">Selecione...</option>
                {fornecedores.map((f) => <option key={f.id} value={f.id}>{f.nome}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Valor Anual (R$)</label>
              <input className="input" type="number" step="0.01" value={novoForm.valor_anual} onChange={(e) => setNovoForm((p) => ({ ...p, valor_anual: e.target.value }))} />
            </div>
            <div className="flex gap-2">
              <button className="btn-primary flex-1 flex items-center justify-center gap-1.5" onClick={() => criar.mutate()} disabled={!novoForm.fornecedorId || !novoForm.valor_anual}>
                <Save size={15} /> Salvar
              </button>
              <button className="btn-ghost" onClick={() => setShowForm(false)}><X size={15} /></button>
            </div>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header">Fornecedor</th>
              <th className="table-header text-right">Valor Anual</th>
              <th className="table-header w-24" />
            </tr>
          </thead>
          <tbody>
            {orcamentos.map((o) => (
              <tr key={o.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                <td className="table-cell font-medium">{o.fornecedor.nome}</td>
                <td className="table-cell text-right">
                  {editandoId === o.id ? (
                    <input
                      className="input text-right w-36"
                      type="number"
                      step="0.01"
                      defaultValue={o.valor_anual}
                      onChange={(e) => setEditValor(e.target.value)}
                      onBlur={() => atualizar.mutate(o.id)}
                      onKeyDown={(e) => { if (e.key === 'Enter') atualizar.mutate(o.id); if (e.key === 'Escape') setEditandoId(null) }}
                      autoFocus
                    />
                  ) : (
                    <span className="font-semibold">{formatarMoeda(o.valor_anual)}</span>
                  )}
                </td>
                <td className="table-cell">
                  <div className="flex gap-1 justify-end">
                    <button onClick={() => { setEditandoId(o.id); setEditValor(String(o.valor_anual)) }} className="p-1.5 rounded hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-400">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => confirm(`Remover orçamento de ${o.fornecedor.nome}?`) && deletar.mutate(o.id)} className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-cedisa-alert">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function LimitesTab() {
  const qc = useQueryClient()
  const [ano, setAno] = useState(new Date().getFullYear())
  const [valorInput, setValorInput] = useState('')

  const { data: limites = [] } = useQuery({
    queryKey: ['limites'],
    queryFn: () => limitesApi.listar(),
  })

  const limiteAtual = limites.find((l) => l.ano === ano)

  const salvar = useMutation({
    mutationFn: () => limitesApi.salvar(ano, parseFloat(valorInput)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['limites'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
      setValorInput('')
    },
  })

  const deletar2 = useMutation({
    mutationFn: (id: string) => limitesApi.deletar(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['limites'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  return (
    <div className="max-w-lg">
      <p className="text-sm text-gray-500 mb-6">
        Define o orçamento global anual. O valor é dividido por 12 para gerar a meta mensal exibida
        como linha horizontal no gráfico do Dashboard.
      </p>

      <div className="card p-5 mb-6">
        <h3 className="font-title font-semibold mb-4">Definir Limite — {ano}</h3>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="label">Ano</label>
            <select className="input" value={ano} onChange={(e) => setAno(parseInt(e.target.value))}>
              {[2024, 2025, 2026, 2027].map((a) => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Limite Anual (R$)</label>
            <input
              className="input"
              type="number"
              step="0.01"
              placeholder={limiteAtual ? String(limiteAtual.valor_anual) : 'Ex: 6000000'}
              value={valorInput}
              onChange={(e) => setValorInput(e.target.value)}
            />
          </div>
        </div>

        {limiteAtual && !valorInput && (
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mb-4 text-sm">
            <p className="text-xs text-gray-500 uppercase font-semibold tracking-wide mb-1">Limite atual — {ano}</p>
            <p className="font-semibold text-cedisa-navy dark:text-white">Anual: {formatarMoeda(limiteAtual.valor_anual)}</p>
            <p className="text-gray-500">Mensal (÷12): {formatarMoeda(limiteAtual.valor_anual / 12)}</p>
          </div>
        )}

        {valorInput && !isNaN(parseFloat(valorInput)) && (
          <div className="bg-blue-50 dark:bg-blue-950/20 rounded-lg p-3 mb-4 text-sm">
            <p className="text-xs text-gray-500 uppercase font-semibold tracking-wide mb-1">Prévia</p>
            <p className="font-semibold text-cedisa-navy dark:text-white">Anual: {formatarMoeda(parseFloat(valorInput))}</p>
            <p className="text-gray-500">Mensal (÷12): {formatarMoeda(parseFloat(valorInput) / 12)}</p>
          </div>
        )}

        <div className="flex gap-2 justify-end">
          <button
            className="btn-primary flex items-center gap-1.5"
            onClick={() => salvar.mutate()}
            disabled={!valorInput || isNaN(parseFloat(valorInput)) || salvar.isPending}
          >
            <Save size={15} />
            {salvar.isPending ? 'Salvando...' : limiteAtual ? 'Atualizar' : 'Definir Limite'}
          </button>
        </div>
      </div>

      {limites.length > 0 && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b dark:border-gray-800">
            <h3 className="font-title font-semibold text-sm">Limites Cadastrados</h3>
          </div>
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header">Ano</th>
                <th className="table-header text-right">Limite Anual</th>
                <th className="table-header text-right">Limite Mensal</th>
                <th className="table-header w-16" />
              </tr>
            </thead>
            <tbody>
              {limites.map((l) => (
                <tr key={l.id} className="hover:bg-gray-50 dark:hover:bg-gray-800/30">
                  <td className="table-cell font-semibold">{l.ano}</td>
                  <td className="table-cell text-right">{formatarMoeda(l.valor_anual)}</td>
                  <td className="table-cell text-right text-gray-500">{formatarMoeda(l.valor_anual / 12)}</td>
                  <td className="table-cell">
                    <button
                      onClick={() => confirm(`Remover limite de ${l.ano}?`) && deletar2.mutate(l.id)}
                      className="p-1.5 rounded hover:bg-red-50 dark:hover:bg-red-950/20 text-gray-400 hover:text-cedisa-alert"
                    >
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
