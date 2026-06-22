import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const { ano } = req.query as Record<string, string>
    const orcamentos = await prisma.orcamento.findMany({
      where: ano ? { ano: parseInt(ano) } : {},
      include: { fornecedor: true },
      orderBy: { fornecedor: { nome: 'asc' } },
    })
    res.json(
      orcamentos.map((o) => ({
        ...o,
        valor_anual: Number(o.valor_anual),
      }))
    )
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const { fornecedorId, ano, valor_anual } = req.body
    if (!fornecedorId || !ano || valor_anual === undefined) {
      res.status(400).json({ error: 'fornecedorId, ano e valor_anual são obrigatórios' })
      return
    }

    const orcamento = await prisma.orcamento.upsert({
      where: { fornecedorId_ano: { fornecedorId, ano: parseInt(ano) } },
      update: { valor_anual },
      create: { fornecedorId, ano: parseInt(ano), valor_anual },
      include: { fornecedor: true },
    })

    res.status(201).json({ ...orcamento, valor_anual: Number(orcamento.valor_anual) })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { valor_anual } = req.body
    const orcamento = await prisma.orcamento.update({
      where: { id: req.params.id },
      data: { ...(valor_anual !== undefined && { valor_anual }) },
      include: { fornecedor: true },
    })
    res.json({ ...orcamento, valor_anual: Number(orcamento.valor_anual) })
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Orçamento não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.orcamento.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Orçamento não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

// Copia todos os orçamentos de anoOrigem para anoDestino (sem sobrescrever os que já existem)
router.post('/copiar', async (req: Request, res: Response) => {
  try {
    const { anoOrigem, anoDestino } = req.body as { anoOrigem: number; anoDestino: number }

    if (!anoOrigem || !anoDestino) {
      res.status(400).json({ error: 'anoOrigem e anoDestino são obrigatórios' })
      return
    }

    const origem = await prisma.orcamento.findMany({
      where: { ano: parseInt(String(anoOrigem)) },
    })

    if (!origem.length) {
      res.status(404).json({ error: `Nenhum orçamento encontrado para ${anoOrigem}` })
      return
    }

    let copiados = 0
    let ignorados = 0

    for (const o of origem) {
      const jaExiste = await prisma.orcamento.findUnique({
        where: { fornecedorId_ano: { fornecedorId: o.fornecedorId, ano: parseInt(String(anoDestino)) } },
      })
      if (jaExiste) { ignorados++; continue }

      await prisma.orcamento.create({
        data: { fornecedorId: o.fornecedorId, ano: parseInt(String(anoDestino)), valor_anual: o.valor_anual },
      })
      copiados++
    }

    res.json({ copiados, ignorados, total: origem.length })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
