import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Contrato } from '@/domain/contracts'
import type { GaleriaEnsaio } from '@/domain/galleries'
import type { AgendamentoEnsaio, Cliente, PacoteFotografico } from '@/domain/types'

const {
  addToast,
  createGallery,
  clientesById,
  pacotesById,
  contratos,
  recarregarContrato,
  linkGallery,
  galeriaState,
  recarregarGaleria,
  definirGaleria,
} = vi.hoisted(() => ({
  addToast: vi.fn(),
  createGallery: vi.fn().mockResolvedValue(undefined),
  clientesById: new Map<string, Cliente>(),
  pacotesById: new Map<string, PacoteFotografico>(),
  contratos: [] as Contrato[],
  recarregarContrato: vi.fn().mockResolvedValue(undefined),
  linkGallery: vi.fn(),
  galeriaState: {
    galeria: undefined as GaleriaEnsaio | null | undefined,
    carregando: false,
    erro: null as string | null,
  },
  recarregarGaleria: vi.fn(),
  definirGaleria: vi.fn(),
}))

vi.mock('@/features/appointments/lib/lookups', () => ({
  useCrmLookups: () => ({ clientesById, pacotesById }),
}))

vi.mock('@/features/contracts/store/contractStore', () => ({
  useContractStore: (selector: (state: {
    contratos: Contrato[]
    recarregarContrato: typeof recarregarContrato
  }) => unknown) => selector({ contratos, recarregarContrato }),
}))

vi.mock('@/features/galleries/store/galleryStore', () => ({
  useGalleryStore: (
    selector: (state: {
      galerias: never[]
      createGallery: typeof createGallery
    }) => unknown,
  ) => selector({ galerias: [], createGallery }),
}))

vi.mock('@/features/appointments/store/appointmentStore', () => ({
  useAppointmentStore: (
    selector: (state: { linkGallery: typeof linkGallery }) => unknown,
  ) => selector({ linkGallery }),
}))

vi.mock('@/features/galleries/hooks/useGaleriaDoEnsaio', () => ({
  useGaleriaDoEnsaio: () => ({
    galeria: galeriaState.galeria,
    carregando: galeriaState.carregando,
    erro: galeriaState.erro,
    recarregar: recarregarGaleria,
    definirGaleria,
  }),
}))

vi.mock('@/shared/store/toastStore', () => ({
  useToastStore: (selector: (state: { addToast: typeof addToast }) => unknown) =>
    selector({ addToast }),
}))

vi.mock('@/features/contracts/components/FinalPaymentPanel', () => ({
  FinalPaymentPanel: () => null,
}))

import { AppointmentDetails } from '@/features/appointments/components/AppointmentDetails'

function cliente(overrides: Partial<Cliente> = {}): Cliente {
  return {
    id: 'c1',
    nome: 'Mariana Silva',
    whatsapp: '(11) 91234-5678',
    origem: 'instagram',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function agendamento(
  overrides: Partial<AgendamentoEnsaio> = {},
): AgendamentoEnsaio {
  return {
    id: 'a1',
    clienteId: 'c1',
    pacoteId: 'p1',
    dataHoraInicio: '2026-11-20T13:00:00.000Z',
    dataHoraFim: '2026-11-20T14:30:00.000Z',
    local: 'Estúdio',
    status: 'confirmado',
    valorAcordado: 1000,
    valorEntrada: 300,
    percentualEntrada: 30,
    saldoRestante: 700,
    pagamentoEntrada: { valor: 300, percentual: 30, status: 'confirmado' },
    statusEntrada: 'confirmado',
    statusSaldoFinal: 'pendente',
    entradaQuitada: true,
    saldoQuitado: false,
    quitado: false,
    valorRecebido: 300,
    valorPendente: 700,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function galeria(overrides: Partial<GaleriaEnsaio> = {}): GaleriaEnsaio {
  return {
    id: 'g1',
    agendamentoId: 'a1',
    status: 'aguardando_upload',
    totalFotos: 2,
    totalVideos: 1,
    midias: [],
    historico: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function renderDetalhes(
  appointment: AgendamentoEnsaio,
  onCancelar: (motivo: string) => Promise<void> = vi.fn().mockResolvedValue(undefined),
  onClose: () => void = vi.fn(),
) {
  return render(
    <MemoryRouter>
      <AppointmentDetails
        appointment={appointment}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onStatusChange={vi.fn()}
        onCancelar={onCancelar}
        onClose={onClose}
      />
    </MemoryRouter>,
  )
}

function contratoRascunho(): Contrato {
  return {
    id: 'ct-1',
    numero: 'CT-2026-0001',
    agendamentoId: 'a1',
    statusAceite: 'rascunho',
    statusEntrada: 'pendente',
    statusSaldoFinal: 'pendente',
    valorEntrada: 300,
    percentualEntrada: 30,
    saldoRestante: 700,
    valorRecebido: 0,
    valorPendente: 1000,
    pagamento: { valor: 300, percentual: 30, status: 'pendente' },
  } as unknown as Contrato
}

function contratoAceito(): Contrato {
  return {
    ...contratoRascunho(),
    statusAceite: 'aceito',
  } as unknown as Contrato
}

function DestinoContrato() {
  const location = useLocation()
  const state = location.state as { abrirAlteracao?: boolean } | null
  return <div>{state?.abrirAlteracao ? 'Alteração aberta' : 'Contrato'}</div>
}

describe('AppointmentDetails', () => {
  beforeEach(() => {
    clientesById.clear()
    pacotesById.clear()
    contratos.length = 0
    galeriaState.galeria = undefined
    galeriaState.carregando = false
    galeriaState.erro = null
    recarregarGaleria.mockReset()
    definirGaleria.mockReset()
    linkGallery.mockReset()
  })

  it('exibe o link de WhatsApp do cliente com mensagem pronta', () => {
    clientesById.set('c1', cliente())

    renderDetalhes(agendamento())

    const link = screen.getByRole('link', {
      name: 'Conversar no WhatsApp com Mariana Silva',
    })
    expect(link.getAttribute('href')).toContain('https://wa.me/5511912345678')
    expect(link.getAttribute('href')).toContain('Ol%C3%A1%2C%20Mariana%20Silva')
    expect(screen.getByText('Lembrete automático via WhatsApp')).toBeInTheDocument()
  })

  it('destaca a taxa de deslocamento repassada', () => {
    renderDetalhes(
      agendamento({
        valorAcordado: 1050,
        taxaDeslocamento: 50,
        taxaDeslocamentoRepassada: true,
      }),
    )

    expect(
      screen.getByText(/Inclui R\$\s*50,00 de deslocamento repassado/),
    ).toBeInTheDocument()
  })

  it('destaca o link do contrato quando está em rascunho', () => {
    contratos.push(contratoRascunho())

    renderDetalhes(agendamento())

    expect(screen.getByText('Contrato em rascunho')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: /Copiar link do contrato/ }),
    ).toBeInTheDocument()
  })

  it('mantém Editar ensaio quando não há contrato aceito', () => {
    renderDetalhes(agendamento())

    expect(
      screen.getAllByRole('button', { name: /Editar ensaio/ }).length,
    ).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /^Excluir$/ })).toBeInTheDocument()
  })

  it('oferece Alterar contrato assinado e esconde Cancelar ensaio quando o contrato está aceito', async () => {
    contratos.push(contratoAceito())
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route
            path="/agenda"
            element={
              <AppointmentDetails
                appointment={agendamento({
                  contratoId: 'ct-1',
                  status: 'confirmado',
                })}
                onEdit={vi.fn()}
                onDelete={vi.fn()}
                onStatusChange={vi.fn()}
                onCancelar={vi.fn().mockResolvedValue(undefined)}
                onClose={onClose}
              />
            }
          />
          <Route path="/contratos/:id" element={<DestinoContrato />} />
        </Routes>
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('button', { name: /Alterar contrato assinado/ }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Cancelar ensaio/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Editar ensaio/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Excluir$/ }),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Alterar contrato assinado/ }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Alteração aberta')).toBeInTheDocument()
  })

  it('não oferece alteração para contrato aceito em ensaio realizado', () => {
    contratos.push(contratoAceito())

    renderDetalhes(agendamento({ contratoId: 'ct-1', status: 'realizado' }))

    expect(
      screen.queryByRole('button', { name: /Alterar contrato assinado/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Cancelar ensaio/ }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/O ensaio já foi realizado/),
    ).toBeInTheDocument()
  })

  it('prioriza o contrato vinculado pelo appointment.contratoId', () => {
    const antigo = {
      ...contratoRascunho(),
      id: 'ct-antigo',
      numero: 'CT-ANTIGO',
      agendamentoId: 'a1',
    } as unknown as Contrato
    const atual = {
      ...contratoRascunho(),
      id: 'ct-atual',
      numero: 'CT-2026-9999',
      agendamentoId: 'a1',
    } as unknown as Contrato
    contratos.push(antigo, atual)

    renderDetalhes(agendamento({ contratoId: 'ct-atual' }))

    expect(screen.getByText('CT-2026-9999')).toBeInTheDocument()
    expect(screen.queryByText('CT-ANTIGO')).not.toBeInTheDocument()
  })

  it('avisa quando o cliente não tem WhatsApp cadastrado', () => {
    clientesById.set('c1', cliente({ whatsapp: '' }))

    renderDetalhes(agendamento())

    expect(
      screen.getByText('Cliente sem WhatsApp cadastrado.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Conversar no WhatsApp/ }),
    ).not.toBeInTheDocument()
  })

  it('cancela o ensaio enviando a justificativa', async () => {
    const onCancelar = vi.fn().mockResolvedValue(undefined)
    const user = userEvent.setup()

    renderDetalhes(agendamento(), onCancelar)

    await user.click(screen.getByRole('button', { name: /Cancelar ensaio/ }))
    await user.type(
      screen.getByLabelText('Justificativa do cancelamento'),
      'Cliente pediu para remarcar',
    )
    await user.click(
      screen.getByRole('button', { name: 'Confirmar cancelamento' }),
    )

    expect(onCancelar).toHaveBeenCalledWith('Cliente pediu para remarcar')
    expect(
      screen.queryByLabelText('Justificativa do cancelamento'),
    ).not.toBeInTheDocument()
  })

  it('não oferece cancelamento para ensaio realizado', () => {
    renderDetalhes(agendamento({ status: 'realizado' }))

    expect(
      screen.queryByRole('button', { name: /Cancelar ensaio/ }),
    ).not.toBeInTheDocument()
  })

  it('exibe a justificativa registrada no cancelamento', () => {
    renderDetalhes(
      agendamento({
        status: 'cancelado',
        cancelamentoMotivo: 'Cliente desistiu do ensaio',
        canceladoEm: '2026-01-02T10:00:00.000Z',
        canceladoPor: 'Equipe do estúdio',
      }),
    )

    expect(screen.getByText('Cliente desistiu do ensaio')).toBeInTheDocument()
    expect(screen.getByText(/Equipe do estúdio/)).toBeInTheDocument()
  })

  it('abre a ficha do cliente ao clicar no nome', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    clientesById.set('c1', cliente())

    render(
      <MemoryRouter initialEntries={['/agenda']}>
        <Routes>
          <Route
            path="/agenda"
            element={
              <AppointmentDetails
                appointment={agendamento()}
                onEdit={vi.fn()}
                onDelete={vi.fn()}
                onStatusChange={vi.fn()}
                onCancelar={vi.fn().mockResolvedValue(undefined)}
                onClose={onClose}
              />
            }
          />
          <Route
            path="/clientes/:clienteId"
            element={<h1>Ficha do cliente</h1>}
          />
        </Routes>
      </MemoryRouter>,
    )

    const link = screen.getByRole('link', {
      name: 'Abrir ficha de Mariana Silva',
    })
    expect(link.getAttribute('href')).toBe('/clientes/c1')

    await user.click(link)

    expect(
      screen.getByRole('heading', { name: 'Ficha do cliente' }),
    ).toBeInTheDocument()
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('não linka a ficha quando o ensaio não tem cliente cadastrado', () => {
    renderDetalhes(
      agendamento({
        clienteId: undefined,
        contato: { nome: 'Joana Reserva', whatsapp: '(11) 90000-0000' },
      }),
    )

    expect(screen.getByText('Joana Reserva')).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: /Abrir ficha/ }),
    ).not.toBeInTheDocument()
  })

  it('exibe a galeria mesmo quando ela não está na lista carregada', () => {
    galeriaState.galeria = galeria()

    renderDetalhes(
      agendamento({
        status: 'realizado',
        entradaQuitada: true,
        saldoQuitado: true,
      }),
    )

    expect(screen.getByText('Aguardando upload')).toBeInTheDocument()
    expect(screen.getByText('2 fotos · 1 vídeos')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Criar galeria/ }),
    ).not.toBeInTheDocument()
  })

  it('não oferece criar galeria enquanto a consulta carrega', () => {
    galeriaState.carregando = true

    renderDetalhes(
      agendamento({
        status: 'realizado',
        entradaQuitada: true,
        saldoQuitado: true,
      }),
    )

    expect(screen.getByText('Carregando galeria…')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /Criar galeria/ }),
    ).not.toBeInTheDocument()
  })

  it('permite tentar novamente quando a consulta da galeria falha', async () => {
    const user = userEvent.setup()
    galeriaState.erro = 'Falha ao consultar a galeria.'

    renderDetalhes(
      agendamento({
        status: 'realizado',
        entradaQuitada: true,
        saldoQuitado: true,
      }),
    )

    expect(
      screen.getByText('Não foi possível verificar a galeria.'),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(recarregarGaleria).toHaveBeenCalledTimes(1)
  })

  it('oferece criar galeria quando o ensaio está realizado e quitado', () => {
    galeriaState.galeria = null

    renderDetalhes(
      agendamento({
        status: 'realizado',
        entradaQuitada: true,
        saldoQuitado: true,
      }),
    )

    expect(
      screen.getByRole('button', { name: /Criar galeria/ }),
    ).toBeInTheDocument()
  })
})
