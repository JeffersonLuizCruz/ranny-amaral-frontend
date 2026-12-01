import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import type { MidiaGaleria } from '@/domain/galleries'
import { PublicMediaGrid } from '@/features/galleries/components/public/PublicMediaGrid'

const midia = {
  id: 'm1',
  tipo: 'foto',
  nomeArquivo: 'foto.jpg',
  mimeType: 'image/jpeg',
  tamanho: 100,
  status: 'original',
  finalidade: 'edicao',
  numero: 1,
  uploadedAt: '2026-01-01T00:00:00.000Z',
  thumbUrl: 'https://storage/thumb.jpg',
  previaMarcada: true,
  processamentoStatus: 'disponivel',
} as MidiaGaleria

describe('PublicMediaGrid', () => {
  it('bloqueia clique direito e arrastar da imagem', () => {
    render(<PublicMediaGrid midias={[midia]} onToggle={vi.fn()} />)

    const imagem = screen.getByAltText('foto.jpg')
    expect(imagem).toHaveAttribute('draggable', 'false')

    const contexto = createEvent.contextMenu(imagem)
    fireEvent(imagem, contexto)
    expect(contexto.defaultPrevented).toBe(true)

    const arrastar = createEvent.dragStart(imagem)
    fireEvent(imagem, arrastar)
    expect(arrastar.defaultPrevented).toBe(true)
  })

  it('não aplica overlay de marca em foto final editada', () => {
    const final = {
      ...midia,
      previaMarcada: false,
      editadaDisponivel: true,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[final]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.queryByText('Estúdio Teste')).not.toBeInTheDocument()
  })

  it('aplica overlay de marca em foto pronta ainda não liberada', () => {
    const pronta = {
      ...midia,
      finalidade: 'pronta',
      previaMarcada: false,
      editadaDisponivel: false,
      disponivelParaDownload: false,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[pronta]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.getByText('Estúdio Teste')).toBeInTheDocument()
  })

  it('não aplica overlay de marca em foto pronta já marcada pelo backend', () => {
    const pronta = {
      ...midia,
      finalidade: 'pronta',
      previaMarcada: true,
      editadaDisponivel: false,
      disponivelParaDownload: true,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[pronta]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.queryByText('Estúdio Teste')).not.toBeInTheDocument()
  })

  it('não aplica overlay de marca em foto pronta liberada', () => {
    const pronta = {
      ...midia,
      finalidade: 'pronta',
      previaMarcada: false,
      editadaDisponivel: false,
      disponivelParaDownload: true,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[pronta]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.queryByText('Estúdio Teste')).not.toBeInTheDocument()
  })

  it('aplica overlay de marca em foto ainda em edição', () => {
    const emEdicao = {
      ...midia,
      previaMarcada: false,
      editadaDisponivel: false,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[emEdicao]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.getByText('Estúdio Teste')).toBeInTheDocument()
  })

  it('não aplica overlay de marca em vídeo', () => {
    const video = {
      ...midia,
      tipo: 'video',
      previaMarcada: false,
    } as MidiaGaleria

    render(
      <PublicMediaGrid
        midias={[video]}
        watermark
        watermarkText="Estúdio Teste"
      />,
    )

    expect(screen.queryByText('Estúdio Teste')).not.toBeInTheDocument()
  })

  it('reflete a seleção no aria-pressed do card', () => {
    const { rerender } = render(
      <PublicMediaGrid
        midias={[midia]}
        selectedIds={new Set()}
        onToggle={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Selecionar foto 001' }),
    ).toHaveAttribute('aria-pressed', 'false')

    rerender(
      <PublicMediaGrid
        midias={[midia]}
        selectedIds={new Set(['m1'])}
        onToggle={vi.fn()}
      />,
    )

    expect(
      screen.getByRole('button', { name: 'Remover foto 001' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })
})
