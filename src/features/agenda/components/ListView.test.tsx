import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'

import type {
  AgendamentoEnsaio,
  Cliente,
  PacoteFotografico,
} from '@/domain/types'
import { ListView } from '@/features/agenda/components/ListView'
import { useAgendaStore } from '@/features/agenda/store/agendaStore'
import { useClientStore } from '@/features/clients/store/clientStore'
import { usePackageStore } from '@/features/packages/store/packageStore'

function emDias(dias: number, hora = 10): Date {
  const data = new Date()
  data.setDate(data.getDate() + dias)
  data.setHours(hora, 0, 0, 0)
  return data
}

function ensaio(overrides: Partial<AgendamentoEnsaio> = {}): AgendamentoEnsaio {
  return {
    id: 'a1',
    pacoteId: 'p1',
    dataHoraInicio: emDias(1).toISOString(),
    dataHoraFim: emDias(1, 12).toISOString(),
    local: 'Estúdio',
    status: 'reservado',
    valorAcordado: 1000,
    valorEntrada: 300,
    percentualEntrada: 30,
    saldoRestante: 700,
    pagamentoEntrada: { valor: 300, percentual: 30, status: 'pendente' },
    statusEntrada: 'pendente',
    statusSaldoFinal: 'pendente',
    entradaQuitada: false,
    saldoQuitado: false,
    quitado: false,
    valorRecebido: 0,
    valorPendente: 1000,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  }
}

function mesLabel(date: Date): string {
  const label = new Intl.DateTimeFormat('pt-BR', {
    month: 'long',
    year: 'numeric',
  }).format(date)
  return label.charAt(0).toUpperCase() + label.slice(1)
}

const PACOTE: PacoteFotografico = {
  id: 'p1',
  nome: 'Gestante Standard',
  duracaoMinutos: 60,
  valor: 1000,
  descricao: 'Ensaio de gestante',
  corHex: '#7C3AED',
  itensInclusos: [],
  ativo: true,
  quantidadeFotosInclusas: 10,
  quantidadeVideosInclusos: 0,
  valorFotoExtra: 50,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

const CLIENTE: Cliente = {
  id: 'c1',
  nome: 'Marina Alves',
  whatsapp: '81999999999',
  origem: 'instagram',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe('ListView', () => {
  beforeEach(() => {
    useAgendaStore.setState({
      view: 'list',
      listRange: 'upcoming',
      filters: {
        hiddenStatuses: [],
        hiddenPackageIds: [],
        hiddenPaymentStates: [],
        hiddenEtapasContrato: [],
      },
      drawer: {
        mode: null,
        appointmentId: null,
        defaultDate: null,
        defaultStartTime: null,
        defaultClienteId: null,
      },
    })
    usePackageStore.setState({ pacotes: [PACOTE] })
    useClientStore.setState({ clientes: [CLIENTE] })
  })

  it('agrupa por mês e dia e soma os status visíveis', () => {
    render(
      <ListView
        appointments={[
          ensaio({ id: 'a1', clienteId: 'c1' }),
          ensaio({
            id: 'a2',
            dataHoraInicio: emDias(3, 14).toISOString(),
            dataHoraFim: emDias(3, 15).toISOString(),
            status: 'confirmado',
          }),
        ]}
      />,
    )

    expect(screen.getByText('Marina Alves')).toBeInTheDocument()
    expect(screen.getByText('Sem contrato')).toBeInTheDocument()
    expect(screen.getByText(mesLabel(emDias(1)))).toBeInTheDocument()
    expect(screen.getByLabelText('Reservado: 1 na lista')).toBeInTheDocument()
    expect(screen.getByLabelText('Confirmado: 1 na lista')).toBeInTheDocument()
  })

  it('abre em "a partir de hoje" e revela o passado ao alternar para todos', () => {
    render(
      <ListView
        appointments={[
          ensaio({ id: 'passado', status: 'realizado', dataHoraInicio: emDias(-40).toISOString(), dataHoraFim: emDias(-40, 12).toISOString() }),
          ensaio({ id: 'futuro', status: 'reservado' }),
        ]}
      />,
    )

    expect(screen.getByRole('button', { name: 'A partir de hoje' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByText('Reservado')).toBeInTheDocument()
    expect(screen.queryByText('Realizado')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Todos' }))

    expect(screen.getByText('Realizado')).toBeInTheDocument()
    expect(useAgendaStore.getState().listRange).toBe('all')
  })

  it('abre o ensaio no drawer ao clicar na linha', () => {
    render(<ListView appointments={[ensaio({ id: 'a1', clienteId: 'c1' })]} />)

    fireEvent.click(screen.getByText('Marina Alves'))

    expect(useAgendaStore.getState().drawer.appointmentId).toBe('a1')
    expect(useAgendaStore.getState().drawer.mode).toBe('view')
  })

  it('mostra o estado vazio', () => {
    render(<ListView appointments={[]} />)

    expect(screen.getByText('Nenhum ensaio na lista')).toBeInTheDocument()
  })
})
