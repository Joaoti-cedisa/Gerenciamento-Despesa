import {
  addDays,
  getDaysInMonth,
  isValid,
  differenceInCalendarDays,
  parseISO,
  startOfDay,
} from 'date-fns'

export function calcularVencimento(
  competencia: string,
  padraoEmissao: number | null,
  prazoVencimento: number | null
): Date | null {
  if (!competencia || !padraoEmissao || prazoVencimento === null || prazoVencimento === undefined) {
    return null
  }

  const [ano, mes] = competencia.split('-').map(Number)
  if (!ano || !mes) return null

  const ultimoDia = getDaysInMonth(new Date(ano, mes - 1))
  const dia = Math.min(padraoEmissao, ultimoDia)
  const dataBase = new Date(ano, mes - 1, dia)

  if (!isValid(dataBase)) return null

  return addDays(dataBase, prazoVencimento)
}

export function calcularDiasRestantes(dataVencimento: Date | string | null): number | null {
  if (!dataVencimento) return null

  const data = typeof dataVencimento === 'string' ? parseISO(dataVencimento) : dataVencimento
  if (!isValid(data)) return null

  return differenceInCalendarDays(startOfDay(data), startOfDay(new Date()))
}

export function isUrgente(
  diasRestantes: number | null,
  formaPagamento: 'DDA' | 'DEPOSITO'
): boolean {
  if (diasRestantes === null) return false
  const limite = formaPagamento === 'DDA' ? 3 : 7
  return diasRestantes <= limite
}

export function deveDisparar(
  frequencia: string,
  mesInicio: number,
  mesAtual: number
): boolean {
  switch (frequencia) {
    case 'MENSAL':
      return true
    case 'EVENTUAL':
      return false
    case 'TRIMESTRAL': {
      const diff = ((mesAtual - mesInicio) % 3 + 3) % 3
      return diff === 0
    }
    case 'SEMESTRAL': {
      const diff = ((mesAtual - mesInicio) % 6 + 6) % 6
      return diff === 0
    }
    case 'ANUAL': {
      const diff = ((mesAtual - mesInicio) % 12 + 12) % 12
      return diff === 0
    }
    default:
      return false
  }
}
