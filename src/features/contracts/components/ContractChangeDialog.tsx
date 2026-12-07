import { useEffect, useState } from 'react'
import { addMinutes } from 'date-fns'
import { CalendarClock, RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import type { AgendamentoEnsaio, CondicoesPacote } from '@/domain/types'
import type { Contrato } from '@/domain/contracts'
import { Button } from '@/shared/components/ui/Button'
import { Field, inputClass, selectClass, textareaClass } from '@/shared/components/ui/Field'
import { Modal } from '@/shared/components/ui/Modal'
import { formatBRL } from '@/shared/lib/currency'
import {
  combineDateAndTime,
  formatTimeValue,
  minutesBetween,
  toDateKey,
} from '@/shared/lib/date'
import { mensagemDeErro } from '@/shared/api/errors'
import { useToastStore } from '@/shared/store/toastStore'
import { useAppointmentStore } from '@/features/appointments/store/appointmentStore'
import { useClientStore } from '@/features/clients/store/clientStore'
import { usePackageStore } from '@/features/packages/store/packageStore'
import { useContractStore } from '@/features/contracts/store/contractStore'
import { useStudioStore } from '@/features/contracts/store/studioStore'
import { useTemplateStore } from '@/features/contracts/store/templateStore'
import { buildContractDraftFromAppointment } from '@/features/contracts/lib/contractBuilder'
import { classificarAlteracaoContrato } from '@/features/contracts/lib/contractChange'

interface ContractChangeDialogProps {
  contrato: Contrato
  open: boolean
  onClose: () => void
}

function percentual(valorTotal: number, valorEntrada: number): number {
  if (valorTotal <= 0) return 0
  return Number(((valorEntrada / valorTotal) * 100).toFixed(2))
}

function dataHoraBase(contrato: Contrato, appointment?: AgendamentoEnsaio) {
  if (appointment) {
    return {
      dataHoraInicio: appointment.dataHoraInicio,
      dataHoraFim: appointment.dataHoraFim,
      local: appointment.local,
    }
  }
  return {
    dataHoraInicio: contrato.snapshot.agendamento?.dataHoraInicio ?? new Date().toISOString(),
    dataHoraFim: contrato.snapshot.agendamento?.dataHoraFim ?? new Date().toISOString(),
    local: contrato.snapshot.agendamento?.local ?? '',
  }
}

export function ContractChangeDialog({
  contrato,
  open,
  onClose,
}: ContractChangeDialogProps) {
  const navigate = useNavigate()
  const addToast = useToastStore((state) => state.addToast)
  const appointment = useAppointmentStore((state) =>
    state.appointments.find((item) => item.id === contrato.agendamentoId),
  )
  const pacotes = usePackageStore((state) => state.pacotes)
  const clientes = useClientStore((state) => state.clientes)
  const modelos = useTemplateStore((state) => state.modelos)
  const estudio = useStudioStore((state) => state.estudio)
  const alterarContrato = useContractStore((state) => state.alterarContrato)
  const remarcarContrato = useContractStore((state) => state.remarcarContrato)

  const base = dataHoraBase(contrato, appointment)
  const inicioBase = new Date(base.dataHoraInicio)
  const duracaoBase = Math.max(
    15,
    minutesBetween(base.dataHoraInicio, base.dataHoraFim),
  )

  const [pacoteId, setPacoteId] = useState(contrato.pacoteId ?? '')
  const [valorTotal, setValorTotal] = useState(contrato.valorTotal)
  const [valorEntrada, setValorEntrada] = useState(contrato.valorEntrada)
  const [data, setData] = useState(
    Number.isNaN(inicioBase.getTime()) ? '' : toDateKey(inicioBase),
  )
  const [horaInicio, setHoraInicio] = useState(
    Number.isNaN(inicioBase.getTime()) ? '09:00' : formatTimeValue(inicioBase),
  )
  const [duracaoMinutos, setDuracaoMinutos] = useState(String(duracaoBase))
  const [local, setLocal] = useState(base.local)
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!open) return
    const atual = dataHoraBase(contrato, appointment)
    const inicio = new Date(atual.dataHoraInicio)
    setPacoteId(contrato.pacoteId ?? '')
    setValorTotal(contrato.valorTotal)
    setValorEntrada(contrato.valorEntrada)
    setData(Number.isNaN(inicio.getTime()) ? '' : toDateKey(inicio))
    setHoraInicio(Number.isNaN(inicio.getTime()) ? '09:00' : formatTimeValue(inicio))
    setDuracaoMinutos(
      String(Math.max(15, minutesBetween(atual.dataHoraInicio, atual.dataHoraFim))),
    )
    setLocal(atual.local)
    setMotivo('')
  }, [appointment, contrato, open])

  const taxaRepassada =
    appointment?.taxaDeslocamentoRepassada ? (appointment.taxaDeslocamento ?? 0) : 0
  const valorBasePacote = (valorPacote: number) => valorPacote + taxaRepassada

  const pacoteSelecionado = pacotes.find((item) => item.id === pacoteId)
  const valorPago = contrato.valorRecebido
  const entradaOriginal =
    contrato.valorRecebido > 0
      ? Math.min(contrato.valorRecebido, contrato.valorTotal)
      : contrato.valorEntrada
  const entradaTransferida =
    valorPago > 0
      ? Math.min(valorPago, valorTotal)
      : Math.min(valorEntrada, valorTotal)
  const saldoRestante = Math.max(0, valorTotal - entradaTransferida)
  const excedente = Math.max(0, valorPago - valorTotal)

  const handlePacoteChange = (novoPacoteId: string) => {
    setPacoteId(novoPacoteId)
    const pacote = pacotes.find((item) => item.id === novoPacoteId)
    if (!pacote) return
    const total = valorBasePacote(pacote.valor)
    setValorTotal(total)
    setValorEntrada(
      Number(((total * estudio.percentualEntradaPadrao) / 100).toFixed(2)),
    )
  }

  const handleSubmit = async () => {
    if (!appointment) {
      addToast('O agendamento vinculado ao contrato não foi encontrado.')
      return
    }
    if (!data || !horaInicio || !local.trim()) {
      addToast('Informe a data, o horário e o local do ensaio.')
      return
    }
    const duracao = Number(duracaoMinutos)
    if (!Number.isFinite(duracao) || duracao < 15) {
      addToast('A duração mínima é de 15 minutos.')
      return
    }

    const inicio = combineDateAndTime(data, horaInicio)
    if (Number.isNaN(inicio.getTime())) {
      addToast('Informe uma data e um horário válidos.')
      return
    }
    const fim = addMinutes(inicio, duracao)

    const baseAtual = dataHoraBase(contrato, appointment)
    const inicioAtual = new Date(baseAtual.dataHoraInicio)
    const mesmaAgenda =
      data === toDateKey(inicioAtual) &&
      horaInicio === formatTimeValue(inicioAtual) &&
      duracao === duracaoBase &&
      local.trim() === baseAtual.local.trim()
    const pacoteAtual = contrato.pacoteId ?? appointment.pacoteId
    const pacoteNovo = pacoteSelecionado?.id ?? pacoteId
    const mesmoComercial =
      pacoteNovo === pacoteAtual &&
      valorTotal === contrato.valorTotal &&
      entradaTransferida === entradaOriginal
    const tipoAlteracao = classificarAlteracaoContrato(!mesmaAgenda, !mesmoComercial)

    if (tipoAlteracao === 'nenhuma') {
      addToast('Nenhuma alteração informada.')
      return
    }

    if (tipoAlteracao === 'agenda') {
      setSalvando(true)
      try {
        await remarcarContrato(contrato.id, motivo.trim(), {
          dataHoraInicio: inicio.toISOString(),
          dataHoraFim: fim.toISOString(),
          local: local.trim(),
        })
        addToast(
          'Atendimento remarcado. O contrato continua válido e o cliente não precisa aceitar novamente.',
        )
        onClose()
      } catch (error) {
        addToast(mensagemDeErro(error))
      } finally {
        setSalvando(false)
      }
      return
    }

    if (!pacoteSelecionado) {
      addToast('Selecione o pacote.')
      return
    }
    if (!motivo.trim()) {
      addToast('Informe o motivo da alteração de pacote ou valores.')
      return
    }

    const template =
      modelos.find((item) => item.id === contrato.modeloId) ??
      modelos.find((item) => item.ativo) ??
      modelos[0]
    if (!template) {
      addToast('Nenhum modelo de contrato ativo foi encontrado.')
      return
    }

    const cliente = appointment.clienteId
      ? clientes.find((item) => item.id === appointment.clienteId)
      : undefined

    const condicoes: CondicoesPacote = {
      quantidadeFotosInclusas: pacoteSelecionado.quantidadeFotosInclusas,
      quantidadeFotosProntasInclusas:
        pacoteSelecionado.quantidadeFotosProntasInclusas ?? 0,
      quantidadeVideosInclusos: pacoteSelecionado.quantidadeVideosInclusos,
      valorFotoExtra: pacoteSelecionado.valorFotoExtra,
      valorTabela: pacoteSelecionado.valor,
      faixasFotoExtra: pacoteSelecionado.faixasFotoExtra ?? [],
    }

    const appointmentAtualizado: AgendamentoEnsaio = {
      ...appointment,
      pacoteId: pacoteSelecionado.id,
      valorAcordado: valorTotal,
      valorEntrada: entradaTransferida,
      percentualEntrada: percentual(valorTotal, entradaTransferida),
      saldoRestante,
      condicoesPacote: condicoes,
      dataHoraInicio: inicio.toISOString(),
      dataHoraFim: fim.toISOString(),
      local: local.trim(),
    }

    const draft = buildContractDraftFromAppointment({
      numero: 'PREVIA',
      appointment: appointmentAtualizado,
      pacote: pacoteSelecionado,
      cliente,
      studio: estudio,
      template,
    })

    setSalvando(true)
    try {
      const novo = await alterarContrato(contrato.id, motivo.trim(), draft, {
        dataHoraInicio: inicio.toISOString(),
        dataHoraFim: fim.toISOString(),
        local: local.trim(),
      })
      addToast('Contrato alterado. Gere o link do novo contrato e envie ao cliente.')
      onClose()
      navigate(`/contratos/${novo.id}`)
    } catch (error) {
      addToast(mensagemDeErro(error))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Alterar contrato assinado"
      description="Mudanças de data, horário ou local mantêm o contrato atual e não exigem novo aceite. Mudanças de pacote ou valores geram um novo contrato e exigem novo aceite."
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-line bg-canvas/60 p-3 text-xs text-muted">
          <p>
            Contrato atual: <strong className="text-ink">{contrato.numero}</strong>
          </p>
          <p>
            Total atual: <strong className="text-ink">{formatBRL(contrato.valorTotal)}</strong>
          </p>
          <p>
            Valor já pago a transferir:{' '}
            <strong className="text-ink">{formatBRL(valorPago)}</strong>
          </p>
        </div>

        <section className="space-y-3 rounded-xl border border-line p-3">
          <div className="flex items-center gap-2">
            <RefreshCw className="size-4 text-muted" />
            <h3 className="text-sm font-semibold text-ink">Pacote e valores</h3>
          </div>
          <p className="text-[11px] text-muted">
            Mudar pacote ou valores gera um novo contrato e exige novo aceite.
          </p>

          <Field label="Pacote" htmlFor="alteracao-pacote">
            <select
              id="alteracao-pacote"
              className={selectClass}
              value={pacoteId}
              onChange={(event) => handlePacoteChange(event.target.value)}
            >
              <option value="">Selecione</option>
              {pacotes.map((pacote) => (
                <option key={pacote.id} value={pacote.id}>
                  {pacote.nome}
                </option>
              ))}
            </select>
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Valor total" htmlFor="alteracao-total">
              <input
                id="alteracao-total"
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                value={valorTotal}
                onChange={(event) => setValorTotal(Number(event.target.value) || 0)}
              />
            </Field>

            <Field
              label="Entrada"
              htmlFor="alteracao-entrada"
              hint={
                valorPago > 0
                  ? 'A entrada será o valor já pago, transferido do contrato anterior.'
                  : undefined
              }
            >
              <input
                id="alteracao-entrada"
                type="number"
                min={0}
                step="0.01"
                className={inputClass}
                value={entradaTransferida}
                disabled={valorPago > 0}
                onChange={(event) => setValorEntrada(Number(event.target.value) || 0)}
              />
            </Field>
          </div>

          <div className="rounded-xl border border-line bg-canvas/60 p-3 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-muted">Entrada/crédito aplicado</span>
              <strong className="text-ink">{formatBRL(entradaTransferida)}</strong>
            </div>
            <div className="mt-1 flex justify-between gap-2">
              <span className="text-muted">Saldo restante</span>
              <strong className="text-ink">{formatBRL(saldoRestante)}</strong>
            </div>
            {excedente > 0 ? (
              <p className="mt-2 font-medium text-amber-700">
                Excedente de {formatBRL(excedente)} para reembolso ou crédito manual.
              </p>
            ) : null}
          </div>
        </section>

        <section className="space-y-3 rounded-xl border border-line p-3">
          <div className="flex items-center gap-2">
            <CalendarClock className="size-4 text-muted" />
            <h3 className="text-sm font-semibold text-ink">Data, horário e local</h3>
          </div>
          <p className="text-[11px] text-emerald-700">
            Mudar apenas data, horário ou local mantém o contrato atual e não exige
            novo aceite.
          </p>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Data" htmlFor="alteracao-data">
              <input
                id="alteracao-data"
                type="date"
                className={inputClass}
                value={data}
                onChange={(event) => setData(event.target.value)}
              />
            </Field>
            <Field label="Início" htmlFor="alteracao-hora">
              <input
                id="alteracao-hora"
                type="time"
                step={300}
                className={inputClass}
                value={horaInicio}
                onChange={(event) => setHoraInicio(event.target.value)}
              />
            </Field>
            <Field label="Duração (min)" htmlFor="alteracao-duracao">
              <input
                id="alteracao-duracao"
                type="number"
                min={15}
                step={15}
                className={inputClass}
                value={duracaoMinutos}
                onChange={(event) => setDuracaoMinutos(event.target.value)}
              />
            </Field>
          </div>

          <Field label="Local do ensaio" htmlFor="alteracao-local">
            <input
              id="alteracao-local"
              className={inputClass}
              value={local}
              onChange={(event) => setLocal(event.target.value)}
            />
          </Field>
        </section>

        <div className="rounded-xl border border-line bg-canvas/60 p-3 text-xs text-muted">
          <p>
            <strong className="text-ink">Só agenda:</strong> o contrato atual é
            mantido e o cliente não precisa aceitar novamente.
          </p>
          <p className="mt-1">
            <strong className="text-ink">Pacote ou valores:</strong> um novo
            contrato é gerado, o atual fica substituído e o cliente precisa aceitar
            novamente.
          </p>
        </div>

        <Field
          label="Motivo ou observação"
          htmlFor="alteracao-motivo"
          hint="Opcional na remarcação; obrigatório ao alterar pacote ou valores."
        >
          <textarea
            id="alteracao-motivo"
            className={textareaClass}
            maxLength={1000}
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            placeholder="Ex.: cliente pediu para remarcar o ensaio."
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="ghost" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={salvando}>
            <RefreshCw className="size-4" />
            {salvando ? 'Salvando…' : 'Salvar alteração'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
