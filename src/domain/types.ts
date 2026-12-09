import type { PagamentoEntrada, PagamentoSaldo, PagamentoStatus } from './payments'

export type CalendarView = 'month' | 'week' | 'day' | 'list'

export type AgendamentoStatus = 'reservado' | 'confirmado' | 'realizado' | 'cancelado'

export type ClienteOrigem =
  | 'instagram'
  | 'indicacao'
  | 'google'
  | 'whatsapp'
  | 'site'
  | 'contrato'
  | 'outro'

export interface FaixaFotoExtra {
  /** Quantidade minima de fotos extras em que a faixa passa a valer. */
  quantidadeMinima: number
  valorUnitario: number
}

export interface PromocaoPacote {
  ativa: boolean
  /** Valor total do pacote durante a promoção. */
  valorPromocional: number
  validaAte?: string
  rotulo?: string
}

export interface PacoteFotografico {
  id: string
  nome: string
  duracaoMinutos: number
  valor: number
  descricao: string
  corHex: string
  itensInclusos: string[]
  ativo: boolean
  /** Quantidade de fotos inclusas no pacote. */
  quantidadeFotosInclusas: number
  /** Quantas dessas fotos ja sao entregues editadas. */
  quantidadeFotosProntasInclusas?: number
  /** Quantas passam pela selecao e depois pela edicao. */
  quantidadeFotosSelecionaveis?: number
  /** Quantidade de vídeos inclusos no pacote. */
  quantidadeVideosInclusos: number
  /** Valor cobrado por cada foto adicional. */
  valorFotoExtra: number
  /** Faixas progressivas opcionais da foto extra. */
  faixasFotoExtra?: FaixaFotoExtra[]
  promocao?: PromocaoPacote
  createdAt: string
  updatedAt: string
}

/**
 * Condições comerciais congeladas no momento da venda.
 * Protege o ensaio de alterações posteriores no catálogo de pacotes.
 */
export interface CondicoesPacote {
  quantidadeFotosInclusas: number
  quantidadeFotosProntasInclusas?: number
  quantidadeVideosInclusos: number
  valorFotoExtra: number
  faixasFotoExtra?: FaixaFotoExtra[]
  valorTabela: number
  promocaoAplicada?: {
    valorPromocional: number
    rotulo?: string
  }
}

export interface Cliente {
  id: string
  nome: string
  whatsapp: string
  email?: string
  documento?: string
  tipoDocumento?: 'rg' | 'cpf'
  cidade?: string
  origem: ClienteOrigem
  observacoes?: string
  createdAt: string
  updatedAt: string
}

export interface ContatoReserva {
  nome?: string
  whatsapp?: string
}

export interface AgendamentoEnsaio {
  id: string
  /** Pode ficar vazio até o cliente aceitar o contrato. */
  clienteId?: string
  contato?: ContatoReserva
  contratoId?: string
  pacoteId: string
  /** ISO 8601 string (UTC). */
  dataHoraInicio: string
  /** ISO 8601 string (UTC). */
  dataHoraFim: string
  local: string
  status: AgendamentoStatus
  observacoes?: string
  /** Valor total do pacote/ensaio (inclui a taxa de deslocamento repassada). */
  valorAcordado: number
  /** Taxa de deslocamento do ensaio; zero quando não há cobrança. */
  taxaDeslocamento?: number
  /** `true` quando a taxa foi repassada ao cliente. */
  taxaDeslocamentoRepassada?: boolean
  /** Justificativa registrada quando o ensaio é cancelado. */
  cancelamentoMotivo?: string
  /** ISO 8601 string (UTC) do cancelamento. */
  canceladoEm?: string
  /** Quem registrou o cancelamento. */
  canceladoPor?: string
  valorEntrada: number
  percentualEntrada: number
  saldoRestante: number
  pagamentoEntrada: PagamentoEntrada
  /** Saldo final recebido manualmente pelo staff. */
  pagamentoFinal?: PagamentoSaldo
  /** Campos derivados pelo backend para evitar regra duplicada no frontend. */
  statusEntrada: PagamentoStatus
  statusSaldoFinal: PagamentoStatus
  entradaQuitada: boolean
  saldoQuitado: boolean
  quitado: boolean
  valorRecebido: number
  valorPendente: number
  /** Snapshot das regras de mídia e preço de foto extra. */
  condicoesPacote?: CondicoesPacote

  // Pontos de extensão opcionais para os próximos módulos.
  financeiro?: {
    sinalStatus: 'nao_solicitado' | 'pendente' | 'recebido'
    sinalValor?: number
    linkPagamento?: string
  }
  /** Referência para a galeria do ensaio. */
  galeriaId?: string
  /** @deprecated Mantido apenas para compatibilidade com dados antigos. */
  galeria?: {
    status: 'nao_criada' | 'em_selecao' | 'entregue'
    linkSelecao?: string
  }
  lembretes?: {
    whatsappEnviadoEm?: string
  }

  createdAt: string
  updatedAt: string
}

/** Payloads aceitos pelas stores. */
export type PacoteDraft = Omit<PacoteFotografico, 'id' | 'createdAt' | 'updatedAt'>
export type ClienteDraft = Omit<Cliente, 'id' | 'createdAt' | 'updatedAt'>
export type AgendamentoDraft = Omit<
  AgendamentoEnsaio,
  | 'id'
  | 'createdAt'
  | 'updatedAt'
  | 'statusEntrada'
  | 'statusSaldoFinal'
  | 'entradaQuitada'
  | 'saldoQuitado'
  | 'quitado'
  | 'valorRecebido'
  | 'valorPendente'
>

export type AppointmentDrawerMode = 'create' | 'edit' | 'view'

export interface AppointmentDrawerState {
  mode: AppointmentDrawerMode | null
  appointmentId: string | null
  /** `yyyy-MM-dd` local date key used to pre-fill a new appointment. */
  defaultDate: string | null
  /** `HH:mm` used to pre-fill a new appointment. */
  defaultStartTime: string | null
  /** Optional existing client preselected when creating from the client list. */
  defaultClienteId: string | null
}

export type AgendaPaymentFilter =
  | 'entrada_pendente'
  | 'saldo_pendente'
  | 'quitado'

/** Intervalo padrão da visualização em lista da agenda. */
export type AgendaListRange = 'upcoming' | 'all'

/**
 * Etapa pendente do contrato de um ensaio.
 *
 * `sem_contrato` cobre reservas avulsas ou ensaios desvinculados de contrato.
 */
export type EtapaContrato =
  | 'rascunho'
  | 'aguardando_cliente'
  | 'comprovante_em_analise'
  | 'sem_contrato'

export interface AgendaFilters {
  /** Empty means every status is visible. */
  hiddenStatuses: AgendamentoStatus[]
  /** Empty means every package is visible. */
  hiddenPackageIds: string[]
  /** Empty means every financial state is visible. */
  hiddenPaymentStates: AgendaPaymentFilter[]
  /** Empty means every contract stage is visible. */
  hiddenEtapasContrato: EtapaContrato[]
}

/**
 * Indisponibilidade pontual cadastrada pela equipe.
 *
 * `inicio`/`fim` são instantes ISO para renderização e checagem de sobreposição;
 * `data`, `horaInicio` e `horaFim` vêm no fuso do estúdio para edição.
 */
export interface BloqueioAgenda {
  id: string
  inicio: string
  fim: string
  diaInteiro: boolean
  /** `yyyy-MM-dd` no fuso America/Sao_Paulo. */
  data: string
  /** `HH:mm` no fuso America/Sao_Paulo. */
  horaInicio: string
  /** `HH:mm` no fuso America/Sao_Paulo. */
  horaFim: string
  motivo: string
  createdAt: string
  updatedAt: string
}

export interface BloqueioAgendaDraft {
  /** `yyyy-MM-dd`. */
  data: string
  diaInteiro: boolean
  /** `HH:mm`, obrigatório quando `diaInteiro` é falso. */
  horaInicio?: string
  /** `HH:mm`, obrigatório quando `diaInteiro` é falso. */
  horaFim?: string
  motivo: string
}
