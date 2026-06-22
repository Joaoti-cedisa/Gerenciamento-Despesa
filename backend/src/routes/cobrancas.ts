import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const { fornecedorId } = req.query as Record<string, string>
    const cobrancas = await prisma.cobranca.findMany({
      where: fornecedorId ? { fornecedorId } : {},
      include: { fornecedor: true },
      orderBy: [{ fornecedor: { nome: 'asc' } }, { descricao: 'asc' }],
    })
    res.json(
      cobrancas.map((c) => ({
        ...c,
        valor_sugerido: c.valor_sugerido ? Number(c.valor_sugerido) : null,
      }))
    )
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const cobranca = await prisma.cobranca.findUnique({
      where: { id: req.params.id },
      include: { fornecedor: true },
    })
    if (!cobranca) {
      res.status(404).json({ error: 'Cobrança não encontrada' })
      return
    }
    res.json({ ...cobranca, valor_sugerido: cobranca.valor_sugerido ? Number(cobranca.valor_sugerido) : null })
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      fornecedorId,
      descricao,
      valor_sugerido,
      tem_contrato,
      forma_pagamento,
      padrao_emissao,
      prazo_vencimento,
      frequencia,
      mes_inicio,
      observacoes,
    } = req.body

    if (!fornecedorId || !descricao || !forma_pagamento || !frequencia) {
      res.status(400).json({ error: 'fornecedorId, descricao, forma_pagamento e frequencia são obrigatórios' })
      return
    }

    const cobranca = await prisma.cobranca.create({
      data: {
        fornecedorId,
        descricao,
        valor_sugerido: valor_sugerido ?? null,
        tem_contrato: tem_contrato ?? false,
        forma_pagamento,
        padrao_emissao: padrao_emissao ?? null,
        prazo_vencimento: prazo_vencimento ?? null,
        frequencia,
        mes_inicio: mes_inicio ?? 1,
        observacoes: observacoes ?? null,
      },
      include: { fornecedor: true },
    })

    res.status(201).json({ ...cobranca, valor_sugerido: cobranca.valor_sugerido ? Number(cobranca.valor_sugerido) : null })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const {
      fornecedorId,
      descricao,
      valor_sugerido,
      tem_contrato,
      forma_pagamento,
      padrao_emissao,
      prazo_vencimento,
      frequencia,
      mes_inicio,
      observacoes,
      ativa,
    } = req.body

    const cobranca = await prisma.cobranca.update({
      where: { id: req.params.id },
      data: {
        ...(fornecedorId !== undefined && { fornecedorId }),
        ...(descricao !== undefined && { descricao }),
        ...(valor_sugerido !== undefined && { valor_sugerido }),
        ...(tem_contrato !== undefined && { tem_contrato }),
        ...(forma_pagamento !== undefined && { forma_pagamento }),
        ...(padrao_emissao !== undefined && { padrao_emissao }),
        ...(prazo_vencimento !== undefined && { prazo_vencimento }),
        ...(frequencia !== undefined && { frequencia }),
        ...(mes_inicio !== undefined && { mes_inicio }),
        ...(observacoes !== undefined && { observacoes }),
        ...(ativa !== undefined && { ativa }),
      },
      include: { fornecedor: true },
    })

    res.json({ ...cobranca, valor_sugerido: cobranca.valor_sugerido ? Number(cobranca.valor_sugerido) : null })
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Cobrança não encontrada' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.cobranca.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Cobrança não encontrada' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
