import type { Contrato } from '@/domain/contracts'
import type { AgendamentoEnsaio, EtapaContrato } from '@/domain/types'
import {
  contratoAguardandoAceite,
  contratoAguardandoCliente,
  contratoComComprovanteEmAnalise,
  contratoEmRascunho,
} from '@/domain/contractQueues'

export const ETAPA_CONTRATO_META: Record<
  EtapaContrato,
  { label: string; description: string }
> = {
  rascunho: {
    label: 'Enviar contrato',
    description: 'O link de aceite ainda não foi enviado ao cliente.',
  },
  aguardando_cliente: {
    label: 'Aguardando cliente',
    description:
      'O cliente ainda não assinou ou não anexou o comprovante de entrada.',
  },
  comprovante_em_analise: {
    label: 'Aprovar comprovante',
    description: 'O comprovante foi enviado e aguarda a sua aprovação.',
  },
  sem_contrato: {
    label: 'Sem contrato',
    description: 'O ensaio não tem contrato vinculado.',
  },
}

export const ETAPAS_CONTRATO: EtapaContrato[] = [
  'rascunho',
  'aguardando_cliente',
  'comprovante_em_analise',
  'sem_contrato',
]

/**
 * Contrato vigente de cada ensaio.
 *
 * Contratos cancelados e substituídos ficam de fora. Se ainda restar mais de um
 * para o mesmo ensaio, vence o mais recente por data de emissão.
 */
export function indexarContratosPorAgendamento(
  contratos: Contrato[],
): Map<string, Contrato> {
  const indice = new Map<string, Contrato>()
  const ordenados = [...contratos].sort(
    (a, b) =>
      new Date(a.dataEmissao).getTime() - new Date(b.dataEmissao).getTime(),
  )

  for (const contrato of ordenados) {
    if (!contrato.agendamentoId) continue
    if (
      contrato.statusAceite === 'cancelado' ||
      contrato.statusAceite === 'substituido'
    ) {
      continue
    }
    indice.set(contrato.agendamentoId, contrato)
  }

  return indice
}

/** Etapa pendente do contrato; `null` quando não há nada a fazer. */
export function etapaDoContrato(
  contrato: Contrato,
): Exclude<EtapaContrato, 'sem_contrato'> | null {
  if (contratoEmRascunho(contrato)) return 'rascunho'
  if (contratoComComprovanteEmAnalise(contrato)) return 'comprovante_em_analise'
  if (contratoAguardandoCliente(contrato)) return 'aguardando_cliente'
  return null
}

export type DetalheAguardandoCliente = 'assinatura' | 'comprovante'

export const DETALHE_AGUARDANDO_CLIENTE_LABEL: Record<
  DetalheAguardandoCliente,
  string
> = {
  assinatura: 'não assinou',
  comprovante: 'falta o comprovante',
}

/** Motivo específico dentro de "Aguardando cliente". */
export function detalheAguardandoCliente(
  contrato: Contrato,
): DetalheAguardandoCliente | null {
  if (!contratoAguardandoCliente(contrato)) return null
  return contratoAguardandoAceite(contrato) ? 'assinatura' : 'comprovante'
}

/**
 * Etapa pendente do ensaio.
 *
 * Ensaios cancelados não entram na esteira. "Sem contrato" só marca reservas:
 * ensaios realizados sem contrato são um problema de dados, não uma pendência
 * desta fila.
 */
export function etapaDoEnsaio(
  agendamento: AgendamentoEnsaio,
  contrato?: Contrato,
): EtapaContrato | null {
  if (agendamento.status === 'cancelado') return null
  if (!contrato) {
    return agendamento.status === 'reservado' ? 'sem_contrato' : null
  }
  return etapaDoContrato(contrato)
}

export function contarEtapas(
  agendamentos: AgendamentoEnsaio[],
  indice: Map<string, Contrato>,
): Map<EtapaContrato, number> {
  const contagem = new Map<EtapaContrato, number>()

  for (const agendamento of agendamentos) {
    const etapa = etapaDoEnsaio(agendamento, indice.get(agendamento.id))
    if (!etapa) continue
    contagem.set(etapa, (contagem.get(etapa) ?? 0) + 1)
  }

  return contagem
}
