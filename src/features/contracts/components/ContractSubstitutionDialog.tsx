import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

import type { CondicoesPacote, AgendamentoEnsaio } from '@/domain/types'
import type { Contrato } from '@/domain/contracts'
import { Button } from '@/shared/components/ui/Button'
import { Field, inputClass, selectClass, textareaClass } from '@/shared/components/ui/Field'
import { Modal } from '@/shared/components/ui/Modal'
import { formatBRL } from '@/shared/lib/currency'
import { mensagemDeErro } from '@/shared/api/errors'
import { useToastStore } from '@/shared/store/toastStore'
import { useAppointmentStore } from '@/features/appointments/store/appointmentStore'
import { useClientStore } from '@/features/clients/store/clientStore'
import { usePackageStore } from '@/features/packages/store/packageStore'
import { useContractStore } from '@/features/contracts/store/contractStore'
import { useStudioStore } from '@/features/contracts/store/studioStore'
import { useTemplateStore } from '@/features/contracts/store/templateStore'
import { buildContractDraftFromAppointment } from '@/features/contracts/lib/contractBuilder'

interface ContractSubstitutionDialogProps {
  contrato: Contrato
  open: boolean
  onClose: () => void
}

function percentual(valorTotal: number, valorEntrada: number): number {
  if (valorTotal <= 0) return 0
  return Number(((valorEntrada / valorTotal) * 100).toFixed(2))
}

export function ContractSubstitutionDialog({
  contrato,
  open,
  onClose,
}: ContractSubstitutionDialogProps) {
  const navigate = useNavigate()
  const addToast = useToastStore((state) => state.addToast)
  const appointment = useAppointmentStore((state) =>
    state.appointments.find((item) => item.id === contrato.agendamentoId),
  )
  const pacotes = usePackageStore((state) => state.pacotes)
  const clientes = useClientStore((state) => state.clientes)
  const modelos = useTemplateStore((state) => state.modelos)
  const estudio = useStudioStore((state) => state.estudio)
  const substituirContrato = useContractStore((state) => state.substituirContrato)

  const pacoteAtual = pacotes.find((item) => item.id === contrato.pacoteId)
  const taxaRepassada =
    appointment?.taxaDeslocamentoRepassada ? (appointment.taxaDeslocamento ?? 0) : 0
  const valorBasePacote = (valorPacote: number) => valorPacote + taxaRepassada
  const [pacoteId, setPacoteId] = useState(contrato.pacoteId ?? '')
  const pacoteSelecionado = pacotes.find((item) => item.id === pacoteId)
  const [valorTotal, setValorTotal] = useState(
    pacoteAtual ? valorBasePacote(pacoteAtual.valor) : contrato.valorTotal,
  )
  const [valorEntrada, setValorEntrada] = useState(() => {
    const total = pacoteAtual ? valorBasePacote(pacoteAtual.valor) : contrato.valorTotal
    return Number(((total * estudio.percentualEntradaPadrao) / 100).toFixed(2))
  })
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)

  const valorPago = contrato.valorRecebido
  const entradaTransferida =
    valorPago > 0 ? Math.min(valorPago, valorTotal) : Math.min(valorEntrada, valorTotal)
  const saldoRestante = Math.max(0, valorTotal - entradaTransferida)
  const excedente = Math.max(0, valorPago - valorTotal)

  const handlePacoteChange = (novoPacoteId: string) => {
    setPacoteId(novoPacoteId)
    const pacote = pacotes.find((item) => item.id === novoPacoteId)
    if (!pacote) return
    const total = valorBasePacote(pacote.valor)
    setValorTotal(total)
    setValorEntrada(Number(((total * estudio.percentualEntradaPadrao) / 100).toFixed(2)))
  }

  const handleSubmit = async () => {
    if (!appointment) {
      addToast('O agendamento vinculado ao contrato não foi encontrado.')
      return
    }
    if (!pacoteSelecionado) {
      addToast('Selecione o novo pacote.')
      return
    }
    if (!motivo.trim()) {
      addToast('Informe o motivo da substituição.')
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
      quantidadeFotosProntasInclusas: pacoteSelecionado.quantidadeFotosProntasInclusas ?? 0,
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
      const novo = await substituirContrato(contrato.id, motivo.trim(), draft)
      addToast('Contrato substituído. Gere o link do novo contrato e envie ao cliente.')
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
      title="Substituir contrato"
      description="O contrato atual será preservado como substituído. O novo contrato será criado no mesmo agendamento."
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

        <Field label="Novo pacote" htmlFor="substituicao-pacote">
          <select
            id="substituicao-pacote"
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
          <Field label="Novo valor total" htmlFor="substituicao-total">
            <input
              id="substituicao-total"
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
            htmlFor="substituicao-entrada"
            hint={
              valorPago > 0
                ? 'A entrada será o valor já pago, transferido do contrato anterior.'
                : undefined
            }
          >
            <input
              id="substituicao-entrada"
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

        <Field label="Motivo da substituição" htmlFor="substituicao-motivo">
          <textarea
            id="substituicao-motivo"
            className={textareaClass}
            maxLength={1000}
            value={motivo}
            onChange={(event) => setMotivo(event.target.value)}
            placeholder="Ex.: cliente optou por um pacote com mais fotos."
          />
        </Field>

        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="ghost" onClick={onClose} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="button" onClick={handleSubmit} disabled={salvando}>
            <RefreshCw className="size-4" />
            {salvando ? 'Substituindo…' : 'Substituir contrato'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}
