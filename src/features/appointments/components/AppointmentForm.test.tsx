import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { PacoteFotografico } from '@/domain/types'
import { useStudioStore } from '@/features/contracts/store/studioStore'
import { AppointmentForm } from '@/features/appointments/components/AppointmentForm'
import { usePackageStore } from '@/features/packages/store/packageStore'

const pacote: PacoteFotografico = {
  id: 'p1',
  nome: 'Pacote Teste',
  duracaoMinutos: 60,
  valor: 1000,
  descricao: 'Pacote de teste',
  corHex: '#7C3AED',
  itensInclusos: ['20 fotos'],
  ativo: true,
  quantidadeFotosInclusas: 20,
  quantidadeVideosInclusos: 0,
  valorFotoExtra: 50,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

describe('AppointmentForm', () => {
  beforeEach(() => {
    usePackageStore.setState({ pacotes: [pacote] })
    useStudioStore.setState({
      estudio: {
        nome: 'Estúdio Teste',
        percentualEntradaPadrao: 30,
        prazoPagamentoDias: 3,
      },
    })
  })

  it('envia apenas uma vez em clique duplo durante a criacao', async () => {
    let resolver: (() => void) | undefined
    const emAndamento = new Promise<void>((resolve) => {
      resolver = resolve
    })
    const onSubmit = vi.fn(() => emAndamento)

    render(
      <MemoryRouter>
        <AppointmentForm
          defaultDate="2026-12-12"
          defaultStartTime="11:00"
          onSubmit={onSubmit}
          onCancel={() => undefined}
        />
      </MemoryRouter>,
    )

    await userEvent.click(screen.getByRole('button', { name: /Pacote Teste/i }))
    await userEvent.type(screen.getByLabelText('Local do ensaio'), 'Estúdio Teste')

    const botao = screen.getByRole('button', { name: /Criar ensaio/i })
    fireEvent.click(botao)
    fireEvent.click(botao)

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    expect(screen.getByRole('button', { name: /Enviando/i })).toBeDisabled()

    await act(async () => {
      resolver?.()
    })

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /Criar ensaio/i })).not.toBeDisabled(),
    )
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})
