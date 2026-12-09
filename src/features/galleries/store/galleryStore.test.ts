import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { MidiaGaleria } from '@/domain/galleries'
import type { Pagina } from '@/shared/api/types'

const {
  listarMidias,
  listarGalerias,
  buscarGaleria,
  enviarVersaoEditada,
  reprocessarPendentes,
  removerMidias,
  entregarGaleria,
} = vi.hoisted(() => ({
  listarMidias: vi.fn(),
  listarGalerias: vi.fn(),
  buscarGaleria: vi.fn(),
  enviarVersaoEditada: vi.fn(),
  reprocessarPendentes: vi.fn(),
  removerMidias: vi.fn(),
  entregarGaleria: vi.fn(),
}))

vi.mock('@/features/galleries/api/galeriasApi', () => ({
  atualizarGaleriaNaLista: (_galerias: unknown[], atualizada: unknown) => [atualizada],
  buscarGaleria,
  confirmarExtras: vi.fn(),
  criarGaleria: vi.fn(),
  entregarGaleria,
  isentarExtras: vi.fn(),
  liberarEdicao: vi.fn(),
  listarGalerias,
  listarMidias,
  publicarEntrega: vi.fn(),
  publicarSelecao: vi.fn(),
  reabrirSelecao: vi.fn(),
  removerMidia: vi.fn(),
  removerMidias,
  reprocessarMidia: vi.fn(),
  reprocessarPendentes,
  revogarEntrega: vi.fn(),
}))

vi.mock('@/features/galleries/api/galeriaUploadApi', () => ({
  enviarMidia: vi.fn(),
  enviarVersaoEditada,
  removerVersaoEditada: vi.fn(),
}))

import { useGalleryStore } from '@/features/galleries/store/galleryStore'

function midia(id: string): MidiaGaleria {
  return {
    id,
    tipo: 'foto',
    nomeArquivo: `${id}.jpg`,
    mimeType: 'image/jpeg',
    tamanho: 1,
    status: 'original',
    finalidade: 'edicao',
    numero: 1,
    uploadedAt: '2026-01-01T00:00:00.000Z',
  }
}

function pagina(
  itens: MidiaGaleria[],
  paginaAtual: number,
  totalPaginas: number,
): Pagina<MidiaGaleria> {
  return {
    itens,
    pagina: paginaAtual,
    tamanho: 100,
    totalItens: totalPaginas * 100,
    totalPaginas,
    temAnterior: paginaAtual > 0,
    temProxima: paginaAtual < totalPaginas - 1,
  }
}

describe('galleryStore', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useGalleryStore.setState({
      galerias: [],
      paginaGalerias: null,
      filtrosAtuais: {},
      galeriaAtual: null,
      midias: [],
      carregando: false,
      carregandoDetalhe: false,
      erro: null,
    })
  })

  it('carrega todas as páginas de mídias respeitando o limite de 100', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'em_selecao',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias
      .mockResolvedValueOnce(pagina([midia('m1'), midia('m2')], 0, 2))
      .mockResolvedValueOnce(pagina([midia('m3')], 1, 2))

    await useGalleryStore.getState().carregarGaleria('g1')

    expect(listarMidias).toHaveBeenNthCalledWith(1, 'g1', 0, 100)
    expect(listarMidias).toHaveBeenNthCalledWith(2, 'g1', 1, 100)
    expect(useGalleryStore.getState().midias.map((item) => item.id)).toEqual([
      'm1',
      'm2',
      'm3',
    ])
  })

  it('reaproveita os filtros atuais ao recarregar sem argumentos', async () => {
    listarGalerias.mockResolvedValue({
      itens: [],
      pagina: 2,
      tamanho: 12,
      totalItens: 0,
      totalPaginas: 0,
      temAnterior: true,
      temProxima: false,
    })

    await useGalleryStore
      .getState()
      .carregarGalerias({ status: 'entregue', pagina: 2, tamanho: 12 })
    await useGalleryStore.getState().recarregar()

    expect(listarGalerias).toHaveBeenLastCalledWith({
      status: 'entregue',
      pagina: 2,
      tamanho: 12,
    })
  })

  it('reenfileira pendentes e recarrega a galeria', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'em_selecao',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias.mockResolvedValue(pagina([], 0, 0))
    reprocessarPendentes.mockResolvedValue({ quantidade: 3 })

    const quantidade = await useGalleryStore.getState().reprocessarPendentes('g1')

    expect(reprocessarPendentes).toHaveBeenCalledWith('g1')
    expect(buscarGaleria).toHaveBeenCalledWith('g1')
    expect(quantidade).toBe(3)
  })

  it('envia várias versões editadas e recarrega a galeria uma única vez', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'em_edicao',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias.mockResolvedValue(pagina([], 0, 0))
    enviarVersaoEditada.mockImplementation((_galeriaId: string, midiaId: string) =>
      Promise.resolve({ ...midia(midiaId), editadaDisponivel: true }),
    )

    const itens = ['m1', 'm2', 'm3'].map((midiaId) => ({
      midiaId,
      file: new File(['x'], `${midiaId}.jpg`, { type: 'image/jpeg' }),
    }))

    const resultados = await useGalleryStore
      .getState()
      .uploadVersoesEditadas('g1', itens)

    expect(enviarVersaoEditada).toHaveBeenCalledTimes(3)
    expect(resultados.every((resultado) => resultado.ok)).toBe(true)
    expect(listarMidias).toHaveBeenCalledTimes(1)
  })

  it('continua o lote quando uma versão falha', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'em_edicao',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias.mockResolvedValue(pagina([], 0, 0))
    enviarVersaoEditada
      .mockRejectedValueOnce(new Error('falha no upload'))
      .mockImplementation((_galeriaId: string, midiaId: string) =>
        Promise.resolve({ ...midia(midiaId), editadaDisponivel: true }),
      )

    const itens = ['m1', 'm2'].map((midiaId) => ({
      midiaId,
      file: new File(['x'], `${midiaId}.jpg`, { type: 'image/jpeg' }),
    }))

    const resultados = await useGalleryStore
      .getState()
      .uploadVersoesEditadas('g1', itens)

    expect(resultados.filter((resultado) => resultado.ok)).toHaveLength(1)
    expect(resultados.filter((resultado) => !resultado.ok)).toHaveLength(1)
  })

  it('remove um lote de fotos e recarrega a galeria', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'em_selecao',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias.mockResolvedValue(pagina([midia('m3')], 0, 1))
    removerMidias.mockResolvedValue({
      quantidadeRemovida: 2,
      quantidadeIgnorada: 0,
      bytesLiberados: 4096,
    })
    useGalleryStore.setState({ midias: [midia('m1'), midia('m2'), midia('m3')] })

    const resultado = await useGalleryStore
      .getState()
      .removeMedias('g1', ['m1', 'm2'])

    expect(removerMidias).toHaveBeenCalledWith('g1', ['m1', 'm2'])
    expect(resultado.quantidadeRemovida).toBe(2)
    expect(useGalleryStore.getState().midias.map((item) => item.id)).toEqual(['m3'])
  })

  it('entrega ao cliente em uma ação e recarrega a galeria', async () => {
    buscarGaleria.mockResolvedValue({
      galeria: {
        id: 'g1',
        agendamentoId: 'a1',
        status: 'entregue',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      links: [],
      historico: [],
    })
    listarMidias.mockResolvedValue(pagina([], 0, 0))
    entregarGaleria.mockResolvedValue({
      token: 'tok-entrega',
      liberadasAgora: 2,
      totalLiberado: 3,
      totalSelecionado: 3,
      jaPublicada: false,
    })

    const resultado = await useGalleryStore.getState().entregarAoCliente('g1')

    expect(entregarGaleria).toHaveBeenCalledWith('g1')
    expect(resultado.token).toBe('tok-entrega')
    expect(buscarGaleria).toHaveBeenCalledWith('g1')
  })
})
