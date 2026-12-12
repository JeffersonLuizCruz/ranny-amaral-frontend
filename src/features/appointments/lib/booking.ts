import type {
  AgendamentoDraft,
  AgendamentoEnsaio,
} from '@/domain/types'
import type { Contrato } from '@/domain/contracts'
import { useAppointmentStore } from '@/features/appointments/store/appointmentStore'
import { useClientStore } from '@/features/clients/store/clientStore'
import { buscarContrato } from '@/features/contracts/api/contratosApi'
import { buildContractDraftFromAppointment } from '@/features/contracts/lib/contractBuilder'
import { useContractStore } from '@/features/contracts/store/contractStore'
import { useStudioStore } from '@/features/contracts/store/studioStore'
import { useTemplateStore } from '@/features/contracts/store/templateStore'
import { usePackageStore } from '@/features/packages/store/packageStore'

export interface BookingResult {
  appointment: AgendamentoEnsaio
  contract: Contrato | null
  contractLocked?: boolean
  contractLockReason?: string
}

function findDefaultTemplate(modeloId?: string) {
  const templates = useTemplateStore.getState().modelos
  return (
    templates.find((template) => template.id === modeloId) ??
    templates.find((template) => template.ativo) ??
    templates[0]
  )
}

async function buildContractForAppointment(
  appointment: AgendamentoEnsaio,
  modeloId?: string,
): Promise<Contrato | null> {
  const template = findDefaultTemplate(modeloId)
  if (!template) return null

  const pacote = usePackageStore
    .getState()
    .pacotes.find((item) => item.id === appointment.pacoteId)
  if (!pacote) return null

  const cliente = appointment.clienteId
    ? useClientStore
        .getState()
        .clientes.find((item) => item.id === appointment.clienteId)
    : undefined

  const draft = buildContractDraftFromAppointment({
    numero: 'PREVIA',
    appointment,
    pacote,
    cliente,
    studio: useStudioStore.getState().estudio,
    template,
  })

  return useContractStore.getState().createContract(draft)
}

export async function createBookingWithContract(
  draft: AgendamentoDraft,
  idempotencyKey?: string,
): Promise<BookingResult> {
  const appointmentStore = useAppointmentStore.getState()
  const appointment = await appointmentStore.createAppointment(draft, idempotencyKey)

  try {
    const contract = await buildContractForAppointment(appointment)

    if (contract) {
      appointmentStore.linkContract(appointment.id, contract.id)
    }

    return { appointment, contract }
  } catch (error) {
    // Compensa a criação parcial: sem contrato, o ensaio não deve ficar órfão.
    await appointmentStore.deleteAppointment(appointment.id).catch(() => undefined)
    throw error
  }
}

export async function updateBookingWithContract(
  id: string,
  draft: AgendamentoDraft,
): Promise<BookingResult> {
  const appointmentStore = useAppointmentStore.getState()
  const existing = appointmentStore.appointments.find((item) => item.id === id)

  if (!existing) {
    throw new Error('Ensaio não encontrado.')
  }

  const contratos = useContractStore.getState().contratos
  let contract =
    (existing.contratoId
      ? contratos.find((item) => item.id === existing.contratoId)
      : undefined) ?? contratos.find((item) => item.agendamentoId === id)

  if (!contract && existing.contratoId) {
    contract = await buscarContrato(existing.contratoId)
    useContractStore.getState().aplicarContrato(contract)
  }

  if (existing.contratoId && !contract) {
    throw new Error(
      'Não foi possível carregar o contrato vinculado a este ensaio. Recarregue a página e tente novamente.',
    )
  }

  if (
    contract &&
    ['aceito', 'cancelado', 'substituido'].includes(contract.statusAceite)
  ) {
    return {
      appointment: existing,
      contract,
      contractLocked: true,
      contractLockReason:
        contract.statusAceite === 'aceito'
          ? 'Contrato assinado. Para ajustar data, horário ou local, use Alterar contrato assinado: o contrato atual é mantido. Para trocar pacote ou valores, será gerado um novo contrato com novo aceite.'
          : 'Contrato encerrado. Emita um novo contrato para alterar este ensaio.',
    }
  }

  // A proposta e montada a partir do formulario, antes de persistir o ensaio.
  // Assim o contrato e atualizado primeiro e o link ativo morre antes de
  // qualquer alteracao na agenda.
  const proposta: AgendamentoEnsaio = {
    ...existing,
    ...draft,
    id: existing.id,
    contratoId: existing.contratoId,
    condicoesPacote: draft.condicoesPacote ?? existing.condicoesPacote,
    pagamentoFinal: draft.pagamentoFinal ?? existing.pagamentoFinal,
  }

  if (contract) {
    const template = findDefaultTemplate(contract.modeloId)
    const pacote = usePackageStore
      .getState()
      .pacotes.find((item) => item.id === proposta.pacoteId)
    const cliente = proposta.clienteId
      ? useClientStore
          .getState()
          .clientes.find((item) => item.id === proposta.clienteId)
      : undefined

    if (!template || !pacote) {
      return {
        appointment: existing,
        contract,
        contractLocked: true,
        contractLockReason:
          'Não foi possível localizar o modelo ou o pacote para sincronizar o contrato.',
      }
    }

    const contractDraft = buildContractDraftFromAppointment({
      numero: contract.numero,
      appointment: proposta,
      pacote,
      cliente,
      studio: useStudioStore.getState().estudio,
      template,
    })

    const updated = await useContractStore
      .getState()
      .updateContract(contract.id, contractDraft)
      .catch(async (error: unknown) => {
        await useContractStore
          .getState()
          .recarregarContrato(contract.id)
          .catch(() => undefined)
        throw error
      })

    try {
      await appointmentStore.updateAppointment(id, draft)
    } catch {
      throw new Error(
        'Contrato atualizado e link anterior invalidado, mas o ensaio não foi salvo. Revise e tente novamente.',
      )
    }

    const appointment =
      useAppointmentStore.getState().appointments.find((item) => item.id === id) ??
      proposta

    return { appointment, contract: updated }
  }

  await appointmentStore.updateAppointment(id, draft)
  const appointment =
    useAppointmentStore.getState().appointments.find((item) => item.id === id) ??
    existing
  const created = await buildContractForAppointment(appointment)
  if (created) appointmentStore.linkContract(appointment.id, created.id)
  return { appointment, contract: created }
}
