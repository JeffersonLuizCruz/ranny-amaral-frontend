import { Check } from 'lucide-react'

import type { FaseGaleriaPublica } from '@/domain/galleries'
import { cn } from '@/shared/lib/cn'

const steps = ['Seleção', 'Pagamento', 'Edição', 'Entrega'] as const

const currentIndex: Record<FaseGaleriaPublica, number> = {
  selecao: 0,
  aguardando_pagamento: 1,
  em_liberacao: 2,
  entregue: 3,
  cancelada: 0,
}

interface PublicGalleryPhaseTimelineProps {
  fase: FaseGaleriaPublica
  className?: string
}

export function PublicGalleryPhaseTimeline({
  fase,
  className,
}: PublicGalleryPhaseTimelineProps) {
  if (fase === 'cancelada') {
    return (
      <p className="rounded-2xl border border-[#E8C9B4] bg-[#FFF4EC] px-4 py-3 text-xs leading-relaxed text-[#8A4B18]">
        Esta galeria foi cancelada pelo estúdio. Fale com o estúdio se precisar
        de ajuda.
      </p>
    )
  }

  const active = currentIndex[fase]
  const tudoEntregue = fase === 'entregue'

  return (
    <div className={cn('relative', className)}>
      <span
        aria-hidden="true"
        className="absolute left-[12.5%] right-[12.5%] top-3.5 h-px bg-[var(--gallery-line-strong)]"
      />
      <ol className="relative grid grid-cols-4 gap-2">
        {steps.map((label, index) => {
          const done = tudoEntregue || index < active
          const current = !tudoEntregue && index === active
          const aceso = done || current

          return (
            <li
              key={label}
              aria-current={current ? 'step' : undefined}
              className="flex flex-col items-center gap-2 text-center"
            >
              <span
                className={cn(
                  'grid size-7 place-items-center rounded-full border text-[10px] font-semibold tabular-nums transition-colors duration-200 ease-out-strong',
                  aceso
                    ? 'border-[var(--gallery-accent)] bg-[var(--gallery-accent)] text-[var(--gallery-ink)]'
                    : 'border-[var(--gallery-line-strong)] bg-[var(--gallery-surface)] text-[var(--gallery-subtle)]',
                  current && 'ring-4 ring-[var(--gallery-accent-faint)]',
                )}
              >
                {done ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
              </span>
              <span
                className={cn(
                  'text-[10px] uppercase tracking-[0.1em]',
                  aceso
                    ? 'font-medium text-[var(--gallery-ink)]'
                    : 'text-[var(--gallery-subtle)]',
                )}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
