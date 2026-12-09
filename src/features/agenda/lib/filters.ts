import { useMemo } from 'react'

import type { AgendamentoEnsaio } from '@/domain/types'
import { useAppointmentStore } from '@/features/appointments/store/appointmentStore'
import { useAgendaStore } from '@/features/agenda/store/agendaStore'
import { useContractStore } from '@/features/contracts/store/contractStore'
import {
  etapaDoEnsaio,
  indexarContratosPorAgendamento,
} from '@/features/agenda/lib/etapasContrato'
import { paymentStateOf } from '@/features/agenda/lib/paymentState'

/** Contrato vigente de cada ensaio, indexado pelo id do agendamento. */
export function useContratosPorAgendamento() {
  const contratos = useContractStore((state) => state.contratos)

  return useMemo(() => indexarContratosPorAgendamento(contratos), [contratos])
}

export function useFilteredAppointments(): AgendamentoEnsaio[] {
  const appointments = useAppointmentStore((state) => state.appointments)
  const hiddenStatuses = useAgendaStore((state) => state.filters.hiddenStatuses)
  const hiddenPackageIds = useAgendaStore((state) => state.filters.hiddenPackageIds)
  const hiddenPaymentStates = useAgendaStore((state) => state.filters.hiddenPaymentStates)
  const hiddenEtapasContrato = useAgendaStore(
    (state) => state.filters.hiddenEtapasContrato,
  )
  const contratosCarregado = useContractStore((state) => state.carregado)
  const contratosPorAgendamento = useContratosPorAgendamento()

  return useMemo(
    () =>
      appointments.filter((appointment) => {
        if (hiddenStatuses.includes(appointment.status)) return false
        if (hiddenPackageIds.includes(appointment.pacoteId)) return false
        if (hiddenPaymentStates.includes(paymentStateOf(appointment))) return false

        if (hiddenEtapasContrato.length > 0 && contratosCarregado) {
          const etapa = etapaDoEnsaio(
            appointment,
            contratosPorAgendamento.get(appointment.id),
          )
          if (etapa && hiddenEtapasContrato.includes(etapa)) return false
        }

        return true
      }),
    [
      appointments,
      contratosCarregado,
      contratosPorAgendamento,
      hiddenEtapasContrato,
      hiddenPackageIds,
      hiddenPaymentStates,
      hiddenStatuses,
    ],
  )
}

export function useActiveFilterCount(): number {
  const hiddenStatuses = useAgendaStore((state) => state.filters.hiddenStatuses)
  const hiddenPackageIds = useAgendaStore((state) => state.filters.hiddenPackageIds)
  const hiddenPaymentStates = useAgendaStore((state) => state.filters.hiddenPaymentStates)
  const hiddenEtapasContrato = useAgendaStore(
    (state) => state.filters.hiddenEtapasContrato,
  )

  return (
    hiddenStatuses.length +
    hiddenPackageIds.length +
    hiddenPaymentStates.length +
    hiddenEtapasContrato.length
  )
}
