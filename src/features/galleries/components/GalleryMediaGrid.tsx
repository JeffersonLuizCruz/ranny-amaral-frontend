import {
  AlertTriangle,
  Check,
  Download,
  Film,
  ImageOff,
  Loader2,
  Lock,
  Pencil,
  PlayCircle,
  RefreshCw,
  Trash2,
} from 'lucide-react'

import type { MidiaGaleria } from '@/domain/galleries'
import { formatarNumeroFoto } from '@/features/galleries/lib/format'
import { cn } from '@/shared/lib/cn'

interface GalleryMediaGridProps {
  midias: MidiaGaleria[]
  selectedIds?: Set<string>
  lockedIds?: Set<string>
  onToggle?: (id: string) => void
  onRemove?: (midia: MidiaGaleria) => void
  canRemove?: (midia: MidiaGaleria) => boolean
  onDownload?: (midia: MidiaGaleria) => void
  onEdit?: (midia: MidiaGaleria) => void
  onChangeFinalidade?: (midia: MidiaGaleria) => void
  onReprocessar?: (midia: MidiaGaleria) => void
  emptyLabel?: string
  watermark?: boolean
  watermarkText?: string
  numerarFotos?: boolean
  hideEditBadge?: boolean
}

export function GalleryMediaGrid({
  midias,
  selectedIds,
  lockedIds,
  onToggle,
  onRemove,
  canRemove,
  onDownload,
  onEdit,
  onChangeFinalidade,
  onReprocessar,
  emptyLabel = 'Nenhuma mídia enviada ainda.',
  watermark = false,
  watermarkText,
  numerarFotos = false,
  hideEditBadge = false,
}: GalleryMediaGridProps) {
  if (midias.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-canvas/60 px-4 py-8 text-center">
        <ImageOff className="mx-auto size-6 text-muted" />
        <p className="mt-2 text-xs text-muted">{emptyLabel}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
      {midias.map((midia) => (
        <GalleryMediaTile
          key={midia.id}
          midia={midia}
          selected={selectedIds?.has(midia.id) ?? false}
          locked={lockedIds?.has(midia.id) ?? false}
          onToggle={onToggle}
          onRemove={onRemove}
          canRemove={canRemove}
          onDownload={onDownload}
          onEdit={onEdit}
          onChangeFinalidade={onChangeFinalidade}
          onReprocessar={onReprocessar}
          watermark={watermark}
          watermarkText={watermarkText}
          numerarFotos={numerarFotos}
          hideEditBadge={hideEditBadge}
        />
      ))}
    </div>
  )
}

function GalleryMediaTile({
  midia,
  selected,
  locked,
  onToggle,
  onRemove,
  canRemove,
  onDownload,
  onEdit,
  onChangeFinalidade,
  onReprocessar,
  watermark,
  watermarkText,
  numerarFotos,
  hideEditBadge,
}: {
  midia: MidiaGaleria
  selected: boolean
  locked: boolean
  onToggle?: (id: string) => void
  onRemove?: (midia: MidiaGaleria) => void
  canRemove?: (midia: MidiaGaleria) => boolean
  onDownload?: (midia: MidiaGaleria) => void
  onEdit?: (midia: MidiaGaleria) => void
  onChangeFinalidade?: (midia: MidiaGaleria) => void
  onReprocessar?: (midia: MidiaGaleria) => void
  watermark?: boolean
  watermarkText?: string
  numerarFotos?: boolean
  hideEditBadge?: boolean
}) {
  const url =
    midia.thumbUrl ?? midia.webUrl ?? midia.editadaUrl ?? midia.originalUrl ?? null
  const isVideo = midia.tipo === 'video'
  const numeroVisivel = numerarFotos && midia.tipo === 'foto'
  const podeAlternar = Boolean(onToggle) && !locked

  return (
    <div
      className={cn(
        'group relative overflow-hidden rounded-xl border bg-slate-100',
        selected ? 'border-brand-500 ring-2 ring-brand-200' : 'border-line',
      )}
    >
      <button
        type="button"
        onClick={() => {
          if (podeAlternar) onToggle?.(midia.id)
        }}
        disabled={!podeAlternar}
        className={cn(
          'relative block aspect-square w-full overflow-hidden text-left',
          podeAlternar ? 'cursor-pointer' : 'cursor-default',
        )}
        aria-pressed={onToggle ? selected : undefined}
      >
        {url ? (
          isVideo ? (
            <video
              src={url}
              muted
              playsInline
              controls={false}
              className="size-full object-cover"
            />
          ) : (
            <img
              src={url}
              alt={midia.nomeArquivo}
              loading="lazy"
              className="size-full object-cover"
            />
          )
        ) : (
          <span className="grid size-full place-items-center text-muted">
            {isVideo ? <Film className="size-6" /> : <ImageOff className="size-6" />}
          </span>
        )}

        {midia.processamentoStatus === 'falha' ? (
          <span
            title={midia.erroProcessamento ?? 'Falha ao processar a mídia'}
            className="pointer-events-none absolute inset-0 grid place-items-center bg-red-950/50 text-white"
          >
            <span className="flex flex-col items-center gap-1 px-2 text-center">
              <AlertTriangle className="size-5" />
              <span className="text-[9px] font-medium">Falha ao processar</span>
            </span>
          </span>
        ) : null}

        {watermark && !midia.previaMarcada ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden"
          >
            <span className="-rotate-12 text-[10px] font-bold uppercase tracking-[0.25em] text-white/45 drop-shadow">
              {watermarkText ?? 'prévia'}
            </span>
          </span>
        ) : null}

        {numeroVisivel ? (
          <span
            aria-label={`Foto ${midia.numero}`}
            title={`Foto ${formatarNumeroFoto(midia.numero)}`}
            className="absolute left-1.5 top-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-black/65 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white shadow"
          >
            {formatarNumeroFoto(midia.numero)}
          </span>
        ) : null}

        {isVideo ? (
          <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-full bg-black/60 px-1.5 py-0.5 text-[9px] font-medium text-white">
            <Film className="size-2.5" />
            vídeo original
          </span>
        ) : null}

        {locked ? (
          <span
            className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-slate-900/80 text-white shadow"
            title="Mídia já entregue; permanece obrigatória"
            aria-label="Mídia já entregue"
          >
            <Lock className="size-3" />
          </span>
        ) : selected ? (
          <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-brand-600 text-white shadow">
            <Check className="size-3" />
          </span>
        ) : null}

        {!hideEditBadge && (midia.finalidade === 'pronta' || midia.editadaDisponivel) ? (
          <span
            className={cn(
              'absolute left-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-1.5 py-0.5 text-[9px] font-semibold text-white shadow',
              numeroVisivel ? 'top-9' : 'top-1.5',
            )}
          >
            <Check className="size-2.5" />
            {midia.finalidade === 'pronta' ? 'pronta' : 'editada'}
          </span>
        ) : null}
      </button>

      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 bg-gradient-to-t from-black/70 to-transparent px-1.5 pb-1 pt-4">
        {midia.processamentoStatus === 'processando' || midia.editadaProcessando ? (
          <Loader2
            aria-label="Processando"
            className="size-3 shrink-0 animate-spin text-white"
          />
        ) : null}
        <span className="min-w-0 flex-1 truncate text-[9px] font-medium text-white/90">
          {midia.nomeArquivo}
        </span>
        {midia.processamentoStatus === 'falha' && onReprocessar ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onReprocessar(midia)
            }}
            aria-label={`Reprocessar ${midia.nomeArquivo}`}
            title={midia.erroProcessamento ?? 'Reprocessar mídia'}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-amber-700 transition hover:bg-white"
          >
            <RefreshCw className="size-3" />
          </button>
        ) : null}
        {isVideo && url ? (
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Pré-visualizar ${midia.nomeArquivo}`}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-purple-700 transition hover:bg-white"
            onClick={(event) => event.stopPropagation()}
          >
            <PlayCircle className="size-3" />
          </a>
        ) : null}
        {onEdit && !isVideo && midia.finalidade !== 'pronta' ? (
          <button
            type="button"
            onClick={() => onEdit(midia)}
            aria-label={`Editar versão de ${midia.nomeArquivo}`}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-purple-700 transition hover:bg-white"
          >
            <Pencil className="size-3" />
          </button>
        ) : null}
        {onChangeFinalidade && !isVideo ? (
          <button
            type="button"
            onClick={() => onChangeFinalidade(midia)}
            aria-label={`Alterar finalidade de ${midia.nomeArquivo}`}
            title={
              midia.finalidade === 'pronta'
                ? 'Marcar como foto para edição'
                : 'Marcar como foto já editada'
            }
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-sky-700 transition hover:bg-white"
          >
            <RefreshCw className="size-3" />
          </button>
        ) : null}
        {onDownload ? (
          <button
            type="button"
            onClick={() => onDownload(midia)}
            aria-label={`Baixar ${midia.nomeArquivo}`}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-ink transition hover:bg-white"
          >
            <Download className="size-3" />
          </button>
        ) : null}
        {onRemove && (canRemove?.(midia) ?? true) ? (
          <button
            type="button"
            onClick={() => onRemove(midia)}
            aria-label={`Remover ${midia.nomeArquivo}`}
            className="grid size-6 shrink-0 place-items-center rounded-full bg-white/90 text-red-600 transition hover:bg-white"
          >
            <Trash2 className="size-3" />
          </button>
        ) : null}
      </div>
    </div>
  )
}
