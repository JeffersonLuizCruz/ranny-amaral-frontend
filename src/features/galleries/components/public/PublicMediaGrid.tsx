import {
  Check,
  Download,
  Film,
  ImageOff,
  Lock,
  Maximize2,
  PlayCircle,
} from 'lucide-react'

import type { MidiaGaleria } from '@/domain/galleries'
import { formatarNumeroFoto } from '@/features/galleries/lib/format'
import { galleryFocus } from '@/features/galleries/components/public/publicGalleryTheme'
import { cn } from '@/shared/lib/cn'

interface PublicMediaGridProps {
  midias: MidiaGaleria[]
  selectedIds?: Set<string>
  lockedIds?: Set<string>
  onToggle?: (id: string) => void
  onZoom?: (midia: MidiaGaleria) => void
  onDownload?: (midia: MidiaGaleria) => void
  watermark?: boolean
  watermarkText?: string
  numerarFotos?: boolean
  emptyLabel?: string
}

const cardAction =
  'grid size-11 place-items-center rounded-full border border-white/70 bg-white/90 text-[var(--gallery-ink)] shadow-[0_8px_20px_-8px_rgba(31,23,18,0.5)] backdrop-blur transition-[scale,background-color,opacity] duration-150 ease-out-strong hover:bg-white active:scale-[0.94] sm:size-9'

export function PublicMediaGrid({
  midias,
  selectedIds,
  lockedIds,
  onToggle,
  onZoom,
  onDownload,
  watermark = false,
  watermarkText,
  numerarFotos = false,
  emptyLabel = 'Nenhuma mídia disponível.',
}: PublicMediaGridProps) {
  if (midias.length === 0) {
    return (
      <div className="rounded-[1.25rem] border border-dashed border-[var(--gallery-line-strong)] bg-[var(--gallery-surface-soft)] px-6 py-10 text-center backdrop-blur">
        <ImageOff className="mx-auto size-6 text-[var(--gallery-subtle)]" />
        <p className="mt-2 text-xs text-[var(--gallery-muted)]">{emptyLabel}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {midias.map((midia, index) => (
        <PublicMediaCard
          key={midia.id}
          index={index}
          midia={midia}
          selected={selectedIds?.has(midia.id) ?? false}
          locked={lockedIds?.has(midia.id) ?? false}
          onToggle={onToggle}
          onZoom={onZoom}
          onDownload={onDownload}
          watermark={watermark}
          watermarkText={watermarkText}
          numerarFotos={numerarFotos}
        />
      ))}
    </div>
  )
}

function PublicMediaCard({
  index,
  midia,
  selected,
  locked,
  onToggle,
  onZoom,
  onDownload,
  watermark,
  watermarkText,
  numerarFotos,
}: {
  index: number
  midia: MidiaGaleria
  selected: boolean
  locked: boolean
  onToggle?: (id: string) => void
  onZoom?: (midia: MidiaGaleria) => void
  onDownload?: (midia: MidiaGaleria) => void
  watermark?: boolean
  watermarkText?: string
  numerarFotos?: boolean
}) {
  const isVideo = midia.tipo === 'video'
  const previewUrl =
    midia.thumbUrl ?? midia.webUrl ?? midia.editadaUrl ?? midia.originalUrl ?? null
  const videoUrl = midia.originalUrl ?? midia.webUrl ?? midia.thumbUrl ?? null
  const numeroVisivel = numerarFotos && midia.tipo === 'foto'
  // A PRONTA usa marca enquanto não estiver liberada; quando disponível para
  // download, o backend entrega a preview limpa. O overlay cobre o fallback.
  const previaFinalLimpa =
    !isVideo &&
    (midia.finalidade === 'pronta'
      ? midia.disponivelParaDownload === true
      : midia.editadaDisponivel === true)
  const semOverlay = Boolean(
    isVideo || midia.previaMarcada || previaFinalLimpa,
  )
  const rotulo = isVideo
    ? 'vídeo'
    : `foto ${formatarNumeroFoto(midia.numero)}`
  const mainAction = onToggle
    ? () => onToggle(midia.id)
    : onZoom
      ? () => onZoom(midia)
      : undefined
  const selecionavel = Boolean(onToggle) && !locked
  const animarEntrada = index < 8

  return (
    <article
      className={cn('group relative select-none', animarEntrada && 'gallery-rise-in')}
      style={
        animarEntrada ? { animationDelay: `${index * 40}ms` } : undefined
      }
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
    >
      <button
        type="button"
        onClick={mainAction}
        disabled={!mainAction || (Boolean(onToggle) && locked)}
        aria-pressed={onToggle ? selected : undefined}
        aria-label={
          onToggle
            ? `${selected ? 'Remover' : 'Selecionar'} ${rotulo}${locked ? ' (já entregue)' : ''}`
            : `Abrir ${rotulo} em tela cheia`
        }
        className={cn(
          'relative block w-full overflow-hidden rounded-[1.1rem] bg-[var(--gallery-line)]/40 text-left ring-1 ring-[var(--gallery-line)] transition-[translate,scale,box-shadow] duration-200 ease-out-strong',
          'shadow-[0_18px_40px_-32px_rgba(60,42,25,0.65)]',
          galleryFocus,
          selecionavel &&
            'cursor-pointer fine-hover:hover:-translate-y-0.5 fine-hover:hover:shadow-[0_24px_48px_-30px_rgba(60,42,25,0.7)] active:scale-[0.99]',
          selected &&
            'ring-2 ring-[var(--gallery-accent)] ring-offset-2 ring-offset-[var(--gallery-canvas)]',
          locked && 'cursor-default',
        )}
      >
        <span className="relative block aspect-[4/5] overflow-hidden">
          {previewUrl ? (
            isVideo ? (
              videoUrl ? (
                <video
                  src={videoUrl}
                  muted
                  playsInline
                  preload="metadata"
                  draggable={false}
                  className="size-full select-none object-cover [-webkit-touch-callout:none]"
                />
              ) : (
                <img
                  src={previewUrl}
                  alt={midia.nomeArquivo}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="size-full select-none object-cover transition-[scale] duration-[400ms] ease-out-strong fine-hover:group-hover:scale-[1.02] [-webkit-touch-callout:none]"
                />
              )
            ) : (
              <img
                src={previewUrl}
                alt={midia.nomeArquivo}
                loading="lazy"
                decoding="async"
                draggable={false}
                className="size-full select-none object-cover transition-[scale] duration-[400ms] ease-out-strong fine-hover:group-hover:scale-[1.02] [-webkit-touch-callout:none]"
              />
            )
          ) : (
            <span className="grid size-full place-items-center text-[var(--gallery-subtle)]">
              {isVideo ? (
                <Film className="size-7" />
              ) : (
                <ImageOff className="size-7" />
              )}
            </span>
          )}

          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#1F1712]/35 to-transparent"
          />

          {selected ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[var(--gallery-accent-faint)] ring-1 ring-inset ring-[var(--gallery-accent-soft)]"
            />
          ) : null}

          {watermark && !semOverlay ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
            >
              <span className="-rotate-12 text-[9px] font-semibold uppercase tracking-[0.32em] text-white/55 drop-shadow">
                {watermarkText ?? 'prévia'}
              </span>
            </span>
          ) : null}

          {numeroVisivel ? (
            <span
              aria-label={`Foto ${midia.numero}`}
              title={`Foto ${formatarNumeroFoto(midia.numero)}`}
              className="absolute left-2 top-2 inline-flex min-w-6 items-center justify-center rounded-full bg-[#201A15]/55 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums tracking-[0.08em] text-white shadow-sm backdrop-blur"
            >
              {formatarNumeroFoto(midia.numero)}
            </span>
          ) : null}

          {isVideo ? (
            <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-[#201A15]/60 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.14em] text-white backdrop-blur">
              <PlayCircle className="size-3" />
              vídeo
            </span>
          ) : null}

          {locked ? (
            <span
              aria-label="Mídia já entregue"
              title="Mídia já entregue"
              className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-[var(--gallery-ink)]/85 text-white shadow-sm"
            >
              <Lock className="size-3.5" />
            </span>
          ) : selected ? (
            <span className="gallery-check-pop absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-[var(--gallery-ink)] text-white shadow-sm ring-2 ring-[var(--gallery-accent)]">
              <Check className="size-4" strokeWidth={3} />
            </span>
          ) : null}
        </span>
      </button>

      {onDownload || onZoom ? (
        <div className="absolute bottom-2.5 right-2.5 z-10 flex items-center gap-1.5 sm:bottom-3 sm:right-3">
          {onDownload ? (
            <button
              type="button"
              onClick={() => onDownload(midia)}
              aria-label={`Baixar ${midia.nomeArquivo}`}
              className={cn(
                cardAction,
                'fine-hover:pointer-events-none fine-hover:opacity-0 fine-hover:group-hover:pointer-events-auto fine-hover:group-hover:opacity-100 fine-hover:focus-visible:pointer-events-auto fine-hover:focus-visible:opacity-100',
              )}
            >
              <Download className="size-4" />
            </button>
          ) : null}

          {onZoom ? (
            <button
              type="button"
              onClick={() => onZoom(midia)}
              aria-label={`Ampliar ${rotulo}`}
              className={cn(
                cardAction,
                'fine-hover:pointer-events-none fine-hover:opacity-0 fine-hover:group-hover:pointer-events-auto fine-hover:group-hover:opacity-100 fine-hover:focus-visible:pointer-events-auto fine-hover:focus-visible:opacity-100',
              )}
            >
              <Maximize2 className="size-4" />
            </button>
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
