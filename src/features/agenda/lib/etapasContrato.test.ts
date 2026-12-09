import { describe, expect, it } from 'vitest'

import type { Contrato } from '@/domain/contracts'
import type { AgendamentoEnsaio, AgendamentoStatus } from '@/domain/types'
import {
  contarEtapas,
  detalheAguardandoCliente,
  etapaDoContrato,
  etapaDoEnsaio,
  indexarContratosPorAgendamento,
} from '@/features/agenda/lib/etapasContrato'

function agendamento(
  overrides: Partial<AgendamentoEnsaio> = {},
): AgendamentoEnsaio {
  return {
    id: 'a1',
    pacoteId: 'p1',
    dataHoraInicio: '2026-12-10T13:00:00Z',
    dataHoraFim: '2026-12-10T14:00:00Z',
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
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

function contrato(overrides: Partial<Contrato> = {}): Contrato {
  return {
    id: 'c1',
    numero: 'CT-2026-0001',
    modeloId: 'm1',
    agendamentoId: 'a1',
    statusAceite: 'aceito',
    titulo: 'Contrato',
    clausulas: [],
    snapshot: {
      cliente: { nome: 'Marina Teste' },
      estudio: { nome: 'Estúdio', percentualEntradaPadrao: 30 },
      modeloVersao: 1,
    },
    valorTotal: 1000,
    valorEntrada: 300,
    percentualEntrada: 30,
    saldoRestante: 700,
    pagamento: { valor: 300, percentual: 30, status: 'pendente' },
    pagamentoFinal: { valor: 700, status: 'pendente' },
    statusEntrada: 'pendente',
    statusSaldoFinal: 'pendente',
    entradaQuitada: false,
    saldoQuitado: false,
    quitado: false,
    valorRecebido: 0,
    valorPendente: 1000,
    formaPagamento: 'pix',
    dataEmissao: '2026-01-01T00:00:00Z',
    historico: [],
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

const comprovante = {
  arquivoKey: 'estudio/contratos/c1/comprovantes/c.pdf',
  nomeArquivo: 'comprovante.pdf',
  mimeType: 'application/pdf',
  tamanho: 2048,
  enviadoEm: '2026-01-02T10:00:00Z',
}

function comComprovante(overrides: Partial<Contrato> = {}): Contrato {
  return contrato({
    ...overrides,
    pagamento: {
      valor: 300,
      percentual: 30,
      status: 'pendente',
      comprovante,
    },
  })
}

describe('etapasContrato', () => {
  it('indexa o contrato vigente por agendamento', () => {
    const indice = indexarContratosPorAgendamento([
      contrato({ id: 'antigo', dataEmissao: '2026-01-01T00:00:00Z' }),
      contrato({ id: 'novo', dataEmissao: '2026-02-01T00:00:00Z' }),
      contrato({ id: 'cancelado', statusAceite: 'cancelado' }),
      contrato({ id: 'substituido', statusAceite: 'substituido' }),
      contrato({ id: 'sem-agendamento', agendamentoId: undefined }),
    ])

    expect(indice.get('a1')?.id).toBe('novo')
    expect(indice.size).toBe(1)
  })

  it('classifica a etapa do contrato', () => {
    expect(etapaDoContrato(contrato({ statusAceite: 'rascunho' }))).toBe(
      'rascunho',
    )
    expect(etapaDoContrato(contrato({ statusAceite: 'pendente' }))).toBe(
      'aguardando_cliente',
    )
    expect(etapaDoContrato(contrato())).toBe('aguardando_cliente')
    expect(etapaDoContrato(comComprovante())).toBe('comprovante_em_analise')
    expect(
      etapaDoContrato(contrato({ statusEntrada: 'confirmado' })),
    ).toBeNull()
  })

  it('marca "Sem contrato" apenas em reservas', () => {
    expect(etapaDoEnsaio(agendamento())).toBe('sem_contrato')
    expect(
      etapaDoEnsaio(agendamento({ status: 'realizado' })),
    ).toBeNull()
    expect(etapaDoEnsaio(agendamento({ status: 'cancelado' }))).toBeNull()
  })

  it('detalha o que falta quando aguarda o cliente', () => {
    expect(
      detalheAguardandoCliente(contrato({ statusAceite: 'pendente' })),
    ).toBe('assinatura')
    expect(detalheAguardandoCliente(contrato())).toBe('comprovante')
    expect(detalheAguardandoCliente(comComprovante())).toBeNull()
    expect(
      detalheAguardandoCliente(contrato({ statusAceite: 'rascunho' })),
    ).toBeNull()
  })

  it('ignora ensaio cancelado mesmo com contrato pendente', () => {
    const cancelado: AgendamentoStatus = 'cancelado'

    expect(
      etapaDoEnsaio(
        agendamento({ status: cancelado }),
        contrato({ statusAceite: 'pendente' }),
      ),
    ).toBeNull()
  })

  it('conta as etapas dos ensaios', () => {
    const indice = indexarContratosPorAgendamento([
      contrato({ id: 'c-rascunho', agendamentoId: 'a-rascunho', statusAceite: 'rascunho' }),
      contrato({ id: 'c-pendente', agendamentoId: 'a-pendente', statusAceite: 'pendente' }),
      comComprovante({ id: 'c-analise', agendamentoId: 'a-analise' }),
    ])

    const contagem = contarEtapas(
      [
        agendamento({ id: 'a-rascunho' }),
        agendamento({ id: 'a-pendente' }),
        agendamento({ id: 'a-analise' }),
        agendamento({ id: 'a-sem-contrato' }),
      ],
      indice,
    )

    expect(contagem.get('rascunho')).toBe(1)
    expect(contagem.get('aguardando_cliente')).toBe(1)
    expect(contagem.get('comprovante_em_analise')).toBe(1)
    expect(contagem.get('sem_contrato')).toBe(1)
  })
})
