import { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Save } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { lancamentosApi } from '@/lib/api'
import { formatarData } from '@/lib/utils'
import type { Pendencia } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  pendencia: Pendencia
  competencia: string
}

export function LancamentoModal({ open, onClose, pendencia, competencia }: Props) {
  const qc = useQueryClient()
  const [form, setForm] = useState({
    nf_numero: '',
    valor_realizado: '',
    data_vencimento: '',
    observacoes: '',
  })

  useEffect(() => {
    if (!open) return
    if (pendencia.lancamento) {
      setForm({
        nf_numero: pendencia.lancamento.nf_numero ?? '',
        valor_realizado:
          pendencia.lancamento.valor_realizado != null
            ? String(pendencia.lancamento.valor_realizado)
            : '',
        data_vencimento: pendencia.data_vencimento
          ? pendencia.data_vencimento.slice(0, 10)
          : '',
        observacoes: pendencia.lancamento.observacoes ?? '',
      })
    } else {
      setForm({
        nf_numero: '',
        valor_realizado:
          pendencia.valor_sugerido != null ? String(pendencia.valor_sugerido) : '',
        data_vencimento: pendencia.data_vencimento
          ? pendencia.data_vencimento.slice(0, 10)
          : '',
        observacoes: '',
      })
    }
  }, [open, pendencia])

  const isDDA = pendencia.forma_pagamento === 'DDA'

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        cobrancaId: pendencia.cobrancaId,
        competencia,
        nf_numero: form.nf_numero || undefined,
        valor_realizado: form.valor_realizado ? parseFloat(form.valor_realizado) : undefined,
        data_vencimento: form.data_vencimento || undefined,
        observacoes: form.observacoes || undefined,
        // DDA: marca lançada imediatamente; DEPOSITO: aguarda envio de e-mail
        nf_lancada: isDDA ? true : false,
        dda_confirmado: false,
        email_enviado: false,
      }
      if (pendencia.lancamento?.id) {
        return lancamentosApi.atualizar(pendencia.lancamento.id, {
          nf_numero: payload.nf_numero,
          valor_realizado: payload.valor_realizado,
          data_vencimento: payload.data_vencimento,
          observacoes: payload.observacoes,
          nf_lancada: isDDA ? true : undefined,
        })
      }
      return lancamentosApi.criar(payload)
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pendencias'] })
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      onClose()
    },
  })

  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }))

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-lg">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <Dialog.Title className="font-title font-bold text-base">
                  {pendencia.lancamento ? 'Editar Lançamento' : 'Lançar NF'}
                </Dialog.Title>
                <p className="text-xs text-gray-500 mt-0.5">
                  {pendencia.fornecedor} · {pendencia.descricao}
                </p>
              </div>
              <Dialog.Close asChild>
                <button className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800">
                  <X size={18} />
                </button>
              </Dialog.Close>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Número NF</label>
                  <input
                    className="input"
                    placeholder="Ex: 001234"
                    value={form.nf_numero}
                    onChange={(e) => set('nf_numero', e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Valor (R$)</label>
                  <input
                    className="input"
                    type="number"
                    step="0.01"
                    placeholder={
                      pendencia.valor_sugerido ? String(pendencia.valor_sugerido) : '0,00'
                    }
                    value={form.valor_realizado}
                    onChange={(e) => set('valor_realizado', e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="label">Data de Vencimento</label>
                <input
                  className="input"
                  type="date"
                  value={form.data_vencimento}
                  onChange={(e) => set('data_vencimento', e.target.value)}
                />
                {pendencia.data_vencimento && (
                  <p className="text-xs text-gray-400 mt-1">
                    Calculado: {formatarData(pendencia.data_vencimento)}
                  </p>
                )}
              </div>

              <div>
                <label className="label">Observações</label>
                <textarea
                  className="input resize-none"
                  rows={2}
                  value={form.observacoes}
                  onChange={(e) => set('observacoes', e.target.value)}
                />
              </div>

              {!isDDA && (
                <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 rounded-lg px-3 py-2">
                  Após salvar, use o botão <strong>E-mail</strong> na linha para enviar o agendamento de depósito. O lançamento será confirmado ao enviar o e-mail.
                </p>
              )}
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <Dialog.Close asChild>
                <button className="btn-ghost">Cancelar</button>
              </Dialog.Close>
              <button
                className="btn-primary flex items-center gap-2"
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
              >
                <Save size={16} />
                {mutation.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
            {mutation.isError && (
              <p className="text-cedisa-alert text-xs mt-2 text-right">
                Erro ao salvar. Tente novamente.
              </p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
