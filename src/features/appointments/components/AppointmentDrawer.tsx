import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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

type AvisoFormulario = {
  tipo: 'atencao' | 'erro'
  mensagem: string
}

function novaChaveIdempotencia(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `ag-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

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
  const recarregarContrato = useContractStore((state) => state.recarregarContrato)
  const addToast = useToastStore((state) => state.addToast)
  const [aviso, setAviso] = useState<AvisoFormulario | null>(null)
  const chaveCriacaoRef = useRef<string | null>(null)

  const appointment = drawer.appointmentId
    ? appointments.find((item) => item.id === drawer.appointmentId)
    : undefined
  const open = drawer.mode !== null

  const appointmentId = appointment?.id
  const appointmentContratoId = appointment?.contratoId

  const contratoDoEnsaio = appointment
    ? contracts.find((item) => item.id === appointment.contratoId) ??
      contracts.find((item) => item.agendamentoId === appointment.id)
    : undefined

  const pagamentoConfirmado = Boolean(
    contratoDoEnsaio &&
      (contratoDoEnsaio.pagamento?.status === 'confirmado' ||
        contratoDoEnsaio.pagamentoFinal?.status === 'confirmado'),
  )

  const bloqueioContrato = Boolean(
    contratoDoEnsaio &&
      (pagamentoConfirmado ||
        ['aceito', 'cancelado', 'substituido'].includes(contratoDoEnsaio.statusAceite)),
  )

  useEffect(() => {
    if (!appointmentId) return
    const contratoId =
      appointmentContratoId ??
      useContractStore
        .getState()
        .contratos.find((item) => item.agendamentoId === appointmentId)?.id
    if (contratoId) {
      void recarregarContrato(contratoId).catch(() => undefined)
    }
  }, [appointmentContratoId, appointmentId, drawer.mode, recarregarContrato])

  useEffect(() => {
    setAviso(null)
  }, [drawer.appointmentId, drawer.mode])

  useEffect(() => {
    if (drawer.mode !== 'create') {
      chaveCriacaoRef.current = null
    }
  }, [drawer.mode])

  const avisoContrato = (() => {
    if (!contratoDoEnsaio) return null
    switch (contratoDoEnsaio.statusAceite) {
      case 'aceito':
        return {
          tipo: 'erro' as const,
          mensagem:
            'Contrato assinado. Para ajustar data, horário ou local, use Alterar contrato assinado: o contrato atual é mantido. Para trocar pacote ou valores, será gerado um novo contrato com novo aceite.',
        }
      case 'cancelado':
      case 'substituido':
        return {
          tipo: 'erro' as const,
          mensagem:
            'Contrato encerrado. Emita um novo contrato para alterar este ensaio.',
        }
      case 'rascunho':
      case 'pendente':
      case 'expirado':
        if (pagamentoConfirmado) {
          return {
            tipo: 'erro' as const,
            mensagem:
              'Há pagamento confirmado neste contrato. Registre estorno ou crédito antes de alterar o ensaio.',
          }
        }
        if (contratoDoEnsaio.statusAceite === 'pendente') {
          return {
            tipo: 'atencao' as const,
            mensagem:
              'Este contrato tem link de aceite ativo e ainda não foi assinado. Ao salvar, o link atual será cancelado e você precisará gerar um novo.',
          }
        }
        if (contratoDoEnsaio.statusAceite === 'expirado') {
          return {
            tipo: 'atencao' as const,
            mensagem:
              'O link de aceite anterior expirou. Ao salvar, o contrato voltará para rascunho e você poderá gerar um novo link.',
          }
        }
        return null
      default:
        return null
    }
  })()

  const title =
    drawer.mode === 'create'
      ? 'Novo ensaio'
      : drawer.mode === 'edit'
        ? 'Editar ensaio'
        : 'Detalhes do ensaio'

  const alertaVisivel = aviso ?? (drawer.mode === 'view' ? null : avisoContrato)

  const handleSubmit = async (draft: AgendamentoDraft) => {
    setAviso(null)

    try {
      if (drawer.mode === 'edit' && appointment) {
        const result = await updateBookingWithContract(appointment.id, draft)

        if (result.contractLocked) {
          setAviso({
            tipo: 'erro',
            mensagem:
              result.contractLockReason ??
              'Este ensaio já possui contrato enviado ou aceito. Cancele o contrato antes de alterar.',
          })
          return
        }

        addToast(
          result.contract
            ? 'Ensaio e contrato atualizados. Se havia link ativo, ele foi cancelado; gere um novo.'
            : 'Ensaio atualizado.',
        )
        setSelectedDate(toDateKey(new Date(draft.dataHoraInicio)))
        closeDrawer()
        navigate('/agenda')
        return
      }

      const idempotencyKey =
        chaveCriacaoRef.current ?? novaChaveIdempotencia()
      chaveCriacaoRef.current = idempotencyKey
      const result = await createBookingWithContract(draft, idempotencyKey)

      chaveCriacaoRef.current = null
      setSelectedDate(toDateKey(new Date(draft.dataHoraInicio)))
      navigate('/agenda')
      openAppointmentDrawer(result.appointment.id, 'view')

      addToast(
        result.contract
          ? 'Ensaio criado. Copie o link do contrato e envie ao cliente.'
          : 'Ensaio criado, mas nenhum modelo de contrato ativo foi encontrado.',
      )
    } catch (error) {
      setAviso({ tipo: 'erro', mensagem: mensagemDeErro(error) })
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
      setAviso({
        tipo: 'erro',
        mensagem:
          'Este contrato já foi assinado. Use Alterar contrato assinado para trocar pacote, valores, data, horário ou local.',
      })
      return
    }

    if (contract?.statusAceite === 'pendente' || contract?.statusAceite === 'expirado') {
      setAviso({
        tipo: 'erro',
        mensagem: 'Cancele o envio do contrato antes de excluir o ensaio.',
      })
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
      setAviso({ tipo: 'erro', mensagem: mensagemDeErro(error) })
    }
  }

  const handleStatusChange = async (status: AgendamentoStatus) => {
    if (!appointment) return

    try {
      await updateStatus(appointment.id, status)
      addToast('Status atualizado.')
    } catch (error) {
      setAviso({ tipo: 'erro', mensagem: mensagemDeErro(error) })
    }
  }

  const handleCancelar = async (motivo: string) => {
    if (!appointment) return

    try {
      await cancelarEnsaio(appointment.id, motivo)
      addToast('Ensaio cancelado com justificativa.')
    } catch (error) {
      setAviso({ tipo: 'erro', mensagem: mensagemDeErro(error) })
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
      <div className="space-y-4">
        {alertaVisivel ? (
          <InlineAlert tone={alertaVisivel.tipo}>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <span>{alertaVisivel.mensagem}</span>
              {bloqueioContrato && contratoDoEnsaio ? (
                <button
                  type="button"
                  onClick={() => {
                    closeDrawer()
                    navigate(`/contratos/${contratoDoEnsaio.id}`)
                  }}
                  className="shrink-0 self-start rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-ink ring-1 ring-line transition hover:bg-canvas sm:self-auto"
                >
                  Abrir contrato
                </button>
              ) : null}
            </div>
          </InlineAlert>
        ) : null}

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
            submitDisabled={bloqueioContrato}
          />
        ) : null}

        {drawer.mode === 'view' && appointment ? (
          <AppointmentDetails
            key={appointment.id}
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
      </div>
    </Drawer>
  )
}

function InlineAlert({
  tone,
  children,
}: {
  tone: 'atencao' | 'erro'
  children: ReactNode
}) {
  return (
    <div
      role="alert"
      className={
        tone === 'erro'
          ? 'rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs text-red-800'
          : 'rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900'
      }
    >
      {children}
    </div>
  )
}
