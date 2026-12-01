import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { PublicGalleryShell } from '@/features/galleries/components/public/PublicGalleryShell'

describe('PublicGalleryShell', () => {
  it('exibe aviso de proteção e bloqueia indexação', () => {
    render(
      <PublicGalleryShell studioName="Estúdio Teste">
        <p>Conteúdo</p>
      </PublicGalleryShell>,
    )

    expect(
      screen.getByText(/Imagens protegidas por direitos autorais/),
    ).toBeInTheDocument()
    expect(
      document.head
        .querySelector('meta[name="robots"]')
        ?.getAttribute('content'),
    ).toBe('noindex, nofollow, noarchive')
  })

  it('mostra a fase atual no header', () => {
    render(
      <PublicGalleryShell studioName="Estúdio Teste" phase="selecao">
        <p>Conteúdo</p>
      </PublicGalleryShell>,
    )

    expect(screen.getByText('Seleção aberta')).toBeInTheDocument()
    expect(screen.getByText('Área do cliente')).toBeInTheDocument()
  })

  it('renderiza a barra inferior fora do main', () => {
    render(
      <PublicGalleryShell
        studioName="Estúdio Teste"
        bottomBar={<div data-testid="barra-inferior">Barra</div>}
      >
        <p>Conteúdo</p>
      </PublicGalleryShell>,
    )

    const barra = screen.getByTestId('barra-inferior')
    expect(barra.closest('main')).toBeNull()
    expect(barra.previousElementSibling?.tagName).toBe('FOOTER')
  })
})
