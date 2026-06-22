import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, isValid, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatarData(data: string | Date | null | undefined): string {
  if (!data) return '—'
  const d = typeof data === 'string' ? parseISO(data) : data
  if (!isValid(d)) return '—'
  return format(d, 'dd/MM/yyyy', { locale: ptBR })
}

export function formatarMoeda(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—'
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatarCompetencia(comp: string): string {
  const [ano, mes] = comp.split('-')
  const meses = [
    'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun',
    'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
  ]
  const mesNome = meses[parseInt(mes) - 1] ?? mes
  return `${mesNome}/${ano}`
}

export function competenciaAtual(): string {
  const now = new Date()
  const ano = now.getFullYear()
  const mes = String(now.getMonth() + 1).padStart(2, '0')
  return `${ano}-${mes}`
}

export function gerarCompetencias(qtd = 12, futuras = 6): string[] {
  const result: string[] = []
  const now = new Date()
  for (let i = qtd - 1; i >= -futuras; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const ano = d.getFullYear()
    const mes = String(d.getMonth() + 1).padStart(2, '0')
    result.push(`${ano}-${mes}`)
  }
  return result
}
