import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const {
      competencia,
      fornecedor,
      nf_numero,
      nf_lancada,
      dda_confirmado,
      email_enviado,
      page = '1',
      limit = '50',
    } = req.query as Record<string, string>

    const skip = (parseInt(page) - 1) * parseInt(limit)

    const where: Record<string, unknown> = {}
    if (competencia) where.competencia = competencia
    if (nf_numero) where.nf_numero = { contains: nf_numero, mode: 'insensitive' }
    if (nf_lancada !== undefined) where.nf_lancada = nf_lancada === 'true'
    if (dda_confirmado !== undefined) where.dda_confirmado = dda_confirmado === 'true'
    if (email_enviado !== undefined) where.email_enviado = email_enviado === 'true'
    if (fornecedor) {
      where.cobranca = { fornecedor: { nome: { contains: fornecedor, mode: 'insensitive' } } }
    }

    const [lancamentos, total] = await Promise.all([
      prisma.lancamento.findMany({
        where,
        include: {
          cobranca: {
            include: { fornecedor: true },
          },
        },
        orderBy: [{ competencia: 'desc' }, { createdAt: 'desc' }],
        skip,
        take: parseInt(limit),
      }),
      prisma.lancamento.count({ where }),
    ])

    res.json({
      data: lancamentos.map((l) => ({
        id: l.id,
        competencia: l.competencia,
        fornecedor: l.cobranca.fornecedor.nome,
        descricao: l.cobranca.descricao,
        forma_pagamento: l.cobranca.forma_pagamento,
        nf_numero: l.nf_numero,
        valor_realizado: l.valor_realizado ? Number(l.valor_realizado) : null,
        data_vencimento: l.data_vencimento,
        nf_lancada: l.nf_lancada,
        dda_confirmado: l.dda_confirmado,
        email_enviado: l.email_enviado,
        observacoes: l.observacoes,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
      })),
      total,
      page: parseInt(page),
      limit: parseInt(limit),
    })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const lancamento = await prisma.lancamento.findUnique({
      where: { id: req.params.id },
      include: { cobranca: { include: { fornecedor: true } } },
    })
    if (!lancamento) {
      res.status(404).json({ error: 'Lançamento não encontrado' })
      return
    }
    res.json(lancamento)
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      cobrancaId,
      competencia,
      nf_numero,
      valor_realizado,
      data_vencimento,
      nf_lancada,
      dda_confirmado,
      email_enviado,
      observacoes,
    } = req.body

    if (!cobrancaId || !competencia) {
      res.status(400).json({ error: 'cobrancaId e competencia são obrigatórios' })
      return
    }

    const lancamento = await prisma.lancamento.upsert({
      where: { cobrancaId_competencia: { cobrancaId, competencia } },
      update: {
        nf_numero: nf_numero ?? undefined,
        valor_realizado: valor_realizado ?? undefined,
        data_vencimento: data_vencimento ? new Date(data_vencimento) : undefined,
        nf_lancada: nf_lancada ?? undefined,
        dda_confirmado: dda_confirmado ?? undefined,
        email_enviado: email_enviado ?? undefined,
        observacoes: observacoes ?? undefined,
      },
      create: {
        cobrancaId,
        competencia,
        nf_numero,
        valor_realizado,
        data_vencimento: data_vencimento ? new Date(data_vencimento) : undefined,
        nf_lancada: nf_lancada ?? false,
        dda_confirmado: dda_confirmado ?? false,
        email_enviado: email_enviado ?? false,
        observacoes,
      },
      include: { cobranca: { include: { fornecedor: true } } },
    })

    res.status(201).json(lancamento)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const {
      nf_numero,
      valor_realizado,
      data_vencimento,
      nf_lancada,
      dda_confirmado,
      email_enviado,
      observacoes,
    } = req.body

    const lancamento = await prisma.lancamento.update({
      where: { id: req.params.id },
      data: {
        ...(nf_numero !== undefined && { nf_numero }),
        ...(valor_realizado !== undefined && { valor_realizado }),
        ...(data_vencimento !== undefined && {
          data_vencimento: data_vencimento ? new Date(data_vencimento) : null,
        }),
        ...(nf_lancada !== undefined && { nf_lancada }),
        ...(dda_confirmado !== undefined && { dda_confirmado }),
        ...(email_enviado !== undefined && { email_enviado }),
        ...(observacoes !== undefined && { observacoes }),
      },
      include: { cobranca: { include: { fornecedor: true } } },
    })

    res.json(lancamento)
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Lançamento não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.lancamento.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Lançamento não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
