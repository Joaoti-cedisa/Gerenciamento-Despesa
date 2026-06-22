import { Router, Request, Response } from 'express'
import ExcelJS from 'exceljs'
import { prisma } from '../lib/prisma'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

const router = Router()

// Cores Cedisa
const NAVY = '00123C'
const NAVY_LIGHT = '0A2050'
const ORANGE = 'DC3002'
const GRAY_HEADER = 'F3F4F6'
const GRAY_ROW_ALT = 'F9FAFB'
const SUBTOTAL_BG = 'FFF3CD'
const TOTAL_BG = 'E8F4FD'
const WHITE = 'FFFFFF'

function money(value: number | null | undefined): string {
  if (value == null) return '—'
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function dateStr(d: Date | string | null | undefined): string {
  if (!d) return '—'
  try {
    return format(new Date(d), 'dd/MM/yyyy', { locale: ptBR })
  } catch {
    return '—'
  }
}

router.get('/lancamentos', async (req: Request, res: Response) => {
  try {
    const { competencia, fornecedor, nf_numero, nf_lancada } = req.query

    const where: Record<string, unknown> = {}
    if (competencia) where.competencia = competencia
    if (nf_numero) where.nf_numero = { contains: nf_numero as string, mode: 'insensitive' }
    if (nf_lancada !== undefined) where.nf_lancada = nf_lancada === 'true'
    if (fornecedor) {
      where.cobranca = { fornecedor: { nome: { contains: fornecedor as string, mode: 'insensitive' } } }
    }

    const lancamentos = await prisma.lancamento.findMany({
      where,
      include: { cobranca: { include: { fornecedor: true } } },
      orderBy: [{ cobranca: { fornecedor: { nome: 'asc' } } }, { competencia: 'asc' }],
    })

    const workbook = new ExcelJS.Workbook()
    workbook.creator = 'Cedisa NF Control'
    workbook.created = new Date()

    const sheet = workbook.addWorksheet('Lançamentos', {
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true },
      views: [{ state: 'frozen', ySplit: 4 }],
    })

    // Larguras das colunas
    sheet.columns = [
      { key: 'competencia', width: 14 },
      { key: 'fornecedor', width: 32 },
      { key: 'descricao', width: 36 },
      { key: 'tipo', width: 12 },
      { key: 'nf', width: 18 },
      { key: 'valor', width: 18 },
      { key: 'vencimento', width: 15 },
    ]

    const TOTAL_COLS = 7

    // ── Linha 1: Título ──────────────────────────────────────────────
    const titleRow = sheet.addRow(['Cedisa — Gerenciamento de Despesas'])
    sheet.mergeCells(`A1:G1`)
    titleRow.height = 30
    titleRow.getCell(1).style = {
      font: { bold: true, size: 16, color: { argb: WHITE }, name: 'Calibri' },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } },
      alignment: { vertical: 'middle', horizontal: 'left', indent: 1 },
    }

    // ── Linha 2: Subtítulo ───────────────────────────────────────────
    const gerado = format(new Date(), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })
    const subtitleRow = sheet.addRow([`Lançamentos exportados em ${gerado} · ${lancamentos.length} registros`])
    sheet.mergeCells(`A2:G2`)
    subtitleRow.height = 18
    subtitleRow.getCell(1).style = {
      font: { size: 10, color: { argb: 'CCDDEE' }, italic: true },
      fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY_LIGHT } },
      alignment: { vertical: 'middle', horizontal: 'left', indent: 1 },
    }

    // ── Linha 3: Espaço ──────────────────────────────────────────────
    sheet.addRow([])

    // ── Linha 4: Cabeçalho das colunas ───────────────────────────────
    const headerRow = sheet.addRow(['COMPETÊNCIA', 'FORNECEDOR', 'DESCRIÇÃO', 'TIPO', 'NF', 'VALOR (R$)', 'VENCIMENTO'])
    headerRow.height = 22
    headerRow.eachCell((cell) => {
      cell.style = {
        font: { bold: true, size: 10, color: { argb: WHITE }, name: 'Calibri' },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: ORANGE } },
        alignment: { vertical: 'middle', horizontal: 'center' },
        border: {
          bottom: { style: 'medium', color: { argb: NAVY } },
        },
      }
    })

    // ── Agrupar por fornecedor ────────────────────────────────────────
    const grupos = new Map<string, typeof lancamentos>()
    for (const l of lancamentos) {
      const nome = l.cobranca.fornecedor.nome
      if (!grupos.has(nome)) grupos.set(nome, [])
      grupos.get(nome)!.push(l)
    }

    let grandTotal = 0
    let dataRowIndex = 0

    for (const [nomeFornecedor, itens] of grupos) {
      // Cabeçalho do grupo (fornecedor)
      const groupRow = sheet.addRow([nomeFornecedor, '', '', '', '', '', ''])
      sheet.mergeCells(`A${groupRow.number}:G${groupRow.number}`)
      groupRow.height = 20
      groupRow.getCell(1).style = {
        font: { bold: true, size: 11, color: { argb: WHITE } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } },
        alignment: { vertical: 'middle', horizontal: 'left', indent: 1 },
      }

      let subtotal = 0

      // Linhas de dados
      for (const l of itens) {
        const valor = l.valor_realizado ? Number(l.valor_realizado) : null
        if (valor != null) subtotal += valor

        const isAlt = dataRowIndex % 2 === 1
        const dataRow = sheet.addRow([
          l.competencia.replace(/^(\d{4})-(\d{2})$/, (_, y, m) => {
            const meses = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez']
            return `${meses[parseInt(m)-1]}/${y}`
          }),
          l.cobranca.fornecedor.nome,
          l.cobranca.descricao || '—',
          l.cobranca.forma_pagamento,
          l.nf_numero || '—',
          valor ?? 0,
          l.data_vencimento ? new Date(l.data_vencimento) : null,
        ])
        dataRow.height = 18

        const bg = isAlt ? GRAY_ROW_ALT : WHITE

        dataRow.eachCell({ includeEmpty: true }, (cell, colNum) => {
          const isValor = colNum === 6
          const isData = colNum === 7
          cell.style = {
            font: { size: 10, name: 'Calibri' },
            fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } },
            alignment: { vertical: 'middle', horizontal: isValor ? 'right' : isData ? 'center' : 'left', indent: isValor ? 0 : 1 },
            border: { bottom: { style: 'thin', color: { argb: 'E5E7EB' } } },
          }
          if (isValor) {
            cell.numFmt = 'R$ #,##0.00'
          }
          if (isData && cell.value instanceof Date) {
            cell.numFmt = 'dd/mm/yyyy'
          }
        })

        dataRowIndex++
      }

      grandTotal += subtotal

      // Linha de subtotal do fornecedor
      const subRow = sheet.addRow([
        '', '', '', '', `Subtotal — ${nomeFornecedor}`, subtotal, '',
      ])
      subRow.height = 18
      subRow.eachCell({ includeEmpty: true }, (cell, colNum) => {
        const isValor = colNum === 6
        const isLabel = colNum === 5
        cell.style = {
          font: { bold: true, size: 10, color: { argb: isValor ? ORANGE : '5A5A5A' } },
          fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: SUBTOTAL_BG } },
          alignment: { vertical: 'middle', horizontal: isValor ? 'right' : isLabel ? 'right' : 'left' },
          border: {
            top: { style: 'thin', color: { argb: 'D1B200' } },
            bottom: { style: 'thin', color: { argb: 'D1B200' } },
          },
        }
        if (isValor) cell.numFmt = 'R$ #,##0.00'
      })

      // Linha de separação
      const sepRow = sheet.addRow([])
      sepRow.height = 6
    }

    // ── Linha de total geral ─────────────────────────────────────────
    const totalRow = sheet.addRow(['', '', '', '', 'TOTAL GERAL', grandTotal, ''])
    totalRow.height = 22
    totalRow.eachCell({ includeEmpty: true }, (cell, colNum) => {
      const isValor = colNum === 6
      const isLabel = colNum === 5
      cell.style = {
        font: { bold: true, size: 11, color: { argb: isValor ? ORANGE : WHITE } },
        fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } },
        alignment: { vertical: 'middle', horizontal: isValor ? 'right' : isLabel ? 'right' : 'left' },
        border: { top: { style: 'medium', color: { argb: ORANGE } } },
      }
      if (isValor) cell.numFmt = 'R$ #,##0.00'
    })

    // ── Download ─────────────────────────────────────────────────────
    const filename = `cedisa-lancamentos-${format(new Date(), 'yyyy-MM-dd')}.xlsx`
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)

    await workbook.xlsx.write(res)
    res.end()
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Erro ao gerar exportação' })
  }
})

export default router
