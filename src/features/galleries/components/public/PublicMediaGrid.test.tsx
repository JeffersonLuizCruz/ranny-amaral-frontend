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

  it('não aplica overlay de marca em foto final', () => {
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
})
