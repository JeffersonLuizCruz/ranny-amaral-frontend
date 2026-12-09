import { useMemo } from 'react'
import { CalendarDays, Plus } from 'lucide-react'

import { STATUS_META, STATUS_ORDER } from '@/domain/constants'
import type {
  AgendaListRange,
  AgendaPaymentFilter,
  AgendamentoEnsaio,
  AgendamentoStatus,
} from '@/domain/types'
import { Badge } from '@/shared/components/ui/Badge'
import { Button } from '@/shared/components/ui/Button'
import { EmptyState } from '@/shared/components/ui/EmptyState'
import { cn } from '@/shared/lib/cn'
import {
  addDays,
  formatDayLong,
  formatMonthYear,
  formatTime,
  fromDateKey,
  isSameDay,
  isToday,
  startOfDay,
  toDateKey,
} from '@/shared/lib/date'
import { useCrmLookups } from '@/features/appointments/lib/lookups'
import { useActiveFilterCount, useContratosPorAgendamento } from '@/features/agenda/lib/filters'
import {
  detalheAguardandoCliente,
  DETALHE_AGUARDANDO_CLIENTE_LABEL,
  etapaDoEnsaio,
  ETAPA_CONTRATO_META,
} from '@/features/agenda/lib/etapasContrato'
import {
  PAYMENT_STATE_LABEL,
  paymentStateOf,
} from '@/features/agenda/lib/paymentState'
import { useAgendaStore } from '@/features/agenda/store/agendaStore'

const RANGES: Array<{ value: AgendaListRange; label: string }> = [
  { value: 'upcoming', label: 'A partir de hoje' },
  { value: 'all', label: 'Todos' },
]

const PAYMENT_TEXT: Record<AgendaPaymentFilter, string> = {
  quitado: 'text-emerald-700',
  entrada_pendente: 'text-amber-700',
  saldo_pendente: 'text-orange-700',
}

interface DayGroup {
  date: Date
  items: AgendamentoEnsaio[]
}

interface MonthGroup {
  date: Date
  days: DayGroup[]
}

interface ListaAgrupada {
  meses: MonthGroup[]
  total: number
  contagens: Map<AgendamentoStatus, number>
}

function agrupar(
  appointments: AgendamentoEnsaio[],
  listRange: AgendaListRange,
): ListaAgrupada {
  const limite = startOfDay(new Date()).getTime()
  const visiveis =
    listRange === 'all'
      ? appointments
      : appointments.filter(
          (appointment) => new Date(appointment.dataHoraFim).getTime() >= limite,
        )

  const ordenados = [...visiveis].sort(
    (a, b) =>
      new Date(a.dataHoraInicio).getTime() - new Date(b.dataHoraInicio).getTime(),
  )

  const contagens = new Map<AgendamentoStatus, number>()
  const meses = new Map<string, { date: Date; days: Map<string, DayGroup> }>()

  for (const appointment of ordenados) {
    contagens.set(
      appointment.status,
      (contagens.get(appointment.status) ?? 0) + 1,
    )

    const inicio = new Date(appointment.dataHoraInicio)
    const mesKey = `${inicio.getFullYear()}-${String(inicio.getMonth() + 1).padStart(2, '0')}`
    const diaKey = toDateKey(inicio)

    let mes = meses.get(mesKey)
    if (!mes) {
      mes = {
        date: new Date(inicio.getFullYear(), inicio.getMonth(), 1),
        days: new Map(),
      }
      meses.set(mesKey, mes)
    }

    let dia = mes.days.get(diaKey)
    if (!dia) {
      dia = { date: fromDateKey(diaKey), items: [] }
      mes.days.set(diaKey, dia)
    }

    dia.items.push(appointment)
  }

  return {
    meses: [...meses.values()].map((mes) => ({
      date: mes.date,
      days: [...mes.days.values()],
    })),
    total: ordenados.length,
    contagens,
  }
}

function rotuloDia(date: Date): string {
  const hoje = new Date()
  if (isToday(date)) return 'Hoje'
  if (isSameDay(date, addDays(hoje, 1))) return 'Amanhã'
  return formatDayLong(date)
}

export function ListView({ appointments }: { appointments: AgendamentoEnsaio[] }) {
  const listRange = useAgendaStore((state) => state.listRange)
  const setListRange = useAgendaStore((state) => state.setListRange)
  const openAppointmentDrawer = useAgendaStore(
    (state) => state.openAppointmentDrawer,
  )
  const openCreateDrawer = useAgendaStore((state) => state.openCreateDrawer)
  const clearFilters = useAgendaStore((state) => state.clearFilters)
  const activeFilterCount = useActiveFilterCount()
  const { clientesById, pacotesById } = useCrmLookups()
  const contratosPorAgendamento = useContratosPorAgendamento()

  const { meses, total, contagens } = useMemo(
    () => agrupar(appointments, listRange),
    [appointments, listRange],
  )

  return (
    <div className="flex h-full min-h-0 flex-col bg-surface">
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-1.5 sm:px-4">
        <div
          role="group"
          aria-label="Intervalo da lista"
          className="inline-flex items-center rounded-full border border-line bg-surface p-0.5"
        >
          {RANGES.map((option) => {
            const active = listRange === option.value

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={active}
                onClick={() => setListRange(option.value)}
                className={cn(
                  'h-7 rounded-full px-2.5 text-[11px] font-medium transition-colors',
                  active
                    ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100'
                    : 'text-muted hover:text-ink',
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <p className="text-[11px] text-muted">
          {total} {total === 1 ? 'ensaio' : 'ensaios'}
        </p>

        <div className="ml-auto flex flex-wrap items-center gap-1">
          {STATUS_ORDER.map((status) => {
            const quantidade = contagens.get(status) ?? 0
            if (quantidade === 0) return null

            const meta = STATUS_META[status]

            return (
              <span
                key={status}
                aria-label={`${meta.label}: ${quantidade} na lista`}
                className={cn(
                  'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ring-1 ring-inset',
                  meta.badge,
                )}
              >
                <span
                  className={cn('size-1.5 rounded-full', meta.dot)}
                  aria-hidden="true"
                />
                {meta.label} {quantidade}
              </span>
            )
          })}
        </div>
      </div>

      <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto">
        {total === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={CalendarDays}
              title="Nenhum ensaio na lista"
              description={
                listRange === 'upcoming'
                  ? 'Nada a partir de hoje com os filtros atuais.'
                  : 'Nenhum ensaio com os filtros atuais.'
              }
              action={
                activeFilterCount > 0 ? (
                  <Button variant="secondary" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="space-y-6 px-3 py-3 sm:px-4">
            {meses.map((mes) => (
              <section key={mes.date.toISOString()}>
                <h2 className="sticky top-0 z-10 -mx-3 border-b border-line bg-surface/95 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted backdrop-blur sm:-mx-4 sm:px-4">
                  {formatMonthYear(mes.date)}
                </h2>

                <div className="mt-3 space-y-4">
                  {mes.days.map((dia) => (
                    <div key={dia.date.toISOString()}>
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={cn(
                            'text-xs font-semibold',
                            isToday(dia.date) ? 'text-brand-700' : 'text-ink',
                          )}
                        >
                          {rotuloDia(dia.date)}
                        </h3>
                        <button
                          type="button"
                          onClick={() => openCreateDrawer(dia.date)}
                          aria-label={`Criar ensaio em ${formatDayLong(dia.date)}`}
                          className="grid size-6 place-items-center rounded-full text-muted transition hover:bg-slate-100 hover:text-brand-700"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>

                      <ul className="mt-1.5 space-y-1.5">
                        {dia.items.map((appointment) => {
                          const cliente = appointment.clienteId
                            ? clientesById.get(appointment.clienteId)
                            : undefined
                          const pacote = pacotesById.get(appointment.pacoteId)
                          const nome =
                            cliente?.nome ??
                            appointment.contato?.nome ??
                            'Reserva sem cliente'
                          const status = STATUS_META[appointment.status]
                          const financeiro = paymentStateOf(appointment)
                          const contrato = contratosPorAgendamento.get(
                            appointment.id,
                          )
                          const etapa = etapaDoEnsaio(appointment, contrato)
                          const detalhe =
                            contrato && etapa === 'aguardando_cliente'
                              ? detalheAguardandoCliente(contrato)
                              : null

                          return (
                            <li key={appointment.id}>
                              <button
                                type="button"
                                title={`${nome} · ${pacote?.nome ?? 'Pacote'} · ${status.label}`}
                                onClick={() =>
                                  openAppointmentDrawer(appointment.id)
                                }
                                className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 text-left transition hover:border-slate-300 hover:bg-slate-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                              >
                                <span className="tabular w-11 shrink-0 text-xs font-semibold text-ink">
                                  {formatTime(appointment.dataHoraInicio)}
                                </span>
                                <span
                                  className="size-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: pacote?.corHex ?? '#64748b',
                                  }}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0 flex-1">
                                  <span
                                    className={cn(
                                      'block truncate text-sm font-medium text-ink',
                                      appointment.status === 'cancelado' &&
                                        'line-through opacity-60',
                                    )}
                                  >
                                    {nome}
                                  </span>
                                  <span className="block truncate text-[11px] text-muted">
                                    {pacote?.nome ?? 'Pacote'} · {appointment.local}
                                  </span>
                                  {etapa ? (
                                    <span className="mt-0.5 block truncate text-[10px] font-medium text-brand-700">
                                      {ETAPA_CONTRATO_META[etapa].label}
                                      {detalhe
                                        ? ` · ${DETALHE_AGUARDANDO_CLIENTE_LABEL[detalhe]}`
                                        : ''}
                                    </span>
                                  ) : null}
                                </span>
                                <span className="flex shrink-0 flex-col items-end gap-0.5">
                                  <Badge className={status.badge}>{status.label}</Badge>
                                  <span
                                    className={cn(
                                      'hidden text-[10px] font-medium sm:block',
                                      PAYMENT_TEXT[financeiro],
                                    )}
                                  >
                                    {PAYMENT_STATE_LABEL[financeiro]}
                                  </span>
                                </span>
                              </button>
                            </li>
                          )
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
