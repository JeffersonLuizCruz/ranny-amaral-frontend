import { useEffect } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Lock } from 'lucide-react'

import type { FaseGaleriaPublica } from '@/domain/galleries'
import { galleryPhaseLabel } from '@/features/galleries/components/public/publicGalleryTheme'
import { hexToRgba, isHexColor, normalizeHex } from '@/shared/lib/colors'

const DEFAULT_ACCENT = '#B08D57'

interface PublicGalleryShellProps {
  studioName?: string
  accent?: string
  phase?: FaseGaleriaPublica
  bottomBar?: ReactNode
  children: ReactNode
}

/**
 * Moldura visual da galeria pública: fundo em camadas, acento do pacote e
 * header fixo. O acento e a paleta chegam como CSS variables para os demais
 * componentes, mantendo uma única fonte de verdade para as cores.
 */
export function PublicGalleryShell({
  studioName,
  accent,
  phase,
  bottomBar,
  children,
}: PublicGalleryShellProps) {
  const safeAccent =
    accent && isHexColor(accent) ? normalizeHex(accent) : DEFAULT_ACCENT

  useEffect(() => {
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow, noarchive'
    const referrer = document.createElement('meta')
    referrer.name = 'referrer'
    referrer.content = 'no-referrer'
    document.head.append(robots, referrer)

    return () => {
      robots.remove()
      referrer.remove()
    }
  }, [])

  const paletteStyle = {
    '--gallery-canvas': '#FBF7F2',
    '--gallery-surface': '#FFFDF9',
    '--gallery-surface-soft': 'rgba(255, 253, 249, 0.72)',
    '--gallery-ink': '#2B241D',
    '--gallery-muted': '#7A6A59',
    '--gallery-subtle': '#A08B72',
    '--gallery-line': '#E7DCCD',
    '--gallery-line-strong': '#D9C8B4',
    '--gallery-accent': safeAccent,
    '--gallery-accent-soft': hexToRgba(safeAccent, 0.18),
    '--gallery-accent-faint': hexToRgba(safeAccent, 0.08),
  } as CSSProperties

  return (
    <div
      className="gallery-protected public-gallery relative min-h-dvh overflow-x-hidden bg-[var(--gallery-canvas)] text-[var(--gallery-ink)]"
      style={paletteStyle}
      onDragStart={(event) => event.preventDefault()}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div
          className="absolute -left-40 -top-52 size-[36rem] rounded-full blur-3xl"
          style={{
            background: `radial-gradient(circle, ${hexToRgba(safeAccent, 0.18)} 0%, transparent 70%)`,
          }}
        />
        <div className="absolute -right-44 top-1/3 size-[32rem] rounded-full bg-[var(--gallery-accent-faint)] blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-t from-[var(--gallery-line)]/45 to-transparent" />
        <div className="public-grain absolute inset-0" />
      </div>

      <header className="sticky top-0 z-30 border-b border-[var(--gallery-line)]/80 bg-[var(--gallery-canvas)]/85 backdrop-blur-md">
        <div
          aria-hidden="true"
          className="h-0.5 w-full bg-[var(--gallery-accent)]/70"
        />
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid size-9 shrink-0 place-items-center rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] shadow-sm"
            >
              <span className="size-2 rounded-full bg-[var(--gallery-accent)]" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-[var(--gallery-ink)]">
                {studioName ?? 'Photoizer CRM'}
              </p>
              <p className="text-[9px] uppercase tracking-[0.24em] text-[var(--gallery-subtle)]">
                Área do cliente
              </p>
            </div>
          </div>

          {phase ? (
            <span className="inline-flex max-w-[46vw] items-center gap-1.5 truncate rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-[var(--gallery-muted)] sm:px-3 sm:text-[10px] sm:tracking-[0.16em]">
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full bg-[var(--gallery-accent)]"
              />
              <span className="truncate">{galleryPhaseLabel[phase]}</span>
            </span>
          ) : (
            <span className="hidden items-center gap-1.5 rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--gallery-muted)] sm:inline-flex">
              <Lock className="size-3" aria-hidden="true" />
              seleção privada
            </span>
          )}
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-44 pt-6 sm:px-6 sm:pb-32">
        {children}
      </main>

      <footer className="relative z-10 border-t border-[var(--gallery-line)]/80 px-4 py-6 text-center text-[10px] leading-relaxed text-[var(--gallery-subtle)]">
        <p>
          © {studioName ?? 'Estúdio'} · Imagens protegidas por direitos autorais.
        </p>
        <p>É proibida a reprodução, cópia ou distribuição sem autorização.</p>
      </footer>

      {bottomBar}
    </div>
  )
}
