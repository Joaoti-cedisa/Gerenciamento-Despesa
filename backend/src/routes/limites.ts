import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (req: Request, res: Response) => {
  try {
    const { ano } = req.query as Record<string, string>
    const where = ano ? { ano: parseInt(ano) } : {}
    const limites = await prisma.limite.findMany({
      where,
      orderBy: { ano: 'desc' },
    })
    res.json(limites.map((l) => ({ ...l, valor_anual: Number(l.valor_anual) })))
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const { ano, valor_anual } = req.body
    if (!ano || valor_anual === undefined) {
      res.status(400).json({ error: 'ano e valor_anual são obrigatórios' })
      return
    }
    const limite = await prisma.limite.upsert({
      where: { ano: parseInt(String(ano)) },
      update: { valor_anual },
      create: { ano: parseInt(String(ano)), valor_anual },
    })
    res.status(201).json({ ...limite, valor_anual: Number(limite.valor_anual) })
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.limite.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Limite não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
