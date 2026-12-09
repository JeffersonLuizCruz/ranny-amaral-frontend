import type { Contrato } from './contracts'

/**
 * Fila operacional do contrato.
 *
 * Cada valor representa o próximo passo de uma pendência. As filas são
 * mutuamente exclusivas para que o mesmo contrato não apareça em duas listas.
 */
export type ContratoSituacao =
  | 'todos'
  | 'rascunho'
  | 'aguardando_cliente'
  | 'comprovante_em_analise'

export interface SituacaoContratoMeta {
  label: string
  description: string
}

export const SITUACAO_CONTRATO_META: Record<
  ContratoSituacao,
  SituacaoContratoMeta
> = {
  todos: {
    label: 'Todos',
    description: 'Todos os contratos, independentemente da pendência.',
  },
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
    label: 'Comprovantes para aprovar',
    description: 'O cliente enviou o comprovante e aguarda a sua aprovação.',
  },
}

export const SITUACOES_CONTRATO: ContratoSituacao[] = [
  'todos',
  'rascunho',
  'aguardando_cliente',
  'comprovante_em_analise',
]

/** Contrato ainda sem link de aceite gerado. */
export function contratoEmRascunho(contrato: Contrato): boolean {
  return contrato.statusAceite === 'rascunho'
}

/**
 * Comprovante enviado, ainda não aprovado e sem rejeição registrada.
 * É a única situação que depende de uma ação do staff.
 */
export function contratoComComprovanteEmAnalise(contrato: Contrato): boolean {
  return (
    contrato.statusEntrada === 'pendente' &&
    Boolean(contrato.pagamento.comprovante) &&
    !contrato.pagamento.rejeicao
  )
}

/**
 * Contrato aguardando o cliente aceitar (link pendente ou expirado).
 * Um comprovante em análise tem prioridade e não entra nesta fila.
 */
export function contratoAguardandoAceite(contrato: Contrato): boolean {
  return (
    (contrato.statusAceite === 'pendente' ||
      contrato.statusAceite === 'expirado') &&
    !contratoComComprovanteEmAnalise(contrato)
  )
}

/**
 * Contrato já aceito com entrada pendente e sem comprovante aguardando análise.
 * Inclui comprovante rejeitado, que precisa ser reenviado pelo cliente.
 */
export function contratoComEntradaEmAberto(contrato: Contrato): boolean {
  return (
    contrato.statusAceite === 'aceito' &&
    contrato.statusEntrada === 'pendente' &&
    !contratoComComprovanteEmAnalise(contrato)
  )
}

/**
 * Aguardando o cliente: ainda não assinou, ou assinou e não anexou o
 * comprovante de entrada. Rascunhos ficam fora desta fila.
 */
export function contratoAguardandoCliente(contrato: Contrato): boolean {
  return (
    !contratoEmRascunho(contrato) &&
    (contratoAguardandoAceite(contrato) || contratoComEntradaEmAberto(contrato))
  )
}

export function contratoPertenceSituacao(
  contrato: Contrato,
  situacao: ContratoSituacao,
): boolean {
  switch (situacao) {
    case 'todos':
      return true
    case 'rascunho':
      return contratoEmRascunho(contrato)
    case 'aguardando_cliente':
      return contratoAguardandoCliente(contrato)
    case 'comprovante_em_analise':
      return !contratoEmRascunho(contrato) &&
        contratoComComprovanteEmAnalise(contrato)
  }
}

export function filtrarContratosPorSituacao(
  contratos: Contrato[],
  situacao: ContratoSituacao,
): Contrato[] {
  if (situacao === 'todos') return contratos
  return contratos.filter((contrato) =>
    contratoPertenceSituacao(contrato, situacao),
  )
}

export interface ContagemSituacoesContrato {
  todos: number
  rascunho: number
  aguardando_cliente: number
  comprovante_em_analise: number
}

export function contarSituacoesContrato(
  contratos: Contrato[],
): ContagemSituacoesContrato {
  const contagem: ContagemSituacoesContrato = {
    todos: contratos.length,
    rascunho: 0,
    aguardando_cliente: 0,
    comprovante_em_analise: 0,
  }

  for (const contrato of contratos) {
    if (contratoEmRascunho(contrato)) {
      contagem.rascunho += 1
    } else if (contratoComComprovanteEmAnalise(contrato)) {
      contagem.comprovante_em_analise += 1
    } else if (contratoAguardandoCliente(contrato)) {
      contagem.aguardando_cliente += 1
    }
  }

  return contagem
}
