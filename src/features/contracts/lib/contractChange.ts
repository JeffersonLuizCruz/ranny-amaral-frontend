export type TipoAlteracaoContrato = 'nenhuma' | 'agenda' | 'comercial'

/**
 * Decide o caminho da alteração de um contrato aceito.
 *
 * <p>Agenda sozinha não exige novo aceite; qualquer mudança comercial gera um
 * novo contrato.
 */
export function classificarAlteracaoContrato(
  agendaFoiAlterada: boolean,
  comercialFoiAlterado: boolean,
): TipoAlteracaoContrato {
  if (!agendaFoiAlterada && !comercialFoiAlterado) return 'nenhuma'
  if (!comercialFoiAlterado) return 'agenda'
  return 'comercial'
}
