import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  Paperclip,
  Upload,
  Wallet,
} from 'lucide-react'

import type { PedidoExtras } from '@/domain/galleries'
import { Button } from '@/shared/components/ui/Button'
import { UploadProgress } from '@/shared/components/ui/UploadProgress'
import { mensagemDeErro } from '@/shared/api/errors'
import { copiarTexto } from '@/shared/lib/clipboard'
import { formatBRL } from '@/shared/lib/currency'
import { useToastStore } from '@/shared/store/toastStore'
import type { UploadProgress as UploadProgressValue } from '@/shared/upload/types'
import { PROOF_ACCEPT, validateProofFile } from '@/features/contracts/lib/proofFile'
import { enviarComprovanteExtras } from '@/features/galleries/api/galeriaUploadApi'

interface ExtrasPaymentCardProps {
  token: string
  extras: PedidoExtras
  titulo?: string
  onChange: (extras: PedidoExtras) => void
}

function formatDateTime(value?: string): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function ExtrasPaymentCard({ token, extras, titulo, onChange }: ExtrasPaymentCardProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const addToast = useToastStore((state) => state.addToast)
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState<UploadProgressValue>()
  const [erro, setErro] = useState('')

  const pendente = extras.status === 'pendente'

  const selecionar = (selecionado: File | null) => {
    if (!selecionado) return
    const problema = validateProofFile(selecionado)
    if (problema) {
      setErro(`${selecionado.name}: ${problema}`)
      return
    }
    setErro('')
    setFile(selecionado)
  }

  const copiarPix = async () => {
    if (!extras.chavePix) return
    const copiado = await copiarTexto(extras.chavePix)
    addToast(
      copiado
        ? 'Chave Pix copiada.'
        : 'Não foi possível copiar a chave Pix.',
    )
  }

  const enviar = async () => {
    if (!file) return
    setUploading(true)
    setErro('')
    setProgress(undefined)
    try {
      const atualizado = await enviarComprovanteExtras(token, file, {
        onProgress: setProgress,
      })
      onChange(atualizado)
      setFile(null)
      if (inputRef.current) inputRef.current.value = ''
      addToast('Comprovante dos extras enviado.')
    } catch (error) {
      setErro(mensagemDeErro(error))
    } finally {
      setUploading(false)
      setProgress(undefined)
    }
  }

  return (
    <section className="mt-4 rounded-[1.25rem] border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] p-4 text-left shadow-[0_24px_60px_-45px_rgba(60,42,25,0.5)] backdrop-blur">
      <div className="flex items-start gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[var(--gallery-accent-faint)] text-[var(--gallery-ink)]">
          <Wallet className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-[var(--gallery-ink)]">
            {titulo ?? 'Pagamento dos extras'}
          </h2>
          <p className="mt-1 text-xs tabular-nums text-[var(--gallery-muted)]">
            {extras.quantidadeFotos} foto(s) extra(s) ·{' '}
            {formatBRL(extras.valorTotal)}
          </p>
          {extras.detalhamento && extras.detalhamento.length > 0 ? (
            <p className="mt-1 text-[10px] leading-relaxed tabular-nums text-[var(--gallery-muted)]">
              {extras.detalhamento
                .map(
                  (faixa) =>
                    `${faixa.quantidade} × ${formatBRL(faixa.valorUnitario)} = ${formatBRL(faixa.subtotal)}`,
                )
                .join(' · ')}
            </p>
          ) : null}
        </div>
      </div>

      {pendente ? (
        <>
          {extras.chavePix ? (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--gallery-line)] bg-[var(--gallery-surface)] px-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[9px] uppercase tracking-[0.2em] text-[var(--gallery-subtle)]">
                  Pix
                </p>
                <p className="truncate text-xs font-medium text-[var(--gallery-ink)]">
                  {extras.chavePix}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void copiarPix()}
                aria-label="Copiar chave Pix"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface)] px-3 text-[11px] font-medium text-[var(--gallery-ink)] transition-[scale,background-color] duration-150 ease-out-strong hover:bg-[var(--gallery-canvas)] active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gallery-accent)]"
              >
                <Copy className="size-3.5" />
                Copiar
              </button>
            </div>
          ) : (
            <p className="mt-2 rounded-lg bg-[#FFF4E2] px-2.5 py-2 text-[11px] text-[#8A5A18]">
              Chave Pix dos extras não configurada. Fale com o estúdio.
            </p>
          )}

          {extras.instrucoesPagamento ? (
            <p className="mt-2 text-[10px] leading-relaxed text-[var(--gallery-muted)]">
              {extras.instrucoesPagamento}
            </p>
          ) : null}

          {extras.comprovanteEnviadoEm ? (
            <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="flex items-center gap-1.5 text-[11px] text-emerald-800">
                <CheckCircle2 className="size-3.5" />
                Comprovante enviado em {formatDateTime(extras.comprovanteEnviadoEm)}
              </p>
              {extras.comprovanteNome ? (
                <p className="mt-1 flex items-center gap-1.5 text-[10px] text-[var(--gallery-muted)]">
                  <Paperclip className="size-3" />
                  {extras.comprovanteNome}
                </p>
              ) : null}
              <p className="mt-1 text-[10px] text-[var(--gallery-muted)]">
                Aguardando confirmação do estúdio. Você pode substituir o comprovante se precisar.
              </p>
            </div>
          ) : null}

          <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--gallery-subtle)]">
            Comprovante do Pix
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[var(--gallery-muted)]">
            Depois de pagar, anexe o comprovante aqui.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept={PROOF_ACCEPT}
            className="sr-only"
            onChange={(event) => selecionar(event.target.files?.[0] ?? null)}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="mt-3 w-full rounded-xl border border-dashed border-[var(--gallery-line-strong)] bg-[var(--gallery-canvas)]/60 px-3 py-4 text-center transition-[border-color,background-color] duration-150 ease-out-strong hover:border-[var(--gallery-accent)] hover:bg-[var(--gallery-accent-faint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gallery-accent)] disabled:opacity-60"
          >
            <Upload className="mx-auto size-5 text-[var(--gallery-muted)]" />
            <span className="mt-1 block text-[11px] font-medium text-[var(--gallery-ink)]">
              {extras.comprovanteEnviadoEm
                ? 'Substituir comprovante'
                : 'Anexar comprovante Pix'}
            </span>
            <span className="block text-[10px] text-[var(--gallery-muted)]">
              PDF, JPEG, PNG ou WebP até 10 MB
            </span>
          </button>

          {file ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-[var(--gallery-muted)]">
              <Paperclip className="size-3" />
              {file.name}
            </p>
          ) : null}

          {progress ? <UploadProgress progress={progress} /> : null}

          {erro ? (
            <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">
              {erro}
            </p>
          ) : null}

          <Button
            className="mt-3 bg-[#2B241D] transition-[scale,background-color] duration-150 ease-out-strong hover:bg-[#40352B] active:scale-[0.98] active:bg-[#1F1914]"
            fullWidth
            disabled={!file || uploading}
            onClick={() => void enviar()}
          >
            <CheckCircle2 className="size-4" />
            {uploading ? 'Enviando…' : 'Enviar comprovante'}
          </Button>
        </>
      ) : null}

      {extras.status === 'pago' ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] text-emerald-700">
          Pagamento confirmado pelo estúdio.
        </p>
      ) : null}

      {extras.status === 'isento' ? (
        <p className="mt-3 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
          Extras isentos pelo estúdio.
        </p>
      ) : null}

      {extras.status === 'cancelado' ? (
        <p className="mt-3 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-600">
          Pedido de extras cancelado.
        </p>
      ) : null}
    </section>
  )
}
