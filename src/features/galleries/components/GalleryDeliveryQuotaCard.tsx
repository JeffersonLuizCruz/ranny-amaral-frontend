import { useEffect, useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'

import type { GaleriaEnsaio } from '@/domain/galleries'
import { Button } from '@/shared/components/ui/Button'
import { Field, inputClass } from '@/shared/components/ui/Field'

interface GalleryDeliveryQuotaCardProps {
  galeria: GaleriaEnsaio
  fotosEdicaoDisponiveis: number
  fotosProntasDisponiveis: number
  podeEditar: boolean
  salvando: boolean
  onSalvar: (fotosProntasInclusas: number) => void
}

export function GalleryDeliveryQuotaCard({
  galeria,
  fotosEdicaoDisponiveis,
  fotosProntasDisponiveis,
  podeEditar,
  salvando,
  onSalvar,
}: GalleryDeliveryQuotaCardProps) {
  const total = galeria.fotosInclusas ?? 0
  const [prontas, setProntas] = useState(String(galeria.fotosProntasInclusas ?? 0))

  useEffect(() => {
    setProntas(String(galeria.fotosProntasInclusas ?? 0))
  }, [galeria.id, galeria.fotosProntasInclusas])

  const prontasNumero = Number(prontas)
  const valorValido =
    Number.isInteger(prontasNumero) && prontasNumero >= 0 && prontasNumero <= total
  const selecionaveis = valorValido ? total - prontasNumero : total
  const faltamProntas = valorValido
    ? Math.max(0, prontasNumero - fotosProntasDisponiveis)
    : 0
  const faltamEdicao = Math.max(0, selecionaveis - fotosEdicaoDisponiveis)

  return (
    <section className="rounded-2xl border border-line bg-surface p-4 shadow-card">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
            <SlidersHorizontal className="size-4 text-brand-600" />
            Cotas de entrega
          </h3>
          <p className="mt-0.5 text-[11px] text-muted">
            Defina quantas das {total} fotos inclusas o cliente recebe como
            aquáticas (já editadas). O restante vai para seleção como terrestres.
          </p>
          {!galeria.cotasEntregaDefinidas ? (
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              Regra atual: cota única (as duas categorias somam {total}). Salve para
              ativar a divisão rígida por categoria.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
          <span className="rounded-full border border-line bg-canvas/70 px-2.5 py-1">
            {fotosEdicaoDisponiveis} terrestres
          </span>
          <span className="rounded-full border border-line bg-canvas/70 px-2.5 py-1">
            {fotosProntasDisponiveis} aquáticas
          </span>
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-end">
        <Field
          label="Fotos aquáticas inclusas"
          htmlFor="gallery-ready-quota"
          hint={`O restante fica como terrestres: ${valorValido ? selecionaveis : '—'}.`}
        >
          <input
            id="gallery-ready-quota"
            type="number"
            min={0}
            max={total}
            step={1}
            value={prontas}
            onChange={(event) => setProntas(event.target.value)}
            disabled={!podeEditar || salvando}
            className={inputClass}
          />
        </Field>

        <div className="space-y-1 text-[11px] leading-relaxed">
          <p className="text-muted">
            Terrestres: <strong className="text-ink">{selecionaveis}</strong> ·
            Aquáticas:{' '}
            <strong className="text-ink">{valorValido ? prontasNumero : '—'}</strong>
          </p>
          {!valorValido ? (
            <p className="font-medium text-red-600">
              A cota deve ficar entre 0 e {total}.
            </p>
          ) : faltamProntas > 0 ? (
            <p className="font-medium text-amber-700">
              Faltam {faltamProntas} foto(s) aquática(s) publicada(s) para atender a
              cota.
            </p>
          ) : null}
          {valorValido && faltamEdicao > 0 ? (
            <p className="font-medium text-amber-700">
              Faltam {faltamEdicao} foto(s) terrestre(s) publicada(s) para atender a
              cota.
            </p>
          ) : null}
          {valorValido && faltamProntas === 0 && faltamEdicao === 0 ? (
            <p className="font-medium text-emerald-700">
              Estoque publicado suficiente para esta divisão.
            </p>
          ) : null}
        </div>

        <Button
          type="button"
          onClick={() => onSalvar(prontasNumero)}
          disabled={!podeEditar || !valorValido || salvando}
        >
          <Check className="size-4" />
          {salvando ? 'Salvando…' : 'Salvar cotas'}
        </Button>
      </div>

      {!podeEditar ? (
        <p className="mt-2 text-[11px] text-muted">
          As cotas ficam bloqueadas depois que o cliente envia a seleção. Reabra a
          seleção para ajustar.
        </p>
      ) : null}
    </section>
  )
}
