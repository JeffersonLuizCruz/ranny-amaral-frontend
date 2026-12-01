import type { ReactNode } from 'react'

import { galleryLabel } from '@/features/galleries/components/public/publicGalleryTheme'
import { cn } from '@/shared/lib/cn'

interface PublicGallerySectionHeaderProps {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  className?: string
}

export function PublicGallerySectionHeader({
  eyebrow,
  title,
  description,
  icon,
  action,
  className,
}: PublicGallerySectionHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-3 border-b border-[var(--gallery-line)] pb-3',
        className,
      )}
    >
      <div className="min-w-0">
        <p className={galleryLabel}>{eyebrow}</p>
        <h2 className="mt-1 flex items-center gap-2 font-display text-2xl text-[var(--gallery-ink)]">
          {icon}
          {title}
        </h2>
        {description ? (
          <p className="mt-1 max-w-[65ch] text-xs leading-relaxed text-[var(--gallery-muted)]">
            {description}
          </p>
        ) : null}
      </div>
      {action}
    </div>
  )
}
