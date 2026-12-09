import { useCallback, useEffect, useState } from 'react'

import type { GaleriaEnsaio } from '@/domain/galleries'
import { buscarGaleriaDoEnsaio } from '@/features/galleries/api/galeriasApi'
import { useGalleryStore } from '@/features/galleries/store/galleryStore'
import { mensagemDeErro } from '@/shared/api/errors'

interface UseGaleriaDoEnsaio {
  /** `null` = consulta concluída sem galeria; `undefined` = ainda não resolvida. */
  galeria: GaleriaEnsaio | null | undefined
  carregando: boolean
  erro: string | null
  recarregar: () => void
  definirGaleria: (galeria: GaleriaEnsaio) => void
}

/**
 * Busca a galeria pelo ensaio, independente da página/filtro da tela Galerias.
 *
 * A lista do store é só uma semente para evitar o flash de carregamento; a
 * consulta por agendamento é a fonte de verdade.
 */
export function useGaleriaDoEnsaio(agendamentoId: string): UseGaleriaDoEnsaio {
  const galeriaDaLista = useGalleryStore((state) =>
    state.galerias.find((item) => item.agendamentoId === agendamentoId),
  )
  const [galeria, setGaleria] = useState<GaleriaEnsaio | null | undefined>(
    galeriaDaLista,
  )
  const [carregando, setCarregando] = useState(galeriaDaLista === undefined)
  const [erro, setErro] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true
    setCarregando(true)
    setErro(null)

    buscarGaleriaDoEnsaio(agendamentoId)
      .then((detalhe) => {
        if (!ativo) return
        setGaleria(detalhe?.galeria ?? null)
      })
      .catch((error) => {
        if (!ativo) return
        setErro(mensagemDeErro(error))
      })
      .finally(() => {
        if (ativo) setCarregando(false)
      })

    return () => {
      ativo = false
    }
  }, [agendamentoId, versao])

  const recarregar = useCallback(() => {
    setVersao((valor) => valor + 1)
  }, [])

  const definirGaleria = useCallback((nova: GaleriaEnsaio) => {
    setGaleria(nova)
    setErro(null)
  }, [])

  return { galeria, carregando, erro, recarregar, definirGaleria }
}
