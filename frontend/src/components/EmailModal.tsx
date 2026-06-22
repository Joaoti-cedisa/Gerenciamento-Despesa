import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Mail, CheckCircle2, HelpCircle } from 'lucide-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { lancamentosApi } from '@/lib/api'

export interface EmailItem {
  lancamentoId: string
  fornecedor: string
  nfNumero: string
}

interface Props {
  open: boolean
  onClose: () => void
  items: EmailItem[]
}

export function EmailModal({ open, onClose, items }: Props) {
  const [etapa, setEtapa] = useState<'preview' | 'confirmar'>('preview')
  const qc = useQueryClient()

  const marcarEnviado = useMutation({
    mutationFn: () =>
      Promise.all(
        items.map((item) =>
          lancamentosApi.atualizar(item.lancamentoId, {
            email_enviado: true,
            nf_lancada: true,
          })
        )
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pendencias'] })
      qc.invalidateQueries({ queryKey: ['lancamentos'] })
      onClose()
    },
  })

  const handleClose = () => {
    setEtapa('preview')
    onClose()
  }

  const destinatario = 'laiza.caetano@cedisa.com.br'

  const assunto =
    items.length === 1
      ? `Agendamento de Depósito - NF ${items[0].nfNumero} - ${items[0].fornecedor}`
      : `Agendamento de Depósito - ${items.length} NFs`

  const corpo =
    items.length === 1
      ? `Olá!\nSolicito o agendamento de depósito bancário para o fornecedor ${items[0].fornecedor}. Segue NF ${items[0].nfNumero} anexa.\nAgradeço o apoio!`
      : `Olá!\nSolicito o agendamento de depósito bancário para os seguintes fornecedores:\n\n${items
          .map((i, idx) => `${idx + 1}. ${i.fornecedor} - NF ${i.nfNumero || '(s/n)'}`)
          .join('\n')}\n\nSeguem NFs em anexo.\nAgradeço o apoio!`

  const href = `mailto:${destinatario}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(corpo)}`

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && handleClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-40" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-md">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <Dialog.Title className="font-title font-bold text-lg flex items-center gap-2">
                {etapa === 'preview' ? (
                  <>
                    <Mail size={20} className="text-cedisa-navy dark:text-cedisa-dda" />
                    Enviar E-mail de Agendamento
                    {items.length > 1 && (
                      <span className="text-xs bg-cedisa-navy text-white rounded-full px-2 py-0.5">
                        {items.length} NFs
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <HelpCircle size={20} className="text-amber-500" />
                    Confirmação de envio
                  </>
                )}
              </Dialog.Title>
              <button
                className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-800"
                onClick={handleClose}
              >
                <X size={18} />
              </button>
            </div>

            {etapa === 'preview' ? (
              <>
                <div className="space-y-3 mb-6 text-sm">
                  <div>
                    <span className="label">Para</span>
                    <p className="text-gray-700 dark:text-gray-300">{destinatario}</p>
                  </div>
                  <div>
                    <span className="label">Assunto</span>
                    <p className="text-gray-700 dark:text-gray-300">{assunto}</p>
                  </div>
                  <div>
                    <span className="label">Corpo</span>
                    <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line bg-gray-50 dark:bg-gray-800 rounded-lg p-3 text-xs">
                      {corpo}
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 justify-end">
                  <button className="btn-ghost" onClick={handleClose}>Cancelar</button>
                  <a
                    href={href}
                    className="btn-primary flex items-center gap-2"
                    onClick={() => setEtapa('confirmar')}
                  >
                    <Mail size={16} />
                    Abrir E-mail
                  </a>
                </div>
              </>
            ) : (
              <>
                <div className="mb-6 text-center">
                  <p className="text-gray-700 dark:text-gray-300 text-sm mb-1">
                    O e-mail foi enviado com sucesso?
                  </p>
                  <p className="text-xs text-gray-400">
                    Confirme para registrar o envio e mover para Lançamentos.
                  </p>
                </div>

                <div className="flex gap-3 justify-center">
                  <button
                    className="btn-ghost flex items-center gap-2"
                    onClick={handleClose}
                  >
                    <X size={15} />
                    Não, cancelar
                  </button>
                  <button
                    className="btn-primary flex items-center gap-2"
                    onClick={() => marcarEnviado.mutate()}
                    disabled={marcarEnviado.isPending}
                  >
                    <CheckCircle2 size={15} />
                    {marcarEnviado.isPending ? 'Salvando...' : 'Sim, foi enviado'}
                  </button>
                </div>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
