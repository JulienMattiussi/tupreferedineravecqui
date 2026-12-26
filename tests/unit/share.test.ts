import { decodeDuel, encodeDuel, shareLink, sharedDuelFrom } from '@/lib/share.ts'
import { person } from '../fixtures.ts'

describe('encodeDuel and decodeDuel', () => {
  it('round-trips both ids and the choice', () => {
    for (const duel of [
      { ids: ['Q466982', 'Q721491'], chosen: 'Q466982' },
      { ids: ['Q466982', 'Q721491'], chosen: 'Q721491' },
      { ids: ['Q12', 'Q137612820'], chosen: null },
    ] as const) {
      const token = encodeDuel({ ids: [...duel.ids], chosen: duel.chosen })
      expect(token).toMatch(/^[0-9a-z]+$/)
      expect(decodeDuel(token)).toEqual({ ids: [...duel.ids], chosen: duel.chosen })
    }
  })

  it('shows nothing of the ids', () => {
    const token = encodeDuel({ ids: ['Q466982', 'Q721491'], chosen: 'Q466982' })
    expect(token).not.toMatch(/466982|721491/)
  })

  it('rejects a tampered or made-up code', () => {
    const token = encodeDuel({ ids: ['Q466982', 'Q721491'], chosen: null })
    const tampered = (token[0] === 'a' ? 'b' : 'a') + token.slice(1)
    expect(decodeDuel(tampered)).toBeNull()
    for (const junk of ['', 'x', 'Q466982', '!!!', 'zzzzzzzz']) expect(decodeDuel(junk)).toBeNull()
  })
})

describe('sharedDuelFrom', () => {
  const pool = [person('Q1'), person('Q22'), person('Q333')]

  it('opens with the shared pair and the sender’s choice', () => {
    const search = new URL(shareLink(pool[1]!, pool[2]!, 'https://x.dev')).search
    const shared = sharedDuelFrom(search, pool, () => 0)
    expect(shared?.pair.map((p) => p.id)).toEqual(['Q22', 'Q333'])
    expect(shared?.chosen?.id).toBe('Q22')
    expect(sharedDuelFrom(search, pool, () => 0.9)?.pair.map((p) => p.id)).toEqual(['Q333', 'Q22'])
  })

  it('ignores a duel with someone no longer in the pool', () => {
    const token = encodeDuel({ ids: ['Q1', 'Q999'], chosen: null })
    expect(sharedDuelFrom(`?d=${token}`, pool)).toBeNull()
    expect(sharedDuelFrom('?withfilter=true', pool)).toBeNull()
  })
})
