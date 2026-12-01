import { CheckCircle2 } from 'lucide-react'

import { Button } from '@/shared/components/ui/Button'
import { formatBRL } from '@/shared/lib/currency'

interface PublicSelectionBarProps {
  fotosSelecionadas: number
  fotosInclusas: number
  fotosEdicaoSelecionadas?: number
  fotosSelecionaveis?: number
  fotosProntasSelecionadas?: number
  fotosProntasInclusas?: number
  videosSelecionados: number
  videosInclusos: number
  videosDisponiveis: number
  extras: number
  valorExtras: number
  podeEnviar: boolean
  enviando: boolean
  motivoBloqueio?: string
  onEnviar: () => void
}

export function PublicSelectionBar({
  fotosSelecionadas,
  fotosInclusas,
  fotosEdicaoSelecionadas,
  fotosSelecionaveis,
  fotosProntasSelecionadas,
  fotosProntasInclusas,
  videosSelecionados,
  videosInclusos,
  videosDisponiveis,
  extras,
  valorExtras,
  podeEnviar,
  enviando,
  motivoBloqueio,
  onEnviar,
}: PublicSelectionBarProps) {
  const cotasMistas =
    fotosSelecionaveis !== undefined && fotosProntasInclusas !== undefined
  const totalCota = cotasMistas
    ? (fotosSelecionaveis ?? 0) + (fotosProntasInclusas ?? 0)
    : fotosInclusas
  const selecionadasCota = cotasMistas
    ? (fotosEdicaoSelecionadas ?? 0) + (fotosProntasSelecionadas ?? 0)
    : fotosSelecionadas
  const progresso =
    totalCota > 0
      ? Math.min(100, Math.round((selecionadasCota / totalCota) * 100))
      : 0

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto max-w-4xl rounded-2xl border border-[var(--gallery-line)] bg-[var(--gallery-surface)]/95 px-4 py-3 shadow-[0_24px_60px_-28px_rgba(60,42,25,0.5)] backdrop-blur-md">
        <div className="h-1 overflow-hidden rounded-full bg-[var(--gallery-line)]/70">
          <div
            className="h-full rounded-full bg-[var(--gallery-accent)] transition-[width] duration-500 ease-out-strong"
            style={{ width: `${progresso}%` }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] font-medium uppercase tracking-[0.24em] text-[var(--gallery-subtle)]">
                Sua seleção
              </p>
              <p className="text-[10px] font-medium tabular-nums text-[var(--gallery-muted)]">
                {progresso}%
              </p>
            </div>
            <p
              className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--gallery-ink)]"
              aria-live="polite"
            >
              {cotasMistas ? (
                <>
                  {fotosEdicaoSelecionadas ?? 0}/{fotosSelecionaveis} para edição ·{' '}
                  {fotosProntasSelecionadas ?? 0}/{fotosProntasInclusas} já editadas
                </>
              ) : (
                <>
                  {fotosSelecionadas} de {fotosInclusas}{' '}
                  {fotosInclusas === 1 ? 'foto' : 'fotos'}
                </>
              )}
              {videosInclusos === 0 ? (
                videosDisponiveis > 0 ? (
                  <>
                    {' '}
                    · {videosDisponiveis}{' '}
                    {videosDisponiveis === 1 ? 'vídeo' : 'vídeos'} para download
                  </>
                ) : (
                  <> · {videosSelecionados}/0 vídeos</>
                )
              ) : videosDisponiveis === 0 ? (
                <> · sem vídeos nesta galeria</>
              ) : (
                <>
                  {' '}
                  · {videosSelecionados}/{videosInclusos}{' '}
                  {videosInclusos === 1 ? 'vídeo' : 'vídeos'} · opcional
                </>
              )}
            </p>
            <p className="text-[11px] text-[var(--gallery-muted)]">
              {extras > 0
                ? `${extras} ${extras === 1 ? 'extra' : 'extras'} · ${formatBRL(valorExtras)}`
                : 'Sem extras até agora'}
            </p>
            {motivoBloqueio ? (
              <p
                aria-live="polite"
                className="mt-0.5 text-[11px] font-medium text-[#8A5A18]"
              >
                {motivoBloqueio}
              </p>
            ) : null}
          </div>

          <Button
            onClick={onEnviar}
            disabled={!podeEnviar || enviando}
            className="h-11 w-full shrink-0 bg-[#2B241D] px-5 transition-[scale,background-color] duration-150 ease-out-strong hover:bg-[#40352B] active:scale-[0.98] active:bg-[#1F1914] sm:w-auto"
          >
            <CheckCircle2 className="size-4" />
            {enviando ? 'Enviando…' : 'Enviar seleção'}
          </Button>
        </div>
      </div>
    </div>
  )
}
