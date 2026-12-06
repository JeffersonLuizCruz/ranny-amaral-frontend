import { useNavigate } from 'react-router-dom'

import type { AgendamentoDraft, AgendamentoStatus } from '@/domain/types'
import { Drawer } from '@/shared/components/ui/Drawer'
import { toDateKey } from '@/shared/lib/date'
import { mensagemDeErro } from '@/shared/api/errors'
import { ApiError } from '@/shared/api/httpClient'
import { useToastStore } from '@/shared/store/toastStore'
import { useAgendaStore } from '@/features/agenda/store/agendaStore'
import { useAppointmentStore } from '@/features/appointments/store/appointmentStore'
import { createBookingWithContract, updateBookingWithContract } from '@/features/appointments/lib/booking'
import { useContractStore } from '@/features/contracts/store/contractStore'
import { AppointmentDetails } from '@/features/appointments/components/AppointmentDetails'
import { AppointmentForm } from '@/features/appointments/components/AppointmentForm'

export function AppointmentDrawer() {
  const navigate = useNavigate()
  const drawer = useAgendaStore((state) => state.drawer)
  const closeDrawer = useAgendaStore((state) => state.closeDrawer)
  const openAppointmentDrawer = useAgendaStore((state) => state.openAppointmentDrawer)
  const setSelectedDate = useAgendaStore((state) => state.setSelectedDate)

  const appointments = useAppointmentStore((state) => state.appointments)
  const deleteAppointment = useAppointmentStore((state) => state.deleteAppointment)
  const updateStatus = useAppointmentStore((state) => state.updateStatus)
  const cancelarEnsaio = useAppointmentStore((state) => state.cancelarEnsaio)
  const contracts = useContractStore((state) => state.contratos)
  const deleteContract = useContractStore((state) => state.deleteContract)
  const cancelarEnvio = useContractStore((state) => state.cancelarEnvio)
  const addToast = useToastStore((state) => state.addToast)

  const appointment = drawer.appointmentId
    ? appointments.find((item) => item.id === drawer.appointmentId)
    : undefined
  const open = drawer.mode !== null

  const title =
    drawer.mode === 'create'
      ? 'Novo ensaio'
      : drawer.mode === 'edit'
        ? 'Editar ensaio'
        : 'Detalhes do ensaio'

  const handleSubmit = async (draft: AgendamentoDraft) => {
    try {
      if (drawer.mode === 'edit' && appointment) {
        const result = await updateBookingWithContract(appointment.id, draft)

        if (result.contractLocked) {
          addToast(
            'Este ensaio já possui contrato enviado ou aceito. Cancele o contrato antes de alterar.',
          )
          return
        }

        addToast(result.contract ? 'Ensaio e contrato atualizados.' : 'Ensaio atualizado.')
        setSelectedDate(toDateKey(new Date(draft.dataHoraInicio)))
        closeDrawer()
        navigate('/agenda')
        return
      }

      const result = await createBookingWithContract(draft)

      setSelectedDate(toDateKey(new Date(draft.dataHoraInicio)))
      navigate('/agenda')
      openAppointmentDrawer(result.appointment.id, 'view')

      addToast(
        result.contract
          ? 'Ensaio criado. Copie o link do contrato e envie ao cliente.'
          : 'Ensaio criado, mas nenhum modelo de contrato ativo foi encontrado.',
      )
    } catch (error) {
      addToast(mensagemDeErro(error))
    }
  }

  const excluirComRetry = async (id: string) => {
    for (let tentativa = 0; tentativa < 4; tentativa += 1) {
      try {
        await deleteAppointment(id)
        return
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.codigo === 'AGENDAMENTO_COM_CONTRATO' &&
          tentativa < 3
        ) {
          await new Promise((resolve) => setTimeout(resolve, 400))
          continue
        }
        throw error
      }
    }
  }

  const handleDelete = async () => {
    if (!appointment) return

    const contract = appointment.contratoId
      ? contracts.find((item) => item.id === appointment.contratoId)
      : contracts.find((item) => item.agendamentoId === appointment.id)

    if (contract?.statusAceite === 'aceito') {
      addToast(
        'Este contrato já foi assinado. Use a substituição de contrato para trocar o pacote ou corrigir o ensaio.',
      )
      return
    }

    if (contract?.statusAceite === 'pendente' || contract?.statusAceite === 'expirado') {
      addToast('Cancele o envio do contrato antes de excluir o ensaio.')
      return
    }

    try {
      if (contract?.statusAceite === 'rascunho') {
        await deleteContract(contract.id)
      } else if (contract?.statusAceite === 'cancelado') {
        await cancelarEnvio(contract.id, 'Exclusão de ensaio com contrato cancelado por erro operacional.')
      }
      await excluirComRetry(appointment.id)
      addToast('Ensaio excluído.')
      closeDrawer()
    } catch (error) {
      addToast(mensagemDeErro(error))
    }
  }

  const handleStatusChange = async (status: AgendamentoStatus) => {
    if (!appointment) return

    try {
      await updateStatus(appointment.id, status)
      addToast('Status atualizado.')
    } catch (error) {
      addToast(mensagemDeErro(error))
    }
  }

  const handleCancelar = async (motivo: string) => {
    if (!appointment) return

    try {
      await cancelarEnsaio(appointment.id, motivo)
      addToast('Ensaio cancelado com justificativa.')
    } catch (error) {
      addToast(mensagemDeErro(error))
      throw error
    }
  }

  return (
    <Drawer
      open={open}
      onClose={closeDrawer}
      title={title}
      description={
        drawer.mode === 'create'
          ? 'Preencha os dados do ensaio. Você poderá editar depois.'
          : drawer.mode === 'view'
            ? 'Confira as informações, altere o status ou edite o ensaio.'
            : undefined
      }
    >
      {drawer.mode === 'create' ? (
        <AppointmentForm
          key={`create-${drawer.defaultDate}-${drawer.defaultStartTime}-${drawer.defaultClienteId}`}
          defaultDate={drawer.defaultDate ?? ''}
          defaultStartTime={drawer.defaultStartTime ?? '09:00'}
          defaultClienteId={drawer.defaultClienteId}
          onSubmit={handleSubmit}
          onCancel={closeDrawer}
        />
      ) : null}

      {drawer.mode === 'edit' && appointment ? (
        <AppointmentForm
          key={`edit-${appointment.id}`}
          appointment={appointment}
          defaultDate=""
          defaultStartTime="09:00"
          onSubmit={handleSubmit}
          onCancel={closeDrawer}
        />
      ) : null}

      {drawer.mode === 'view' && appointment ? (
        <AppointmentDetails
          appointment={appointment}
          onEdit={() => openAppointmentDrawer(appointment.id, 'edit')}
          onDelete={handleDelete}
          onStatusChange={handleStatusChange}
          onCancelar={handleCancelar}
          onClose={closeDrawer}
        />
      ) : null}

      {drawer.mode !== null && drawer.mode !== 'create' && !appointment ? (
        <div className="py-6 text-center">
          <p className="text-sm text-muted">Este ensaio não existe mais.</p>
          <button
            type="button"
            onClick={closeDrawer}
            className="mt-3 text-sm font-medium text-brand-700 hover:underline"
          >
            Fechar
          </button>
        </div>
      ) : null}
    </Drawer>
  )
}
