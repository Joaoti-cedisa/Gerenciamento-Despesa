import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'
import {
  calcularVencimento,
  calcularDiasRestantes,
  isUrgente,
  deveDisparar,
} from '../utils/vencimento'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const competencia = (req.query.competencia as string) || getCurrentCompetencia()

    if (!/^\d{4}-\d{2}$/.test(competencia)) {
      res.status(400).json({ error: 'Competência inválida. Use formato YYYY-MM.' })
      return
    }

    const mesAtual = parseInt(competencia.split('-')[1])

    const cobracas = await prisma.cobranca.findMany({
      where: { ativa: true },
      include: {
        fornecedor: true,
        lancamentos: {
          where: { competencia },
        },
      },
      orderBy: { fornecedor: { nome: 'asc' } },
    })

    const pendencias = cobracas
      .filter((c) => deveDisparar(c.frequencia, c.mes_inicio, mesAtual))
      .map((c) => {
        const lancamento = c.lancamentos[0] ?? null
        const vencimento =
          lancamento?.data_vencimento ??
          calcularVencimento(
            competencia,
            c.padrao_emissao,
            c.prazo_vencimento
          )

        const diasRestantes = calcularDiasRestantes(vencimento)
        const urgente = isUrgente(diasRestantes, c.forma_pagamento)

        return {
          cobrancaId: c.id,
          fornecedor: c.fornecedor.nome,
          descricao: c.descricao,
          valor_sugerido: c.valor_sugerido ? Number(c.valor_sugerido) : null,
          forma_pagamento: c.forma_pagamento,
          frequencia: c.frequencia,
          tem_contrato: c.tem_contrato,
          data_vencimento: vencimento ?? null,
          dias_restantes: diasRestantes,
          urgente,
          lancamento: lancamento
            ? {
                id: lancamento.id,
                nf_numero: lancamento.nf_numero,
                valor_realizado: lancamento.valor_realizado
                  ? Number(lancamento.valor_realizado)
                  : null,
                nf_lancada: lancamento.nf_lancada,
                dda_confirmado: lancamento.dda_confirmado,
                email_enviado: lancamento.email_enviado,
                observacoes: lancamento.observacoes,
              }
            : null,
        }
      })
      .sort((a, b) => {
        if (!a.data_vencimento) return 1
        if (!b.data_vencimento) return -1
        return (
          new Date(a.data_vencimento).getTime() -
          new Date(b.data_vencimento).getTime()
        )
      })

    res.json({ competencia, pendencias })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

function getCurrentCompetencia(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  return `${year}-${month}`
}

export default router
