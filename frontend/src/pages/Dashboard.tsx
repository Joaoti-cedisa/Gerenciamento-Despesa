import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '@/lib/api'
import { formatarMoeda, formatarCompetencia } from '@/lib/utils'
import { cn } from '@/lib/utils'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  TooltipProps,
} from 'recharts'
import { TrendingDown, TrendingUp, ChevronDown } from 'lucide-react'

const isDark = () =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark')

function ChartTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null
  return (
    <div className="card px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-gray-700 dark:text-gray-200 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {formatarMoeda(p.value as number)}
        </p>
      ))}
    </div>
  )
}

const ANOS = [2024, 2025, 2026, 2027]

export function Dashboard() {
  const [ano, setAno] = useState(new Date().getFullYear())

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard', ano],
    queryFn: () => dashboardApi.obter(ano),
  })

  const desvioTotal = data?.desvioTotal ?? 0
  const desvioPositivo = desvioTotal > 0

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-title text-2xl font-bold text-cedisa-navy dark:text-white">
            Dashboard
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">Orçado × Realizado</p>
        </div>
        <div className="relative">
          <select
            className="input appearance-none pr-8 cursor-pointer font-medium"
            value={ano}
            onChange={(e) => setAno(parseInt(e.target.value))}
          >
            {ANOS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
          <ChevronDown size={16} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-cedisa-navy border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <StatCard
              label="Total Orçado"
              value={formatarMoeda(data?.totalOrcado)}
              accent="navy"
            />
            <StatCard
              label="Total Realizado"
              value={formatarMoeda(data?.totalRealizado)}
              accent="blue"
            />
            <StatCard
              label="Desvio"
              value={formatarMoeda(Math.abs(desvioTotal))}
              suffix={desvioPositivo ? 'acima do orçamento' : 'abaixo do orçamento'}
              accent={desvioPositivo ? 'alert' : 'green'}
              icon={desvioPositivo ? <TrendingUp size={18} /> : <TrendingDown size={18} />}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <div className="card p-4">
              <h2 className="font-title font-semibold text-sm mb-1 text-gray-700 dark:text-gray-200">
                Orçado × Realizado por Mês — {ano}
              </h2>
              {data?.limiteAnual ? (
                <p className="text-xs text-gray-400 dark:text-gray-500 mb-3">
                  Limite anual: <span className="text-red-400 font-semibold">{formatarMoeda(data.limiteAnual)}</span>
                  {' · '}Mensal: <span className="text-red-400 font-semibold">{formatarMoeda(data.limiteMensal)}</span>
                </p>
              ) : (
                <p className="text-xs text-gray-300 dark:text-gray-600 mb-3">Sem limite cadastrado</p>
              )}
              <ResponsiveContainer width="100%" height={240}>
                <LineChart
                  data={data?.porMes.map((m) => ({
                    ...m,
                    label: formatarCompetencia(m.competencia),
                    limite: data.limiteMensal ?? undefined,
                  }))}
                  margin={{ left: 8, right: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark() ? '#374151' : '#e5e7eb'} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: isDark() ? '#9ca3af' : '#6b7280' }} />
                  <YAxis tick={{ fontSize: 10, fill: isDark() ? '#9ca3af' : '#6b7280' }} tickFormatter={(v) => `R$${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {data?.limiteMensal && (
                    <Line
                      type="monotone"
                      dataKey="limite"
                      stroke="#ef4444"
                      strokeWidth={2}
                      dot={false}
                      strokeDasharray="6 3"
                      name="Limite mensal"
                    />
                  )}
                  <Line
                    type="monotone"
                    dataKey="realizado"
                    stroke="#3b82f6"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }}
                    activeDot={{ r: 6 }}
                    name="Realizado (mês)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="card p-4">
              <h2 className="font-title font-semibold text-sm mb-4 text-gray-700 dark:text-gray-200">
                Top 10 Fornecedores — Orçado vs Realizado
              </h2>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart
                  data={data?.porFornecedor.slice(0, 10).map((f) => ({
                    name: f.fornecedor.split(' ')[0],
                    Orçado: f.orcado,
                    Realizado: f.realizado,
                  }))}
                  margin={{ left: -10, right: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={isDark() ? '#374151' : '#e5e7eb'} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: isDark() ? '#9ca3af' : '#6b7280' }} />
                  <YAxis tick={{ fontSize: 10, fill: isDark() ? '#9ca3af' : '#6b7280' }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} />
                  <Tooltip content={<ChartTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Orçado" fill={isDark() ? '#3b82f6' : '#00123C'} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Realizado" fill="#DC3002" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <h2 className="font-title font-semibold text-sm text-gray-700 dark:text-gray-200">
                Desvio por Fornecedor
              </h2>
              <span className="text-xs text-gray-400">{data?.porFornecedor.length ?? 0} fornecedores</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="table-header">Fornecedor</th>
                    <th className="table-header text-right">Orçado</th>
                    <th className="table-header text-right">Realizado</th>
                    <th className="table-header text-right">Desvio</th>
                    <th className="table-header text-right">Desvio %</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.porFornecedor.map((f) => {
                    const acima = f.desvio > 0
                    const pct = f.desvioPercentual
                    return (
                      <tr key={f.fornecedor} className="hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors">
                        <td className="table-cell font-semibold text-gray-800 dark:text-gray-100">{f.fornecedor}</td>
                        <td className="table-cell text-right text-gray-500 dark:text-gray-400">{formatarMoeda(f.orcado)}</td>
                        <td className="table-cell text-right font-semibold text-gray-800 dark:text-gray-100">{formatarMoeda(f.realizado)}</td>
                        <td className={cn('table-cell text-right font-bold', acima ? 'text-cedisa-alert' : 'text-green-500 dark:text-green-400')}>
                          {acima ? '+' : ''}{formatarMoeda(f.desvio)}
                        </td>
                        <td className="table-cell text-right">
                          {pct !== null ? (
                            <span className={cn(
                              'inline-block px-2 py-0.5 rounded-full text-xs font-bold',
                              acima
                                ? 'bg-red-100 dark:bg-red-950/50 text-cedisa-alert'
                                : 'bg-green-100 dark:bg-green-950/50 text-green-600 dark:text-green-400'
                            )}>
                              {acima ? '+' : ''}{pct.toFixed(1)}%
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

const accentStyles = {
  navy: {
    bar: 'bg-cedisa-navy dark:bg-blue-500',
    value: 'text-cedisa-navy dark:text-blue-400',
    suffix: 'text-gray-400',
  },
  blue: {
    bar: 'bg-blue-500',
    value: 'text-blue-600 dark:text-blue-400',
    suffix: 'text-gray-400',
  },
  alert: {
    bar: 'bg-cedisa-alert',
    value: 'text-cedisa-alert',
    suffix: 'text-cedisa-alert',
  },
  green: {
    bar: 'bg-green-500',
    value: 'text-green-600 dark:text-green-400',
    suffix: 'text-green-600 dark:text-green-400',
  },
}

function StatCard({
  label,
  value,
  suffix,
  accent = 'navy',
  icon,
}: {
  label: string
  value: string
  suffix?: string
  accent?: keyof typeof accentStyles
  icon?: React.ReactNode
}) {
  const styles = accentStyles[accent]
  return (
    <div className="card p-5 relative overflow-hidden">
      <div className={cn('absolute top-0 left-0 right-0 h-1 rounded-t-xl', styles.bar)} />
      <p className="text-xs text-gray-400 dark:text-gray-500 font-semibold uppercase tracking-widest mb-2 mt-1">
        {label}
      </p>
      <p className={cn('font-title text-2xl font-extrabold tracking-tight', styles.value)}>
        {value}
      </p>
      {suffix && (
        <p className={cn('text-xs mt-1.5 flex items-center gap-1 font-semibold', styles.suffix)}>
          {icon}
          {suffix}
        </p>
      )}
    </div>
  )
}
