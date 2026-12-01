import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { PublicSelectionBar } from '@/features/galleries/components/public/PublicSelectionBar'

function renderBar(
  overrides: Partial<Parameters<typeof PublicSelectionBar>[0]> = {},
) {
  const props = {
    fotosSelecionadas: 0,
    fotosInclusas: 2,
    videosSelecionados: 0,
    videosInclusos: 0,
    videosDisponiveis: 0,
    extras: 0,
    valorExtras: 0,
    podeEnviar: false,
    enviando: false,
    motivoBloqueio: 'Faltam 2 fotos do pacote',
    onEnviar: vi.fn(),
    ...overrides,
  }

  render(<PublicSelectionBar {...props} />)
  return props
}

describe('PublicSelectionBar', () => {
  it('explica por que o envio ainda está bloqueado', () => {
    renderBar()

    expect(screen.getByText('Faltam 2 fotos do pacote')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enviar seleção' }),
    ).toBeDisabled()
  })

  it('esconde o motivo quando a seleção está pronta', () => {
    renderBar({
      fotosSelecionadas: 2,
      podeEnviar: true,
      motivoBloqueio: undefined,
    })

    expect(screen.queryByText(/Faltam/)).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Enviar seleção' }),
    ).not.toBeDisabled()
  })
})
