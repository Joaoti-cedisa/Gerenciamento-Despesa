import 'dotenv/config'
import path from 'path'
import Database from 'better-sqlite3'
import * as XLSX from 'xlsx'
import { PrismaClient, FormaPagamento, Frequencia } from '@prisma/client'

const prisma = new PrismaClient()

const PLANILHAS_DIR = path.resolve(__dirname, '../../planilhas')

const MESES_PT: Record<string, string> = {
  janeiro: '01', fevereiro: '02', marco: '03', março: '03', abril: '04',
  maio: '05', junho: '06', julho: '07', agosto: '08',
  setembro: '09', outubro: '10', novembro: '11', dezembro: '12',
}

function converterCompetencia(texto: string): string | null {
  if (!texto) return null
  const partes = texto.toLowerCase().replace('ç', 'c').split('/')
  if (partes.length !== 2) return null
  const mes = MESES_PT[partes[0].trim().replace('ç', 'c')]
  const ano = partes[1].trim()
  if (!mes || !ano) return null
  return `${ano}-${mes}`
}

function normalizarFormaPagamento(valor: string | null | undefined): FormaPagamento {
  if (!valor) return FormaPagamento.DDA
  const v = valor.trim().toUpperCase()
  if (v === 'DEPOSITO' || v === 'DEPÓSITO' || v === 'DEPOSIT') return FormaPagamento.DEPOSITO
  return FormaPagamento.DDA
}

function normalizarFrequencia(valor: string | null | undefined): Frequencia {
  if (!valor) return Frequencia.MENSAL
  const v = valor.trim().toUpperCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
  if (v === 'TRIMESTRAL') return Frequencia.TRIMESTRAL
  if (v === 'SEMESTRAL') return Frequencia.SEMESTRAL
  if (v === 'ANUAL') return Frequencia.ANUAL
  if (v === 'EVENTUAL') return Frequencia.EVENTUAL
  return Frequencia.MENSAL
}

async function importarFornecedoresECobracas() {
  console.log('\n📋 Importando fornecedores.xlsx...')
  const wb = XLSX.readFile(path.join(PLANILHAS_DIR, 'fornecedores.xlsx'))
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)

  const fornecedorMap: Record<string, string> = {}

  for (const row of rows) {
    const nome = String(row['Fornecedor'] ?? '').trim()
    if (!nome) continue

    const nomeUpper = nome.toUpperCase()

    let fornecedor = await prisma.fornecedor.findUnique({ where: { nome: nomeUpper } })
    if (!fornecedor) {
      fornecedor = await prisma.fornecedor.create({ data: { nome: nomeUpper } })
      console.log(`  ✅ Fornecedor: ${nomeUpper}`)
    }
    fornecedorMap[nomeUpper] = fornecedor.id

    const descricao = String(row['Descricao_Cobranca'] ?? row['Descrição'] ?? '').trim() || 'Sem descrição'
    const valorStr = row['Valor']
    const valorSugerido = valorStr && String(valorStr).trim() !== '' ? parseFloat(String(valorStr)) : null
    const temContrato = String(row['Tem_Contrato'] ?? 'Nao').trim().toUpperCase() === 'SIM'
    const formaPagamento = normalizarFormaPagamento(String(row['Forma_Pagamento'] ?? 'DDA'))
    const padraoEmissao = row['Padrao_Emissao'] ? parseInt(String(row['Padrao_Emissao'])) : null
    const prazoVencimento = row['Prazo_Vencimento'] ? parseInt(String(row['Prazo_Vencimento'])) : null
    const frequencia = normalizarFrequencia(String(row['Frequencia'] ?? 'MENSAL'))
    const mesInicio = row['Mes_Inicio'] ? parseInt(String(row['Mes_Inicio'])) : 1
    const observacoes = row['Observacoes'] ? String(row['Observacoes']).trim() : null

    const existing = await prisma.cobranca.findFirst({
      where: { fornecedorId: fornecedor.id, descricao },
    })
    if (!existing) {
      await prisma.cobranca.create({
        data: {
          fornecedorId: fornecedor.id,
          descricao,
          valor_sugerido: valorSugerido && !isNaN(valorSugerido) ? valorSugerido : null,
          tem_contrato: temContrato,
          forma_pagamento: formaPagamento,
          padrao_emissao: padraoEmissao && !isNaN(padraoEmissao) ? padraoEmissao : null,
          prazo_vencimento: prazoVencimento && !isNaN(prazoVencimento) ? prazoVencimento : null,
          frequencia,
          mes_inicio: mesInicio && !isNaN(mesInicio) ? mesInicio : 1,
          observacoes,
        },
      })
      console.log(`     └─ Cobrança: ${descricao}`)
    }
  }

  return fornecedorMap
}

async function importarOrcamentos(fornecedorMap: Record<string, string>) {
  console.log('\n💰 Importando orcamento.xlsx...')
  const wb = XLSX.readFile(path.join(PLANILHAS_DIR, 'orcamento.xlsx'))
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws)

  for (const row of rows) {
    const nome = String(row['Fornecedor'] ?? '').trim().toUpperCase()
    const ano = parseInt(String(row['Ano'] ?? new Date().getFullYear()))
    const valorStr = row['Orcado_Anual'] ?? row['Orçado_Anual']
    const valorAnual = valorStr ? parseFloat(String(valorStr)) : 0

    if (!nome || isNaN(ano) || isNaN(valorAnual)) continue

    let fornecedorId = fornecedorMap[nome]
    if (!fornecedorId) {
      const f = await prisma.fornecedor.upsert({
        where: { nome },
        update: {},
        create: { nome },
      })
      fornecedorId = f.id
      fornecedorMap[nome] = f.id
    }

    await prisma.orcamento.upsert({
      where: { fornecedorId_ano: { fornecedorId, ano } },
      update: { valor_anual: valorAnual },
      create: { fornecedorId, ano, valor_anual: valorAnual },
    })
    console.log(`  ✅ Orçamento: ${nome} (${ano}) = R$ ${valorAnual.toLocaleString('pt-BR')}`)
  }
}

async function importarLancamentos() {
  console.log('\n📑 Importando lancamentos do SQLite...')
  const dbPath = path.join(PLANILHAS_DIR, 'checklist_nf.db')
  const db = new Database(dbPath, { readonly: true })

  const rows = db.prepare('SELECT * FROM lancamentos').all() as Array<{
    id: number
    competencia: string
    fornecedor: string
    descricao_cobranca: string
    nf_numero: string | null
    valor: number | null
    tem_contrato: string
    forma_pagamento: string
    data_vencimento: string | null
    nf_lancada: number
    dda_confirmado: number
    email_enviado: number
    criado_em: string
    atualizado_em: string
  }>

  db.close()
  console.log(`  Encontrados ${rows.length} lançamentos no SQLite`)

  let importados = 0
  let ignorados = 0

  for (const row of rows) {
    const competencia = converterCompetencia(row.competencia)
    if (!competencia) {
      console.warn(`  ⚠️  Competência inválida: ${row.competencia}`)
      ignorados++
      continue
    }

    const fornecedorNome = row.fornecedor.trim().toUpperCase()

    let fornecedor = await prisma.fornecedor.findFirst({
      where: { nome: { equals: fornecedorNome, mode: 'insensitive' } },
    })
    if (!fornecedor) {
      fornecedor = await prisma.fornecedor.create({ data: { nome: fornecedorNome } })
      console.log(`  🆕 Novo fornecedor (do SQLite): ${fornecedorNome}`)
    }

    const descricao = row.descricao_cobranca?.trim() || 'Importado'
    let cobranca = await prisma.cobranca.findFirst({
      where: { fornecedorId: fornecedor.id },
      orderBy: { createdAt: 'asc' },
    })
    if (!cobranca) {
      cobranca = await prisma.cobranca.create({
        data: {
          fornecedorId: fornecedor.id,
          descricao,
          forma_pagamento: normalizarFormaPagamento(row.forma_pagamento),
          frequencia: Frequencia.MENSAL,
          tem_contrato: row.tem_contrato?.toUpperCase() === 'SIM',
        },
      })
    }

    const existing = await prisma.lancamento.findUnique({
      where: { cobrancaId_competencia: { cobrancaId: cobranca.id, competencia } },
    })
    if (existing) {
      ignorados++
      continue
    }

    await prisma.lancamento.create({
      data: {
        cobrancaId: cobranca.id,
        competencia,
        nf_numero: row.nf_numero || null,
        valor_realizado: row.valor && !isNaN(row.valor) ? row.valor : null,
        data_vencimento: row.data_vencimento ? new Date(row.data_vencimento) : null,
        nf_lancada: row.nf_lancada === 1,
        dda_confirmado: row.dda_confirmado === 1,
        email_enviado: row.email_enviado === 1,
        createdAt: row.criado_em ? new Date(row.criado_em) : undefined,
      },
    })
    importados++
  }

  console.log(`  ✅ Importados: ${importados} | Ignorados/duplicados: ${ignorados}`)
}

async function main() {
  console.log('🚀 Iniciando migração de dados...')
  console.log('   Banco: ' + process.env.DATABASE_URL?.replace(/:[^:@]*@/, ':****@'))

  try {
    const fornecedorMap = await importarFornecedoresECobracas()
    await importarOrcamentos(fornecedorMap)
    await importarLancamentos()

    const [totalFornecedores, totalCobracas, totalOrcamentos, totalLancamentos] =
      await Promise.all([
        prisma.fornecedor.count(),
        prisma.cobranca.count(),
        prisma.orcamento.count(),
        prisma.lancamento.count(),
      ])

    console.log('\n✅ Migração concluída!')
    console.log(`   Fornecedores: ${totalFornecedores}`)
    console.log(`   Cobranças:    ${totalCobracas}`)
    console.log(`   Orçamentos:   ${totalOrcamentos}`)
    console.log(`   Lançamentos:  ${totalLancamentos}`)
  } catch (err) {
    console.error('\n❌ Erro na migração:', err)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

main()
