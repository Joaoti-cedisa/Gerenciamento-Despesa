import { cn } from '@/lib/utils'
import type { FormaPagamento } from '@/types'

interface Props {
  tipo: FormaPagamento
  className?: string
}

export function PaymentBadge({ tipo, className }: Props) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold',
        'bg-cedisa-navy text-white',
        className
      )}
    >
      <svg width="8" height="8" viewBox="0 0 8 8" fill="none" className="flex-shrink-0">
        <rect
          x="4"
          y="0.5"
          width="5"
          height="5"
          rx="0.5"
          transform="rotate(45 4 0.5)"
          fill={tipo === 'DDA' ? '#3b82f6' : '#ef4444'}
        />
      </svg>
      {tipo}
    </span>
  )
}
