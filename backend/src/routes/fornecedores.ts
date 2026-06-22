import { Router, Request, Response } from 'express'
import { prisma } from '../lib/prisma'

const router = Router()

router.get('/', async (_req: Request, res: Response) => {
  try {
    const fornecedores = await prisma.fornecedor.findMany({
      include: { _count: { select: { cobracas: true } } },
      orderBy: { nome: 'asc' },
    })
    res.json(fornecedores)
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const fornecedor = await prisma.fornecedor.findUnique({
      where: { id: req.params.id },
      include: { cobracas: true, orcamentos: true },
    })
    if (!fornecedor) {
      res.status(404).json({ error: 'Fornecedor não encontrado' })
      return
    }
    res.json(fornecedor)
  } catch (err) {
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.post('/', async (req: Request, res: Response) => {
  try {
    const { nome } = req.body
    if (!nome?.trim()) {
      res.status(400).json({ error: 'Nome é obrigatório' })
      return
    }
    const fornecedor = await prisma.fornecedor.create({
      data: { nome: nome.trim().toUpperCase() },
    })
    res.status(201).json(fornecedor)
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2002') {
      res.status(409).json({ error: 'Fornecedor já cadastrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.patch('/:id', async (req: Request, res: Response) => {
  try {
    const { nome } = req.body
    const fornecedor = await prisma.fornecedor.update({
      where: { id: req.params.id },
      data: { ...(nome && { nome: nome.trim().toUpperCase() }) },
    })
    res.json(fornecedor)
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Fornecedor não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    await prisma.fornecedor.delete({ where: { id: req.params.id } })
    res.status(204).send()
  } catch (err: unknown) {
    const prismaErr = err as { code?: string }
    if (prismaErr.code === 'P2025') {
      res.status(404).json({ error: 'Fornecedor não encontrado' })
      return
    }
    res.status(500).json({ error: 'Erro interno do servidor' })
  }
})

export default router
