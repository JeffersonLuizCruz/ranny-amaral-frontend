import { describe, expect, it } from 'vitest'

import { classificarAlteracaoContrato } from '@/features/contracts/lib/contractChange'

describe('classificarAlteracaoContrato', () => {
  it('não classifica alteração quando nada mudou', () => {
    expect(classificarAlteracaoContrato(false, false)).toBe('nenhuma')
  })

  it('classifica como agenda quando só data, horário ou local mudaram', () => {
    expect(classificarAlteracaoContrato(true, false)).toBe('agenda')
  })

  it('classifica como comercial quando pacote ou valores mudaram', () => {
    expect(classificarAlteracaoContrato(false, true)).toBe('comercial')
    expect(classificarAlteracaoContrato(true, true)).toBe('comercial')
  })
})
