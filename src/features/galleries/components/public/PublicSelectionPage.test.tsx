import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  consultarGaleriaPublica,
  baixarMidiaPublica,
  enviarSelecaoPublica,
} = vi.hoisted(() => ({
  consultarGaleriaPublica: vi.fn(),
  baixarMidiaPublica: vi.fn(),
  enviarSelecaoPublica: vi.fn(),
}))

vi.mock('@/features/galleries/api/galeriasApi', () => ({
  consultarGaleriaPublica,
  baixarMidiaPublica,
  enviarSelecaoPublica,
  validarZipPublico: vi.fn(),
  urlZipPublico: vi.fn(),
  toExtras: vi.fn(),
}))

import { PublicSelectionPage } from '@/features/galleries/components/public/PublicSelectionPage'

const midia = {
  id: 'm1',
  tipo: 'foto',
  nomeArquivo: 'foto.jpg',
  mimeType: 'image/jpeg',
  tamanho: 10,
  status: 'original',
  finalidade: 'edicao',
  numero: 1,
  uploadedAt: '2026-01-01T00:00:00.000Z',
  thumbUrl: 'https://storage/thumb.jpg',
  processamentoStatus: 'disponivel',
  liberadaEm: '2026-01-02T00:00:00.000Z',
  disponivelParaDownload: true,
  liberacaoAutomatica: true,
}

const videoMidia = {
  ...midia,
  id: 'v1',
  tipo: 'video',
  nomeArquivo: 'video.mp4',
  mimeType: 'video/mp4',
  thumbUrl: 'https://storage/video-thumb.jpg',
  originalUrl: 'https://storage/video.mp4',
}

const estadoPublico = {
  fase: 'selecao',
  fotosSelecionadas: 0,
  fotosLiberadas: 0,
  videosSelecionados: 0,
  videosLiberados: 0,
  estudioNome: 'Estúdio Teste',
  pacoteNome: 'Promocional Teste',
} as const

const galeria = {
  id: 'g1',
  agendamentoId: 'a1',
  status: 'em_selecao',
  fotosInclusas: 1,
  videosInclusos: 0,
  valorFotoExtra: 0,
  totalFotos: 1,
  totalVideos: 0,
  fotosDisponiveis: 1,
  videosDisponiveis: 0,
  rawLiberado: false,
  midias: [],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/selecao/tok-1']}>
      <Routes>
        <Route path="/selecao/:token" element={<PublicSelectionPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

const scrollIntoView = vi.fn()

describe('PublicSelectionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
      configurable: true,
      value: scrollIntoView,
    })
    // O jsdom não implementa os métodos nativos do <dialog>.
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '')
      },
    })
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function close(this: HTMLDialogElement) {
        this.removeAttribute('open')
      },
    })
  })

  it('renderiza a barra de envio fora do main', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria,
      midias: [midia],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    const botao = await screen.findByRole('button', {
      name: 'Enviar seleção',
    })
    expect(botao.closest('main')).toBeNull()
  })

  it('numera as fotos da esquerda para a direita', async () => {
    const fotos = [
      { ...midia, id: 'm3', numero: 3, nomeArquivo: 'foto-3.jpg' },
      { ...midia, id: 'm1', numero: 1, nomeArquivo: 'foto-1.jpg' },
      { ...midia, id: 'm2', numero: 2, nomeArquivo: 'foto-2.jpg' },
    ]

    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, fotosInclusas: 3 },
      midias: fotos,
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Fotos terrestres (3)')).toBeInTheDocument()
    const numeros = screen
      .getAllByLabelText(/^Foto /)
      .map((elemento) => elemento.getAttribute('aria-label'))
    expect(numeros).toEqual(['Foto 1', 'Foto 2', 'Foto 3'])
  })

  it('permite reselecionar quando a seleção foi reaberta', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria,
      midias: [midia],
      selecao: {
        status: 'rascunho',
        protocolo: 'SEL-2026-0001',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 0,
        valorExtras: 0,
        enviadaEm: '2026-01-01T00:00:00.000Z',
      },
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Enviar seleção')).toBeInTheDocument()
    expect(screen.queryByText('Seleção enviada')).not.toBeInTheDocument()
    expect(screen.getByText(/Promocional Teste/)).toBeInTheDocument()
    expect(screen.getByText('001')).toBeInTheDocument()
  })

  it('permite enviar seleção sem vídeo quando o pacote inclui vídeo', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, videosInclusos: 1, videosDisponiveis: 1 },
      midias: [midia, videoMidia],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(
      await screen.findByText('0 de 1 foto · 0/1 vídeo · opcional'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Selecionar foto 001'))

    expect(
      screen.getByText('1 de 1 foto · 0/1 vídeo · opcional'),
    ).toBeInTheDocument()

    const enviar = screen.getByRole('button', { name: 'Enviar seleção' })
    expect(enviar).not.toBeDisabled()
  })

  it('não exibe contador de vídeo quando a galeria não tem vídeos', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, videosInclusos: 1, videosDisponiveis: 0 },
      midias: [midia],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(
      await screen.findByText('0 de 1 foto · sem vídeos nesta galeria'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Selecionar foto 001'))

    expect(
      screen.getByText('1 de 1 foto · sem vídeos nesta galeria'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar seleção' })).not.toBeDisabled()
  })

  it('baixa o vídeo já na seleção, mesmo sem vídeo incluso no pacote', async () => {
    baixarMidiaPublica.mockResolvedValue({
      url: 'https://storage/video.mp4',
      expiraEm: '2026-12-01T00:00:00.000Z',
      nomeArquivo: 'video.mp4',
    })
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})

    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, videosInclusos: 0, videosDisponiveis: 1 },
      midias: [midia, videoMidia],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(
      await screen.findByText('Já editado — disponível para download desde já.'),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Selecionar vídeo')).not.toBeInTheDocument()
    expect(
      screen.getByText('0 de 1 foto · 1 vídeo para download'),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Baixar video.mp4'))

    await waitFor(() =>
      expect(baixarMidiaPublica).toHaveBeenCalledWith('tok-1', 'v1'),
    )
    click.mockRestore()
  })

  it('bloqueia envio com mais vídeos do que o incluso', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, videosInclusos: 1, videosDisponiveis: 2 },
      midias: [
        midia,
        videoMidia,
        {
          ...videoMidia,
          id: 'v2',
          nomeArquivo: 'video-2.mp4',
          numero: 2,
        },
      ],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    await screen.findByText('0 de 1 foto · 0/1 vídeo · opcional')
    fireEvent.click(screen.getByLabelText('Selecionar foto 001'))
    for (const botao of screen.getAllByLabelText('Selecionar vídeo')) {
      fireEvent.click(botao)
    }

    expect(
      screen.getByText('1 de 1 foto · 2/1 vídeo · opcional'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar seleção' })).toBeDisabled()
  })

  it('amplia a foto, seleciona pelo visualizador e atualiza a barra fixa', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria,
      midias: [midia],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('0 de 1 foto · 0/0 vídeos')).toBeInTheDocument()

    fireEvent.click(screen.getByLabelText('Ampliar foto 001'))
    expect(
      screen.getByRole('dialog', { name: 'Visualizador da galeria' }),
    ).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Selecionar foto' }))
    fireEvent.click(screen.getByLabelText('Fechar visualizador'))

    expect(
      screen.getByRole('heading', { name: /Fotos \(1 selecionadas\)/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('1 de 1 foto · 0/0 vídeos')).toBeInTheDocument()
  })

  it('mostra a chave Pix e o upload quando há extras pendentes', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      fase: 'aguardando_pagamento',
      fotosSelecionadas: 1,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, status: 'selecao_enviada' },
      midias: [midia],
      selecao: {
        status: 'enviada',
        protocolo: 'SEL-2026-0001',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 1,
        valorExtras: 50,
        enviadaEm: '2026-01-01T00:00:00.000Z',
      },
      extras: {
        id: 'e1',
        quantidadeFotos: 1,
        valorUnitario: 50,
        valorTotal: 50,
        status: 'pendente',
        chavePix: 'pix-extras@teste.com',
        instrucoesPagamento: 'Pague via Pix e anexe o comprovante.',
      },
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Pagamento dos extras')).toBeInTheDocument()
    expect(screen.getByText('pix-extras@teste.com')).toBeInTheDocument()
    expect(screen.getByText('Anexar comprovante Pix')).toBeInTheDocument()
  })

  it('rola até o cartão Pix depois de enviar seleção com extras', async () => {
    const link = {
      id: 'l1',
      tipo: 'selecao',
      token: 'tok-1',
      status: 'ativo',
      expiraEm: '2026-12-01T00:00:00.000Z',
      visualizadaEm: null,
      protocolo: null,
    }
    const selecaoEnviada = {
      status: 'enviada',
      protocolo: 'SEL-2026-0001',
      fotoIds: ['m1'],
      videoIds: [],
      fotosExtras: 1,
      valorExtras: 50,
      enviadaEm: '2026-01-01T00:00:00.000Z',
    }

    consultarGaleriaPublica
      .mockResolvedValueOnce({
        ...estadoPublico,
        link,
        galeria,
        midias: [midia],
        selecao: undefined,
        extras: undefined,
        entregaDisponivel: false,
      })
      .mockResolvedValueOnce({
        ...estadoPublico,
        fase: 'aguardando_pagamento',
        fotosSelecionadas: 1,
        link,
        galeria: { ...galeria, status: 'selecao_enviada' },
        midias: [midia],
        selecao: selecaoEnviada,
        extras: {
          id: 'e1',
          quantidadeFotos: 1,
          valorUnitario: 50,
          valorTotal: 50,
          status: 'pendente',
          chavePix: 'pix-extras@teste.com',
          instrucoesPagamento: 'Pague via Pix e anexe o comprovante.',
        },
        entregaDisponivel: false,
      })
    enviarSelecaoPublica.mockResolvedValue(selecaoEnviada)

    renderPage()

    fireEvent.click(await screen.findByLabelText('Selecionar foto 001'))
    fireEvent.click(screen.getByRole('button', { name: 'Enviar seleção' }))
    fireEvent.click(
      await screen.findByRole('button', { name: 'Confirmar envio' }),
    )

    expect(await screen.findByText('Anexar comprovante Pix')).toBeInTheDocument()
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
    const alvo = document.getElementById('pagamento-extras')
    expect(alvo).not.toBeNull()
    expect(document.activeElement).toBe(alvo)
    expect(scrollIntoView).toHaveBeenLastCalledWith({
      behavior: 'smooth',
      block: 'start',
    })
  })

  it('mostra atalho para o comprovante quando há extras pendentes', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      fase: 'aguardando_pagamento',
      fotosSelecionadas: 1,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, status: 'selecao_enviada' },
      midias: [midia],
      selecao: {
        status: 'enviada',
        protocolo: 'SEL-2026-0001',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 1,
        valorExtras: 50,
        enviadaEm: '2026-01-01T00:00:00.000Z',
      },
      extras: {
        id: 'e1',
        quantidadeFotos: 1,
        valorUnitario: 50,
        valorTotal: 50,
        status: 'pendente',
        chavePix: 'pix-extras@teste.com',
        instrucoesPagamento: 'Pague via Pix e anexe o comprovante.',
      },
      entregaDisponivel: false,
    })

    renderPage()

    expect(
      await screen.findByText('Pagamento dos extras pendente'),
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Ir para o comprovante' }),
    )

    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled())
    const alvo = document.getElementById('pagamento-extras')
    expect(alvo).not.toBeNull()
    expect(document.activeElement).toBe(alvo)
  })

  it('mostra o protocolo quando a seleção já foi enviada', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      fase: 'em_liberacao',
      fotosSelecionadas: 1,
      fotosLiberadas: 1,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, status: 'selecao_enviada' },
      midias: [midia],
      selecao: {
        status: 'enviada',
        protocolo: 'SEL-2026-0001',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 0,
        valorExtras: 0,
        enviadaEm: '2026-01-01T00:00:00.000Z',
      },
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Progresso da liberação')).toBeInTheDocument()
    expect(screen.getByText(/SEL-2026-0001/)).toBeInTheDocument()
    expect(screen.getByText('Disponíveis para baixar (1)')).toBeInTheDocument()
    expect(screen.getByText('001')).toBeInTheDocument()
    expect(screen.getByLabelText('Foto 1')).toBeInTheDocument()
    expect(screen.getByAltText('foto.jpg')).toBeInTheDocument()
  })

  it('bloqueia mídias já entregues e mostra o resumo de extras', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria,
      midias: [midia],
      selecao: {
        status: 'rascunho',
        protocolo: 'SEL-2026-0002',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 1,
        valorExtras: 50,
        enviadaEm: '2026-01-02T00:00:00.000Z',
      },
      resumoExtras: {
        quantidadeTotal: 1,
        valorTotal: 50,
        quantidadeCoberta: 1,
        valorCoberto: 50,
        quantidadePendente: 0,
        valorPendente: 0,
      },
      midiasEntregues: ['m1'],
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText(/Você já comprou/)).toBeInTheDocument()
    expect(screen.getByLabelText('Mídia já entregue')).toBeInTheDocument()

    fireEvent.click(screen.getByAltText('foto.jpg'))

    expect(
      screen.getByRole('heading', { name: /Fotos \(1 selecionadas\)/ }),
    ).toBeInTheDocument()
  })

  it('rotula o pedido pendente como extras adicionais', async () => {
    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      fase: 'aguardando_pagamento',
      fotosSelecionadas: 20,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, status: 'selecao_enviada' },
      midias: [midia],
      selecao: {
        status: 'enviada',
        protocolo: 'SEL-2026-0003',
        fotoIds: ['m1'],
        videoIds: [],
        fotosExtras: 2,
        valorExtras: 100,
        enviadaEm: '2026-01-03T00:00:00.000Z',
      },
      resumoExtras: {
        quantidadeTotal: 2,
        valorTotal: 100,
        quantidadeCoberta: 1,
        valorCoberto: 50,
        quantidadePendente: 1,
        valorPendente: 50,
      },
      midiasEntregues: [],
      extras: {
        id: 'e2',
        quantidadeFotos: 1,
        valorUnitario: 50,
        valorTotal: 50,
        status: 'pendente',
        chavePix: 'pix-extras@teste.com',
        instrucoesPagamento: 'Pague via Pix e anexe o comprovante.',
      },
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Extras adicionais')).toBeInTheDocument()
  })

  it('separa extras cobertos das novas fotos antes do envio', async () => {
    const fotos = Array.from({ length: 20 }, (_, indice) => ({
      ...midia,
      id: `m${indice + 1}`,
      numero: indice + 1,
      nomeArquivo: `foto-${indice + 1}.jpg`,
    }))

    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, fotosInclusas: 15, valorFotoExtra: 35 },
      midias: fotos,
      selecao: {
        status: 'rascunho',
        protocolo: 'SEL-2026-0010',
        fotoIds: fotos.map((foto) => foto.id),
        videoIds: [],
        fotosExtras: 5,
        valorExtras: 175,
        enviadaEm: '2026-01-10T00:00:00.000Z',
      },
      resumoExtras: {
        quantidadeTotal: 5,
        valorTotal: 175,
        quantidadeCoberta: 3,
        valorCoberto: 105,
        quantidadePendente: 0,
        valorPendente: 0,
      },
      midiasEntregues: [],
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText(/Extras na seleção:/)).toBeInTheDocument()
    expect(screen.getByText(/Já cobertos: 3/)).toBeInTheDocument()
    expect(screen.getByText(/Novas agora \(a pagar\): 2/)).toBeInTheDocument()
    expect(screen.getByText(/R\$\s*70,00/)).toBeInTheDocument()
  })

  it('separa fotos para edição das fotos já prontas', async () => {
    const pronta = {
      ...midia,
      id: 'm2',
      numero: 2,
      nomeArquivo: 'foto-pronta.jpg',
      finalidade: 'pronta',
    }

    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: { ...galeria, fotosInclusas: 2 },
      midias: [midia, pronta],
      selecao: undefined,
      extras: undefined,
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Fotos terrestres (1)')).toBeInTheDocument()
    expect(screen.getByText('Fotos aquáticas (1)')).toBeInTheDocument()
  })

  it('mostra o valor a pagar agora, não o total acumulado', async () => {
    const fotos = Array.from({ length: 20 }, (_, indice) => ({
      ...midia,
      id: `m${indice + 1}`,
      numero: indice + 1,
      nomeArquivo: `foto-${indice + 1}.jpg`,
    }))

    consultarGaleriaPublica.mockResolvedValue({
      ...estadoPublico,
      fase: 'aguardando_pagamento',
      fotosSelecionadas: 20,
      link: {
        id: 'l1',
        tipo: 'selecao',
        token: 'tok-1',
        status: 'ativo',
        expiraEm: '2026-12-01T00:00:00.000Z',
        visualizadaEm: null,
        protocolo: null,
      },
      galeria: {
        ...galeria,
        status: 'selecao_enviada',
        fotosInclusas: 15,
        valorFotoExtra: 35,
      },
      midias: fotos,
      selecao: {
        status: 'enviada',
        protocolo: 'SEL-2026-0011',
        fotoIds: fotos.map((foto) => foto.id),
        videoIds: [],
        fotosExtras: 5,
        valorExtras: 175,
        enviadaEm: '2026-01-11T00:00:00.000Z',
      },
      resumoExtras: {
        quantidadeTotal: 5,
        valorTotal: 175,
        quantidadeCoberta: 3,
        valorCoberto: 105,
        quantidadePendente: 2,
        valorPendente: 70,
      },
      midiasEntregues: [],
      extras: {
        id: 'e3',
        quantidadeFotos: 2,
        valorUnitario: 35,
        valorTotal: 70,
        status: 'pendente',
        chavePix: 'pix-extras@teste.com',
        instrucoesPagamento: 'Pague via Pix e anexe o comprovante.',
      },
      entregaDisponivel: false,
    })

    renderPage()

    expect(await screen.findByText('Progresso da liberação')).toBeInTheDocument()
    expect(screen.getByText(/Total na seleção:/)).toBeInTheDocument()
    expect(screen.getByText(/Já coberto: 3/)).toBeInTheDocument()
    expect(screen.getByText(/A pagar agora: 2/)).toBeInTheDocument()
    expect(screen.queryByText(/A pagar agora: 5/)).not.toBeInTheDocument()
    expect(screen.getAllByText(/R\$\s*70,00/).length).toBeGreaterThan(0)
  })
})
