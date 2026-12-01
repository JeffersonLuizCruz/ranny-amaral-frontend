import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Images,
  Paperclip,
  RefreshCw,
  Sparkles,
} from 'lucide-react'
import { useParams } from 'react-router-dom'

import type {
  FaseGaleriaPublica,
  MidiaGaleria,
  PedidoExtras,
  ResumoExtras,
} from '@/domain/galleries'
import { Button } from '@/shared/components/ui/Button'
import { formatBRL } from '@/shared/lib/currency'
import { mensagemDeErro } from '@/shared/api/errors'
import { cn } from '@/shared/lib/cn'
import { ExtrasPaymentCard } from '@/features/galleries/components/public/ExtrasPaymentCard'
import { PublicConfirmDialog } from '@/features/galleries/components/public/PublicConfirmDialog'
import { PublicGalleryPhaseTimeline } from '@/features/galleries/components/public/PublicGalleryPhaseTimeline'
import { PublicGallerySectionHeader } from '@/features/galleries/components/public/PublicGallerySectionHeader'
import { PublicGalleryShell } from '@/features/galleries/components/public/PublicGalleryShell'
import { PublicMediaGrid } from '@/features/galleries/components/public/PublicMediaGrid'
import { PublicPhotoViewer } from '@/features/galleries/components/public/PublicPhotoViewer'
import { PublicSelectionBar } from '@/features/galleries/components/public/PublicSelectionBar'
import {
  galleryCard,
  galleryChip,
  galleryDisplay,
  galleryLabel,
} from '@/features/galleries/components/public/publicGalleryTheme'
import { calcularValorExtras } from '@/features/galleries/lib/selection'
import {
  baixarMidiaPublica,
  consultarGaleriaPublica,
  enviarSelecaoPublica,
  urlZipPublico,
  validarZipPublico,
} from '@/features/galleries/api/galeriasApi'

interface PublicData {
  galeria: Awaited<ReturnType<typeof consultarGaleriaPublica>>['galeria']
  midias: MidiaGaleria[]
  selecao?: Awaited<ReturnType<typeof consultarGaleriaPublica>>['selecao']
  extras?: PedidoExtras
  resumoExtras?: ResumoExtras
  midiasEntregues?: string[]
  estudioNome: string
  pacoteNome?: string
  token: string
  fase: FaseGaleriaPublica
  fotosSelecionadas: number
  fotosLiberadas: number
  videosSelecionados: number
  videosLiberados: number
}

type ViewerState = { tipo: 'foto' | 'video'; index: number }

function ordenarPorNumero(midias: MidiaGaleria[]): MidiaGaleria[] {
  return [...midias].sort((a, b) => a.numero - b.numero)
}

export function PublicSelectionPage() {
  const { token = '' } = useParams()
  const [data, setData] = useState<PublicData | null>(null)
  const [loading, setLoading] = useState(true)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [fotoIds, setFotoIds] = useState<Set<string>>(new Set())
  const [videoIds, setVideoIds] = useState<Set<string>>(new Set())
  const [atualizando, setAtualizando] = useState(false)
  const [baixandoZip, setBaixandoZip] = useState(false)
  const [confirmarOpen, setConfirmarOpen] = useState(false)
  const [viewer, setViewer] = useState<ViewerState | null>(null)
  const [focarPagamento, setFocarPagamento] = useState(false)
  const [destacarPagamento, setDestacarPagamento] = useState(false)
  const pagamentoExtrasRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!focarPagamento) return
    if (data?.extras?.status !== 'pendente') return
    const alvo = pagamentoExtrasRef.current
    if (!alvo) return

    alvo.scrollIntoView({ behavior: 'smooth', block: 'start' })
    alvo.focus({ preventScroll: true })
    setFocarPagamento(false)
    setDestacarPagamento(true)
  }, [focarPagamento, data?.extras?.status])

  useEffect(() => {
    if (!destacarPagamento) return
    const timer = window.setTimeout(() => setDestacarPagamento(false), 2400)
    return () => window.clearTimeout(timer)
  }, [destacarPagamento])

  useEffect(() => {
    let ativo = true
    consultarGaleriaPublica(token)
      .then((resultado) => {
        if (!ativo) return
        setData({ ...resultado, token })
        setFotoIds(new Set(resultado.selecao?.fotoIds ?? []))
        setVideoIds(new Set(resultado.selecao?.videoIds ?? []))
      })
      .catch((error) => {
        if (ativo) setErro(mensagemDeErro(error))
      })
      .finally(() => {
        if (ativo) setLoading(false)
      })
    return () => {
      ativo = false
    }
  }, [token])

  const fotos = useMemo(
    () =>
      ordenarPorNumero(
        (data?.midias ?? []).filter(
          (midia) =>
            midia.tipo === 'foto' && midia.processamentoStatus === 'disponivel',
        ),
      ),
    [data],
  )
  const videos = useMemo(
    () =>
      ordenarPorNumero(
        (data?.midias ?? []).filter(
          (midia) =>
            midia.tipo === 'video' && midia.processamentoStatus === 'disponivel',
        ),
      ),
    [data],
  )
  const fotosParaEdicao = fotos.filter((midia) => midia.finalidade !== 'pronta')
  const fotosProntas = fotos.filter((midia) => midia.finalidade === 'pronta')
  const entregues = useMemo(
    () => new Set(data?.midiasEntregues ?? []),
    [data?.midiasEntregues],
  )
  const fotosInclusas = data?.galeria.fotosInclusas ?? 0
  const cotasEntregaDefinidas =
    data?.galeria.cotasEntregaDefinidas ?? false
  const fotosProntasInclusas = cotasEntregaDefinidas
    ? (data?.galeria.fotosProntasInclusas ?? 0)
    : 0
  const fotosSelecionaveis = cotasEntregaDefinidas
    ? (data?.galeria.fotosSelecionaveis ??
      Math.max(0, fotosInclusas - fotosProntasInclusas))
    : fotosInclusas
  const videosInclusos = data?.galeria.videosInclusos ?? 0
  const selecionadasEdicao = fotosParaEdicao.filter((midia) =>
    fotoIds.has(midia.id),
  ).length
  const selecionadasProntas = fotosProntas.filter((midia) =>
    fotoIds.has(midia.id),
  ).length
  const extrasEdicao = Math.max(0, selecionadasEdicao - fotosSelecionaveis)
  const extrasProntas = Math.max(0, selecionadasProntas - fotosProntasInclusas)
  const extras = cotasEntregaDefinidas
    ? extrasEdicao + extrasProntas
    : Math.max(0, fotoIds.size - fotosInclusas)
  const { valorTotal: valorExtras } = calcularValorExtras(
    data?.galeria.valorFotoExtra ?? 0,
    data?.galeria.faixasFotoExtra,
    extras,
  )
  const quantidadeCoberta = data?.resumoExtras?.quantidadeCoberta ?? 0
  const valorCoberto = data?.resumoExtras?.valorCoberto ?? 0
  const novosExtras = Math.max(0, extras - quantidadeCoberta)
  const novoValor = Math.max(
    0,
    Math.round((valorExtras - valorCoberto) * 100) / 100,
  )
  const extrasAbaixoDoCoberto = extras < quantidadeCoberta
  const podeEnviar = cotasEntregaDefinidas
    ? selecionadasEdicao >= fotosSelecionaveis &&
      selecionadasProntas >= fotosProntasInclusas &&
      videoIds.size <= videosInclusos &&
      !extrasAbaixoDoCoberto
    : fotoIds.size >= fotosInclusas &&
      videoIds.size <= videosInclusos &&
      !extrasAbaixoDoCoberto
  // Uma seleção reaberta continua disponível para edição; só bloqueia quando
  // o cliente já enviou a seleção atual.
  const selecaoEnviada = data?.selecao?.status === 'enviada'
  const podeSelecionar = data?.galeria.status === 'em_selecao' && !selecaoEnviada
  const viewerMidias = viewer?.tipo === 'video' ? videos : fotos

  const faltamFotos = Math.max(0, fotosInclusas - fotoIds.size)
  const progressoSelecao =
    fotosInclusas > 0
      ? Math.min(100, Math.round((fotoIds.size / fotosInclusas) * 100))
      : 0
  const motivoEnvio = podeEnviar
    ? undefined
    : cotasEntregaDefinidas && selecionadasEdicao < fotosSelecionaveis
      ? `Faltam ${fotosSelecionaveis - selecionadasEdicao} foto(s) para edição`
      : cotasEntregaDefinidas && selecionadasProntas < fotosProntasInclusas
        ? `Faltam ${fotosProntasInclusas - selecionadasProntas} foto(s) já editadas`
        : !cotasEntregaDefinidas && fotoIds.size < fotosInclusas
          ? `Faltam ${fotosInclusas - fotoIds.size} foto(s) do pacote`
          : videoIds.size > videosInclusos
            ? `Remova ${videoIds.size - videosInclusos} vídeo(s) para continuar`
            : extrasAbaixoDoCoberto
              ? 'Sua seleção está abaixo dos extras já pagos'
              : undefined

  const toggle = (set: Set<string>, id: string): Set<string> => {
    // Fotos e vídeos já entregues permanecem obrigatórios: o cliente só pode
    // acrescentar novas mídias, nunca trocar as que já baixou.
    if (entregues.has(id)) return set
    const proximo = new Set(set)
    if (proximo.has(id)) proximo.delete(id)
    else proximo.add(id)
    return proximo
  }

  const abrirMidia = (midia: MidiaGaleria) => {
    const lista = midia.tipo === 'video' ? videos : fotos
    const index = lista.findIndex((item) => item.id === midia.id)
    if (index >= 0) setViewer({ tipo: midia.tipo, index })
  }

  const validarSelecao = (): boolean => {
    setErro('')
    if (!cotasEntregaDefinidas) {
      if (fotoIds.size < fotosInclusas) {
        setErro(`Selecione todas as ${fotosInclusas} fotos inclusas.`)
        return false
      }
    } else {
      if (selecionadasEdicao < fotosSelecionaveis) {
        setErro(
          `Selecione as ${fotosSelecionaveis} fotos para edição inclusas no pacote.`,
        )
        return false
      }
      if (selecionadasProntas < fotosProntasInclusas) {
        setErro(
          `Selecione as ${fotosProntasInclusas} fotos já editadas inclusas no pacote.`,
        )
        return false
      }
    }
    if (videoIds.size > videosInclusos) {
      setErro(`Selecione no máximo ${videosInclusos} vídeo(s).`)
      return false
    }
    if (extrasAbaixoDoCoberto) {
      setErro(
        `Sua seleção tem ${extras} extra(s), abaixo dos ${quantidadeCoberta} já cobertos. ` +
          'Recoloque as fotos ou fale com o estúdio.',
      )
      return false
    }
    return true
  }

  const abrirConfirmacao = () => {
    if (validarSelecao()) setConfirmarOpen(true)
  }

  const irParaPagamentoExtras = () => {
    const alvo = pagamentoExtrasRef.current
    if (!alvo) return
    alvo.scrollIntoView({ behavior: 'smooth', block: 'start' })
    alvo.focus({ preventScroll: true })
  }

  const enviar = async () => {
    setConfirmarOpen(false)
    setEnviando(true)
    try {
      const selecao = await enviarSelecaoPublica(token, [...fotoIds], [...videoIds])
      setData((atual) => (atual ? { ...atual, selecao } : atual))

      // A resposta da seleção não traz o pedido de extras. Recarrega a galeria
      // pública para exibir a chave Pix e o upload do comprovante na hora.
      try {
        const atualizado = await consultarGaleriaPublica(token)
        setData({ ...atualizado, token })
        if (atualizado.extras?.status === 'pendente') {
          // Leva o cliente direto ao cartão Pix após enviar uma seleção com extras.
          setFocarPagamento(true)
        }
      } catch {
        setErro(
          'Seleção enviada, mas não foi possível carregar o pagamento dos extras. ' +
            'Toque em Atualizar para tentar novamente.',
        )
      }
    } catch (error) {
      setErro(mensagemDeErro(error))
    } finally {
      setEnviando(false)
    }
  }

  const recarregar = async () => {
    setAtualizando(true)
    setErro('')
    try {
      const resultado = await consultarGaleriaPublica(token)
      setData({ ...resultado, token })
      setFotoIds(new Set(resultado.selecao?.fotoIds ?? []))
      setVideoIds(new Set(resultado.selecao?.videoIds ?? []))
    } catch (error) {
      setErro(mensagemDeErro(error))
    } finally {
      setAtualizando(false)
    }
  }

  const baixarMidia = async (midia: MidiaGaleria) => {
    setErro('')
    try {
      const { url } = await baixarMidiaPublica(token, midia.id)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = midia.nomeArquivo
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    } catch (error) {
      setErro(mensagemDeErro(error))
    }
  }

  const baixarZip = async () => {
    setErro('')
    setBaixandoZip(true)
    try {
      await validarZipPublico(token, 'auto')
      const anchor = document.createElement('a')
      anchor.href = urlZipPublico(token, 'auto')
      anchor.download = 'galeria-disponiveis.zip'
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
    } catch (error) {
      setErro(mensagemDeErro(error))
    } finally {
      setBaixandoZip(false)
    }
  }

  if (loading) {
    return (
      <PublicGalleryShell>
        <div aria-busy="true" className="space-y-6 pt-4">
          <div className="gallery-shimmer h-3 w-32 rounded-full" />
          <div className="gallery-shimmer h-16 w-3/4 rounded-2xl" />
          <div className="gallery-shimmer h-4 w-1/2 rounded-full" />
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={index}
                className="gallery-shimmer aspect-[4/5] rounded-[1.1rem]"
              />
            ))}
          </div>
        </div>
        <span className="sr-only">Carregando seleção…</span>
      </PublicGalleryShell>
    )
  }

  if (!data) {
    return (
      <PublicGalleryShell>
        <StatusCard
          title="Não foi possível abrir a seleção"
          description={erro || 'Link inválido ou expirado.'}
        />
      </PublicGalleryShell>
    )
  }

  if (data.selecao && selecaoEnviada) {
    const disponiveis = ordenarPorNumero(
      data.midias.filter((midia) => midia.disponivelParaDownload),
    )
    const emLiberacao = ordenarPorNumero(
      data.midias.filter((midia) => !midia.disponivelParaDownload),
    )
    const total = data.fotosSelecionadas + videos.length
    const liberadas = data.fotosLiberadas + data.videosLiberados
    const percentual = total > 0 ? Math.round((liberadas / total) * 100) : 0
    const aguardandoPagamento = data.fase === 'aguardando_pagamento'
    // O ZIP continua sendo o pacote das fotos da selecao; videos baixam
    // individualmente e ficam de fora enquanto houver extras pendentes.
    const podeBaixarZip =
      !aguardandoPagamento && disponiveis.some((midia) => midia.tipo === 'foto')

    return (
      <PublicGalleryShell
        studioName={data.estudioNome}
        accent={data.galeria.pacoteCorHex}
        phase={data.fase}
      >
        <section className="pb-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <p className={galleryLabel}>Sua galeria</p>
              <h1
                className={cn(
                  'mt-3 text-balance text-4xl leading-[1.05] sm:text-6xl',
                  galleryDisplay,
                )}
              >
                {data.galeria.clienteNome ?? 'Sua galeria'}
              </h1>
              <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-[var(--gallery-muted)]">
                {data.pacoteNome ?? 'Pacote'} · {liberadas} de {total} mídias
                liberadas · protocolo{' '}
                <span className="tabular-nums">{data.selecao.protocolo}</span>
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => void recarregar()}
              disabled={atualizando}
              className="border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] transition-[scale,background-color] duration-150 ease-out-strong active:scale-[0.98]"
            >
              <RefreshCw
                className={`size-4 ${atualizando ? 'animate-spin' : ''}`}
              />
              {atualizando ? 'Atualizando…' : 'Atualizar'}
            </Button>
          </div>
          <PublicGalleryPhaseTimeline fase={data.fase} className="mt-7" />
        </section>

        {data.extras?.status === 'pendente' ? (
          <section className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E8D2A8] bg-[#FFF7E8]/80 p-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#8A5A18]">
                Pagamento dos extras pendente
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-[#8A5A18]/85">
                Pague o Pix e anexe o comprovante para liberar as fotos.
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={irParaPagamentoExtras}
              className="border-[#E8D2A8] bg-[#FFFDF9] text-[#8A5A18] transition-[scale,background-color] duration-150 ease-out-strong hover:bg-[#FFF4E2] active:scale-[0.98]"
            >
              <Paperclip className="size-4" />
              Ir para o comprovante
            </Button>
          </section>
        ) : null}

        {erro ? <ErrorAlert mensagem={erro} /> : null}

        <section className={cn('p-5 sm:p-6', galleryCard)}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className={galleryLabel}>Acompanhe em tempo real</p>
              <h2 className="mt-1 font-display text-xl text-[var(--gallery-ink)]">
                Progresso da liberação
              </h2>
            </div>
            <div className="flex items-baseline gap-2 tabular-nums">
              <span className="font-display text-3xl text-[var(--gallery-ink)]">
                {percentual}%
              </span>
              <span className="text-xs text-[var(--gallery-muted)]">
                {liberadas}/{total}
              </span>
            </div>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-[var(--gallery-line)]/70">
            <div
              className="h-full rounded-full bg-[var(--gallery-accent)] transition-[width] duration-500 ease-out-strong"
              style={{ width: `${percentual}%` }}
            />
          </div>
          <p className="mt-3 max-w-[65ch] text-[11px] leading-relaxed text-[var(--gallery-muted)]">
            {aguardandoPagamento
              ? 'As fotos já prontas serão liberadas assim que o pagamento dos extras for confirmado.'
              : emLiberacao.length > 0
                ? 'Você será avisado quando cada mídia ficar pronta. Não é necessário fazer nada.'
                : 'Tudo liberado. Bom proveito!'}
          </p>
        </section>

        {data.resumoExtras &&
        (data.resumoExtras.quantidadeTotal > 0 ||
          data.resumoExtras.quantidadePendente > 0) ? (
          <section
            className={cn(
              'mt-4 p-4 text-[11px] leading-relaxed text-[var(--gallery-muted)]',
              galleryCard,
            )}
          >
            <p>
              Total na seleção:{' '}
              <strong className="tabular-nums text-[var(--gallery-ink)]">
                {data.resumoExtras.quantidadeTotal} extra(s) ·{' '}
                {formatBRL(data.resumoExtras.valorTotal)}
              </strong>
            </p>
            {data.resumoExtras.quantidadeCoberta > 0 ? (
              <p className="mt-0.5 tabular-nums">
                Já coberto: {data.resumoExtras.quantidadeCoberta} extra(s) ·{' '}
                {formatBRL(data.resumoExtras.valorCoberto)}
              </p>
            ) : null}
            {data.resumoExtras.quantidadePendente > 0 ? (
              <p className="mt-0.5 font-semibold tabular-nums text-[#8A5A18]">
                A pagar agora: {data.resumoExtras.quantidadePendente} extra(s) ·{' '}
                {formatBRL(data.resumoExtras.valorPendente)}
              </p>
            ) : null}
          </section>
        ) : null}

        {data.extras && data.extras.status === 'pendente' ? (
          <div
            id="pagamento-extras"
            ref={pagamentoExtrasRef}
            tabIndex={-1}
            role="region"
            aria-label="Pagamento dos extras e envio do comprovante Pix"
            className={cn(
              'mt-4 scroll-mt-28 rounded-[1.25rem] transition-shadow duration-500 focus:outline-none',
              destacarPagamento &&
                'ring-2 ring-[var(--gallery-accent)] ring-offset-2 ring-offset-[var(--gallery-canvas)]',
            )}
          >
            <ExtrasPaymentCard
              token={data.token}
              extras={data.extras}
              titulo={
                data.resumoExtras && data.resumoExtras.quantidadeCoberta > 0
                  ? 'Extras adicionais'
                  : undefined
              }
              onChange={(extrasAtualizados) =>
                setData((atual) =>
                  atual ? { ...atual, extras: extrasAtualizados } : atual,
                )
              }
            />
          </div>
        ) : null}

        {disponiveis.length > 0 ? (
          <section className="mt-10">
            <PublicGallerySectionHeader
              eyebrow="Prontas para você"
              title={`Disponíveis para baixar (${disponiveis.length})`}
              icon={<CheckCircle2 className="size-5 text-[#5F7A5B]" />}
              description="Baixe cada mídia individualmente; o ZIP reúne as fotos liberadas."
              action={
                podeBaixarZip ? (
                  <Button
                    onClick={() => void baixarZip()}
                    disabled={baixandoZip}
                    className="bg-[#2B241D] transition-[scale,background-color] duration-150 ease-out-strong hover:bg-[#40352B] active:scale-[0.98] active:bg-[#1F1914]"
                  >
                    <Download className="size-4" />
                    {baixandoZip ? 'Preparando…' : 'Baixar fotos (.zip)'}
                  </Button>
                ) : undefined
              }
            />
            <div className="mt-5">
              <PublicMediaGrid
                midias={disponiveis}
                onDownload={(midia) => void baixarMidia(midia)}
                onZoom={abrirMidia}
                watermark
                watermarkText={data.estudioNome}
                numerarFotos
              />
            </div>
          </section>
        ) : null}

        {emLiberacao.length > 0 ? (
          <section className="mt-10">
            <PublicGallerySectionHeader
              eyebrow="Quase lá"
              title={`Em liberação (${emLiberacao.length})`}
              icon={<Clock className="size-5 text-[#B07A2A]" />}
              description="Estas mídias ainda estão sendo preparadas. Avisaremos quando estiverem prontas."
            />
            <div className="mt-5">
              <PublicMediaGrid
                midias={emLiberacao}
                onZoom={abrirMidia}
                watermark
                watermarkText={data.estudioNome}
                numerarFotos
              />
            </div>
          </section>
        ) : null}

        {viewer && viewerMidias[viewer.index] ? (
          <PublicPhotoViewer
            midias={viewerMidias}
            initialIndex={viewer.index}
            onClose={() => setViewer(null)}
            watermark
            watermarkText={data.estudioNome}
          />
        ) : null}
      </PublicGalleryShell>
    )
  }

  if (!podeSelecionar) {
    return (
      <PublicGalleryShell
        studioName={data.estudioNome}
        accent={data.galeria.pacoteCorHex}
        phase={data.fase}
      >
        <StatusCard
          title="Seleção indisponível"
          description="O estúdio ainda não liberou esta galeria para seleção."
        />
      </PublicGalleryShell>
    )
  }

  const barraSelecao = (
    <PublicSelectionBar
      fotosSelecionadas={fotoIds.size}
      fotosInclusas={fotosInclusas}
      fotosEdicaoSelecionadas={selecionadasEdicao}
      fotosSelecionaveis={cotasEntregaDefinidas ? fotosSelecionaveis : undefined}
      fotosProntasSelecionadas={selecionadasProntas}
      fotosProntasInclusas={
        cotasEntregaDefinidas ? fotosProntasInclusas : undefined
      }
      videosSelecionados={videoIds.size}
      videosInclusos={videosInclusos}
      videosDisponiveis={videos.length}
      extras={extras}
      valorExtras={valorExtras}
      podeEnviar={podeEnviar}
      enviando={enviando}
      motivoBloqueio={motivoEnvio}
      onEnviar={abrirConfirmacao}
    />
  )

  return (
    <PublicGalleryShell
      studioName={data.estudioNome}
      accent={data.galeria.pacoteCorHex}
      phase={data.fase}
      bottomBar={barraSelecao}
    >
      <section className="pb-8 pt-2 sm:pb-12">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-medium uppercase tracking-[0.26em] text-[var(--gallery-subtle)]">
          <span>Seleção de fotos</span>
          <span className="h-px w-8 bg-[var(--gallery-line-strong)]" />
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="size-3" />
            escolha com calma
          </span>
        </div>
        <h1
          className={cn(
            'mt-4 max-w-3xl text-balance text-4xl leading-[1.02] sm:text-6xl',
            galleryDisplay,
          )}
        >
          {data.galeria.clienteNome ?? 'Sua galeria'}
        </h1>
        <p className="mt-4 max-w-[58ch] text-sm leading-relaxed text-[var(--gallery-muted)] sm:text-base">
          Estas são as suas fotos. Toque para escolher, amplie para ver cada
          detalhe e envie a seleção quando estiver pronta.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs">
          <span className={galleryChip}>
            <span className="size-2 rounded-full bg-[var(--gallery-accent)]" />
            {data.pacoteNome ?? 'Pacote'}
          </span>
          <span className={galleryChip}>
            {fotosInclusas} {fotosInclusas === 1 ? 'foto' : 'fotos'} inclusas
            {cotasEntregaDefinidas
              ? ` · ${fotosSelecionaveis} para edição + ${fotosProntasInclusas} já editadas`
              : ''}
          </span>
          <span className={galleryChip}>
            <strong className="font-semibold tabular-nums text-[var(--gallery-ink)]">
              {fotoIds.size}
            </strong>{' '}
            {fotoIds.size === 1 ? 'selecionada' : 'selecionadas'}
          </span>
        </div>

        <div className="mt-5 max-w-md rounded-2xl border border-[var(--gallery-line)] bg-[var(--gallery-surface-soft)] p-4 backdrop-blur">
          <div className="flex items-baseline justify-between gap-3">
            <p className={galleryLabel}>Sua cota</p>
            <p className="text-xs font-medium tabular-nums text-[var(--gallery-ink)]">
              {fotoIds.size} de {fotosInclusas}
            </p>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--gallery-line)]/70">
            <div
              className="h-full rounded-full bg-[var(--gallery-accent)] transition-[width] duration-500 ease-out-strong"
              style={{ width: `${progressoSelecao}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[var(--gallery-muted)]">
            {fotosInclusas === 0
              ? 'Este pacote não inclui fotos para seleção.'
              : faltamFotos > 0
                ? `Faltam ${faltamFotos} ${faltamFotos === 1 ? 'foto' : 'fotos'} para completar o pacote.`
                : 'Cota do pacote completa. Você pode adicionar extras se quiser.'}
          </p>
        </div>
      </section>

      {data.resumoExtras && data.resumoExtras.quantidadeCoberta > 0 ? (
        <div className="mb-8 rounded-2xl border border-[#E8D2A8] bg-[#FFF7E8]/80 p-4 text-[11px] leading-relaxed text-[#8A5A18]">
          Você já comprou{' '}
          <strong>
            {data.resumoExtras.quantidadeCoberta} foto(s) extra(s)
          </strong>{' '}
          ({formatBRL(data.resumoExtras.valorCoberto)}). Ao adicionar mais, você
          paga apenas a diferença. As mídias já entregues estão bloqueadas e
          continuam selecionadas.
        </div>
      ) : null}

      <section className="space-y-10">
        <div>
          <PublicGallerySectionHeader
            eyebrow="Sua seleção"
            title={`Fotos (${fotoIds.size} selecionadas)`}
            icon={<Images className="size-5 text-[var(--gallery-accent)]" />}
            action={
              <p className="hidden max-w-sm text-right text-[11px] leading-relaxed text-[var(--gallery-subtle)] sm:block">
                {cotasEntregaDefinidas
                  ? `Cotas separadas: ${fotosSelecionaveis} para edição e ${fotosProntasInclusas} já editadas`
                  : 'As duas listas contam na mesma cota do pacote'}
              </p>
            }
          />

          {fotosParaEdicao.length > 0 ? (
            <div className="mt-6">
              <h3 className="text-base font-semibold text-[var(--gallery-ink)]">
                Para edição ({fotosParaEdicao.length})
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--gallery-muted)]">
                {cotasEntregaDefinidas
                  ? `${selecionadasEdicao}/${fotosSelecionaveis} inclusas${
                      extrasEdicao > 0 ? ` + ${extrasEdicao} extra(s)` : ''
                    } · `
                  : ''}
                Estas fotos ainda serão editadas pelo estúdio após o envio da
                seleção.
              </p>
              <div className="mt-4">
                <PublicMediaGrid
                  midias={fotosParaEdicao}
                  selectedIds={fotoIds}
                  lockedIds={entregues}
                  watermark
                  watermarkText={data.estudioNome}
                  numerarFotos
                  onToggle={(id) =>
                    setFotoIds((atual) => toggle(atual, id))
                  }
                  onZoom={abrirMidia}
                />
              </div>
            </div>
          ) : null}

          {fotosProntas.length > 0 ? (
            <div className="mt-8">
              <h3 className="text-base font-semibold text-[var(--gallery-ink)]">
                Prontas para baixar ({fotosProntas.length})
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--gallery-muted)]">
                {cotasEntregaDefinidas
                  ? `${selecionadasProntas}/${fotosProntasInclusas} inclusas${
                      extrasProntas > 0 ? ` + ${extrasProntas} extra(s)` : ''
                    } · `
                  : ''}
                Estas fotos já estão editadas e ficam disponíveis para download
                após o envio da seleção.
              </p>
              <div className="mt-4">
                <PublicMediaGrid
                  midias={fotosProntas}
                  selectedIds={fotoIds}
                  lockedIds={entregues}
                  watermark
                  watermarkText={data.estudioNome}
                  numerarFotos
                  onToggle={(id) =>
                    setFotoIds((atual) => toggle(atual, id))
                  }
                  onZoom={abrirMidia}
                />
              </div>
            </div>
          ) : null}
        </div>

        {videos.length > 0 ? (
          <div>
            <PublicGallerySectionHeader
              eyebrow="Movimento"
              title={
                videosInclusos > 0
                  ? `Vídeos (${videoIds.size} selecionados)`
                  : 'Vídeos'
              }
              description={
                videosInclusos > 0
                  ? `Opcional — selecione até ${videosInclusos} ${
                      videosInclusos === 1 ? 'vídeo' : 'vídeos'
                    }. O download já está liberado.`
                  : 'Já editado — disponível para download desde já.'
              }
            />
            <div className="mt-5">
              <PublicMediaGrid
                midias={videos}
                selectedIds={videosInclusos > 0 ? videoIds : undefined}
                lockedIds={entregues}
                onToggle={
                  videosInclusos > 0
                    ? (id) => setVideoIds((atual) => toggle(atual, id))
                    : undefined
                }
                onDownload={(midia) => void baixarMidia(midia)}
                onZoom={abrirMidia}
              />
            </div>
          </div>
        ) : null}

        {erro ? <ErrorAlert mensagem={erro} /> : null}
      </section>

      <section
        className={cn(
          'mt-10 p-5 text-xs leading-relaxed text-[var(--gallery-muted)]',
          galleryCard,
        )}
      >
        <p className={galleryLabel}>Resumo da seleção</p>
        <div className="mt-3 space-y-1.5 tabular-nums">
          {cotasEntregaDefinidas ? (
            <p>
              Inclusas:{' '}
              <strong className="text-[var(--gallery-ink)]">
                {selecionadasEdicao}/{fotosSelecionaveis}
              </strong>{' '}
              para edição ·{' '}
              <strong className="text-[var(--gallery-ink)]">
                {selecionadasProntas}/{fotosProntasInclusas}
              </strong>{' '}
              já editadas
            </p>
          ) : (
            <p>
              Inclusas:{' '}
              <strong className="text-[var(--gallery-ink)]">
                {fotoIds.size}/{fotosInclusas}
              </strong>
            </p>
          )}
          <p>
            Extras na seleção: <strong className="text-[var(--gallery-ink)]">{extras}</strong>
            {extras > 0
              ? cotasEntregaDefinidas
                ? ` (${extrasEdicao} de edição + ${extrasProntas} já editadas) · ${formatBRL(valorExtras)}`
                : ` · ${formatBRL(valorExtras)}`
              : ''}
          </p>
          {quantidadeCoberta > 0 ? (
            <>
              <p>
                Já cobertos: {quantidadeCoberta} · {formatBRL(valorCoberto)}
              </p>
              <p
                className={
                  novoValor > 0
                    ? 'font-semibold text-[#8A5A18]'
                    : 'text-[#4C7048]'
                }
              >
                {novoValor > 0
                  ? `Novas agora (a pagar): ${novosExtras} · ${formatBRL(novoValor)}`
                  : 'Nenhuma nova cobrança'}
              </p>
            </>
          ) : extras > 0 ? (
            <p className="font-semibold text-[#8A5A18]">
              A pagar agora: {extras} foto(s) extra(s) · {formatBRL(valorExtras)}
            </p>
          ) : (
            <p className="text-[#4C7048]">Nenhuma foto extra selecionada.</p>
          )}
          {extrasAbaixoDoCoberto ? (
            <p className="font-medium text-red-600">
              Seleção abaixo dos {quantidadeCoberta} extras já cobertos.
              Recoloque as fotos ou fale com o estúdio.
            </p>
          ) : null}
        </div>
      </section>

      <PublicConfirmDialog
        open={confirmarOpen}
        onClose={() => setConfirmarOpen(false)}
        onConfirm={() => void enviar()}
        enviando={enviando}
        fotos={fotoIds.size}
        videos={videoIds.size}
        fotosInclusas={fotosInclusas}
        fotosSelecionaveis={cotasEntregaDefinidas ? fotosSelecionaveis : undefined}
        fotosProntasInclusas={
          cotasEntregaDefinidas ? fotosProntasInclusas : undefined
        }
        videosInclusos={videosInclusos}
        extras={extras}
        valorExtras={valorExtras}
        quantidadeCoberta={quantidadeCoberta}
        valorCoberto={valorCoberto}
        novosExtras={novosExtras}
        novoValor={novoValor}
      />

      {viewer && viewerMidias[viewer.index] ? (
        <PublicPhotoViewer
          midias={viewerMidias}
          initialIndex={viewer.index}
          selectedIds={
            viewer.tipo === 'video'
              ? videosInclusos > 0
                ? videoIds
                : undefined
              : fotoIds
          }
          lockedIds={entregues}
          onToggle={
            viewer.tipo === 'video'
              ? videosInclusos > 0
                ? (id) => setVideoIds((atual) => toggle(atual, id))
                : undefined
              : (id) => setFotoIds((atual) => toggle(atual, id))
          }
          onClose={() => setViewer(null)}
          watermark
          watermarkText={data.estudioNome}
        />
      ) : null}
    </PublicGalleryShell>
  )
}

function ErrorAlert({ mensagem }: { mensagem: string }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50/90 px-3 py-2 text-[11px] font-medium text-red-700"
    >
      {mensagem}
    </p>
  )
}

function StatusCard({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className={cn('mx-auto max-w-lg p-8 text-center', galleryCard)}>
      <span className="mx-auto grid size-14 place-items-center rounded-full border border-[var(--gallery-line)] bg-[var(--gallery-surface)] text-[#B07A2A] shadow-sm">
        <AlertTriangle className="size-6" />
      </span>
      <h1 className="mt-4 font-display text-2xl text-[var(--gallery-ink)]">
        {title}
      </h1>
      <p className="mx-auto mt-2 max-w-[45ch] text-xs leading-relaxed text-[var(--gallery-muted)]">
        {description}
      </p>
    </div>
  )
}
