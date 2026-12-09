import type { AgendaPaymentFilter, AgendamentoEnsaio } from '@/domain/types'

/** Rótulo de cada estado financeiro derivado. */
export const PAYMENT_STATE_LABEL: Record<AgendaPaymentFilter, string> = {
  quitado: 'Quitado',
  entrada_pendente: 'Entrada pendente',
  saldo_pendente: 'Saldo final pendente',
}

/** Estado financeiro derivado usado pelos filtros da agenda. */
export function paymentStateOf(
  appointment: Pick<AgendamentoEnsaio, 'quitado' | 'entradaQuitada'>,
): AgendaPaymentFilter {
  if (appointment.quitado) return 'quitado'
  if (!appointment.entradaQuitada) return 'entrada_pendente'
  return 'saldo_pendente'
}
