import type { FaseGaleriaPublica } from '@/domain/galleries'

/**
 * Estilos compartilhados da galeria pública.
 *
 * As cores vêm das CSS variables definidas em `PublicGalleryShell`, para que a
 * paleta quente e o acento do pacote tenham uma única fonte de verdade.
 */
export const galleryLabel =
  'text-[10px] font-medium uppercase tracking-[0.24em] text-[var(--gallery-subtle)]'

export const galleryDisplay =
  'font-display tracking-[-0.02em] text-[var(--gallery-ink)]'

export const galleryCard =
  'rounded-[1.5rem] border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] shadow-[0_24px_60px_-45px_rgba(60,42,25,0.55)] backdrop-blur'

export const galleryChip =
  'inline-flex items-center gap-2 rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] px-3 py-1.5 text-xs text-[var(--gallery-muted)] backdrop-blur'

export const galleryFocus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gallery-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--gallery-canvas)]'

export const galleryPhaseLabel: Record<FaseGaleriaPublica, string> = {
  selecao: 'Seleção aberta',
  aguardando_pagamento: 'Pagamento',
  em_liberacao: 'Em liberação',
  entregue: 'Entregue',
  cancelada: 'Indisponível',
}
