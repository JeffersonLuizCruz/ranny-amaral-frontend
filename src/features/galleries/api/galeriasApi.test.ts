import { beforeEach, describe, expect, it, vi } from 'vitest'

const { get, post } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
}))

vi.mock('@/shared/api/httpClient', () => {
  class ApiError extends Error {
    readonly status: number
    readonly codigo: string

    constructor(
      payload: { status?: number; codigo?: string; mensagem?: string } | null,
      status: number,
    ) {
      super(payload?.mensagem ?? 'Erro inesperado na API.')
      this.name = 'ApiError'
      this.status = payload?.status ?? status
      this.codigo = payload?.codigo ?? 'ERRO_API'
    }
  }

  return {
    ApiError,
    http: { get, post },
    apiUrl: (path: string) => `/api/v1${path}`,
  }
})

import { ApiError } from '@/shared/api/httpClient'
import {
  buscarGaleriaDoEnsaio,
  entregarGaleria,
  listarGalerias,
  prepararDownloadSelecao,
  removerMidias,
  urlZipPublico,
} from '@/features/galleries/api/galeriasApi'

function galeriaDto(overrides: Record<string, unknown> = {}) {
  return {
    id: 'galeria-1',
    agendamentoId: 'ag-1',
    contratoId: null,
    clienteId: null,
    clienteNome: 'Marina',
    pacoteNome: null,
    pacoteCorHex: null,
    status: 'aguardando_upload',
    fotosInclusas: 10,
    fotosProntasInclusas: 0,
    fotosSelecionaveis: 10,
    cotasEntregaDefinidas: false,
    videosInclusos: 0,
    valorFotoExtra: 50,
    faixasFotoExtra: null,
    totalFotos: 10,
    totalVideos: 0,
    fotosDisponiveis: 10,
    videosDisponiveis: 0,
    rawLiberado: false,
    rawLiberadoEm: null,
    rawLiberadoPor: null,
    zipBaixadoEm: null,
    zipConcluidoEm: null,
    expurgoStatus: 'nenhum',
    expurgoSolicitadoEm: null,
    expurgoEfetivadoEm: null,
    bytesExpurgados: 0,
    capaUrl: null,
    createdAt: '2026-11-01T10:00:00.000Z',
    updatedAt: '2026-11-10T12:00:00.000Z',
    ...overrides,
  }
}

describe('urlZipPublico', () => {
  it.each(['editada', 'original'] as const)(
    'monta a URL do ZIP com a versão %s',
    (versao) => {
      expect(urlZipPublico('tok-1', versao)).toBe(
        `/api/v1/public/galerias/tok-1/download-zip?versao=${versao}`,
      )
    },
  )
})

describe('listarGalerias', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('envia o filtro baixada e mapeia a data do ZIP baixado', async () => {
    get.mockResolvedValue({
      itens: [
        {
          id: 'galeria-1',
          agendamentoId: 'ag-1',
          contratoId: null,
          clienteId: null,
          clienteNome: 'Marina',
          status: 'entregue',
          fotosInclusas: 10,
          videosInclusos: 0,
          valorFotoExtra: 50,
          faixasFotoExtra: null,
          totalFotos: 10,
          totalVideos: 0,
          fotosDisponiveis: 10,
          videosDisponiveis: 0,
          rawLiberado: false,
          rawLiberadoEm: null,
          rawLiberadoPor: null,
          zipBaixadoEm: '2026-11-10T12:00:00.000Z',
          capaUrl: null,
          createdAt: '2026-11-01T10:00:00.000Z',
          updatedAt: '2026-11-10T12:00:00.000Z',
        },
      ],
      pagina: 0,
      tamanho: 12,
      totalItens: 1,
      totalPaginas: 1,
      temAnterior: false,
      temProxima: false,
    })

    const pagina = await listarGalerias({ baixada: true, pagina: 0, tamanho: 12 })

    expect(get).toHaveBeenCalledWith('/galerias?baixada=true&pagina=0&tamanho=12')
    expect(pagina.itens[0].zipBaixadoEm).toBe('2026-11-10T12:00:00.000Z')
  })
})

describe('buscarGaleriaDoEnsaio', () => {
  beforeEach(() => {
    get.mockReset()
  })

  it('busca pelo agendamento e devolve o detalhe', async () => {
    get.mockResolvedValue({
      galeria: galeriaDto(),
      links: [],
      selecao: null,
      extras: null,
      pedidosExtras: [],
      resumoExtras: null,
      historico: [],
    })

    const detalhe = await buscarGaleriaDoEnsaio('ag-1')

    expect(get).toHaveBeenCalledWith('/galerias/por-agendamento/ag-1')
    expect(detalhe?.galeria.agendamentoId).toBe('ag-1')
  })

  it('devolve null quando o ensaio ainda não tem galeria', async () => {
    get.mockRejectedValue(
      new ApiError(
        {
          status: 404,
          codigo: 'RECURSO_NAO_ENCONTRADO',
          mensagem: 'Galeria não encontrada.',
        },
        404,
      ),
    )

    await expect(buscarGaleriaDoEnsaio('ag-1')).resolves.toBeNull()
  })

  it('propaga 404 de rota inexistente e outros erros', async () => {
    const erro = new ApiError(
      { status: 404, codigo: 'NAO_ENCONTRADO', mensagem: 'Recurso não encontrado.' },
      404,
    )
    get.mockRejectedValue(erro)

    await expect(buscarGaleriaDoEnsaio('ag-1')).rejects.toBe(erro)
  })
})

describe('removerMidias', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('envia o lote de fotos para o endpoint de remoção', async () => {
    const resposta = {
      quantidadeRemovida: 2,
      quantidadeIgnorada: 0,
      bytesLiberados: 2048,
    }
    post.mockResolvedValue(resposta)

    await expect(removerMidias('galeria-1', ['foto-1', 'foto-2'])).resolves.toEqual(
      resposta,
    )
    expect(post).toHaveBeenCalledWith('/galerias/galeria-1/midias/remover', {
      midiaIds: ['foto-1', 'foto-2'],
    })
  })
})

describe('entregarGaleria', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('libera e publica a entrega em uma única chamada', async () => {
    post.mockResolvedValue({
      link: {
        id: 'link-1',
        tipo: 'galeria',
        token: 'tok-entrega',
        status: 'ativo',
        expiraEm: '2027-02-25T12:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      liberadasAgora: 2,
      totalLiberado: 3,
      totalSelecionado: 3,
      jaPublicada: false,
    })

    await expect(entregarGaleria('galeria-1')).resolves.toEqual({
      token: 'tok-entrega',
      expiraEm: '2027-02-25T12:00:00.000Z',
      liberadasAgora: 2,
      totalLiberado: 3,
      totalSelecionado: 3,
      jaPublicada: false,
    })
    expect(post).toHaveBeenCalledWith('/galerias/galeria-1/entrega/entregar')
  })
})

describe('prepararDownloadSelecao', () => {
  beforeEach(() => {
    post.mockReset()
  })

  it('solicita o token do ZIP de fotos selecionadas ao backend', async () => {
    const resposta = {
      url: '/public/galerias/downloads/abc/selecao.zip',
      expiraEm: '2026-01-01T00:10:00.000Z',
      quantidade: 3,
    }
    post.mockResolvedValue(resposta)

    await expect(prepararDownloadSelecao('galeria-1')).resolves.toEqual(resposta)
    expect(post).toHaveBeenCalledWith('/galerias/galeria-1/selecao/download')
  })
})
