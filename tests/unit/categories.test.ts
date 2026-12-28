import { categoryExtremes, categoryRates } from '@/lib/categories.ts'
import { emptyHistory, recordChoice } from '@/lib/history.ts'
import { person } from '../fixtures.ts'

const pool = [
  person('P1', 'politique'),
  person('P2', 'politique'),
  person('M1', 'medias'),
  person('M2', 'medias'),
  person('S1', 'showbiz'),
]

function play(duels: [string, string][]) {
  return duels.reduce((h, [winner, loser]) => recordChoice(h, winner, loser), emptyHistory())
}

describe('categoryExtremes', () => {
  it('compares the share of duels each category won', () => {
    const history = play([
      ['M1', 'P1'],
      ['M2', 'P2'],
      ['M1', 'S1'],
      ['S1', 'P1'],
    ])
    expect(categoryExtremes(categoryRates(history, pool))).toEqual({
      best: { domains: ['medias'], rate: 1 },
      worst: { domains: ['politique'], rate: 0 },
    })
  })

  it('waits for a few duels in at least two categories', () => {
    expect(categoryExtremes(categoryRates(play([['M1', 'P1']]), pool))).toBeNull()
  })

  it('gives nothing when every category does as well', () => {
    const history = play([
      ['M1', 'P1'],
      ['P2', 'M2'],
      ['P1', 'M1'],
      ['M2', 'P2'],
    ])
    expect(categoryExtremes(categoryRates(history, pool))).toBeNull()
  })

  it('lists tied categories together', () => {
    const history = play([
      ['M1', 'S1'],
      ['P1', 'S1'],
      ['M2', 'S1'],
      ['P2', 'S1'],
      ['M1', 'S1'],
      ['P1', 'S1'],
    ])
    expect(categoryExtremes(categoryRates(history, pool))?.best.domains).toEqual([
      'medias',
      'politique',
    ])
  })
})

describe('categoryRates', () => {
  it('ranks every category with enough duels, best first', () => {
    const history = play([
      ['M1', 'P1'],
      ['M2', 'S1'],
      ['P2', 'M1'],
      ['S1', 'P1'],
      ['S1', 'P2'],
    ])
    expect(categoryRates(history, pool)).toEqual([
      { domain: 'medias', rate: 2 / 3 },
      { domain: 'showbiz', rate: 2 / 3 },
      { domain: 'politique', rate: 1 / 4 },
    ])
  })

  it('leaves out categories with too few duels and people gone from the pool', () => {
    const history = play([
      ['M1', 'P1'],
      ['M2', 'P2'],
      ['M1', 'P1'],
      ['GONE', 'S1'],
    ])
    expect(categoryRates(history, pool).map((r) => r.domain)).toEqual(['medias', 'politique'])
  })
})
