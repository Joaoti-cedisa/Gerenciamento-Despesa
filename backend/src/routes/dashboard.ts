import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const ano = parseInt((req.query.ano as string) || String(new Date().getFullYear()))

    const competenciasDoAno = Array.from({ length: 12 }, (_, i) => {
      const mes = String(i + 1).padStart(2, '0')
      return `${ano}-${mes}`
    })

    const [orcamentos, lancamentos] = await Promise.all([
      prisma.orcamento.findMany({
        where: { ano },
        include: { fornecedor: true },
      }),
      prisma.lancamento.findMany({
        where: { competencia: { in: competenciasDoAno } },
        include: { cobranca: { include: { fornecedor: true } } },
      }),
    ])

    let limite = null
    try {
      limite = await prisma.limite.findUnique({ where: { ano } })
    } catch {
      // tabela limites pode ainda não existir
    }

    const realizadoPorFornecedor: Record<string, number> = {}
    const realizadoPorMes: Record<string, number> = {}

    for (const l of lancamentos) {
      if (!l.valor_realizado) continue
      const valor = Number(l.valor_realizado)
      const nome = l.cobranca.fornecedor.nome
      realizadoPorFornecedor[nome] = (realizadoPorFornecedor[nome] ?? 0) + valor
      realizadoPorMes[l.competencia] = (realizadoPorMes[l.competencia] ?? 0) + valor
    }

    const fornecedoresComOrcamento = new Set(orcamentos.map((o) => o.fornecedor.nome))
    const todosOsFornecedores = new Set([
      ...fornecedoresComOrcamento,
      ...Object.keys(realizadoPorFornecedor),
    ])

    const porFornecedor = Array.from(todosOsFornecedores)
      .map((nome) => {
        const orcado = orcamentos.find((o) => o.fornecedor.nome === nome)
        const orcadoValor = orcado ? Number(orcado.valor_anual) : 0
        const realizadoValor = realizadoPorFornecedor[nome] ?? 0
        const desvio = realizadoValor - orcadoValor
        const desvioPercentual =
          orcadoValor > 0 ? (desvio / orcadoValor) * 100 : null

        return { fornecedor: nome, orcado: orcadoValor, realizado: realizadoValor, desvio, desvioPercentual }
      })
      .sort((a, b) => b.realizado - a.realizado)

    const porMes = competenciasDoAno.map((comp) => ({
      competencia: comp,
      realizado: realizadoPorMes[comp] ?? 0,
    }))

    const totalOrcado = porFornecedor.reduce((s, f) => s + f.orcado, 0)
    const totalRealizado = porFornecedor.reduce((s, f) => s + f.realizado, 0)

    const limiteAnual = limite ? Number(limite.valor_anual) : null
    const limiteMensal = limiteAnual !== null ? limiteAnual / 12 : null

    res.json({
      ano,
      totalOrcado,
      totalRealizado,
      desvioTotal: totalRealizado - totalOrcado,
      limiteAnual,
      limiteMensal,
      porFornecedor,
      porMes,
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
