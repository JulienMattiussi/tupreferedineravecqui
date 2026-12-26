import { categoryExtremes } from '@/lib/categories.ts'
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
    expect(categoryExtremes(history, pool)).toEqual({
      best: { domains: ['medias'], rate: 1 },
      worst: { domains: ['politique'], rate: 0 },
    })
  })

  it('waits for a few duels in at least two categories', () => {
    expect(categoryExtremes(play([['M1', 'P1']]), pool)).toBeNull()
  })

  it('gives nothing when every category does as well', () => {
    const history = play([
      ['M1', 'P1'],
      ['P2', 'M2'],
      ['P1', 'M1'],
      ['M2', 'P2'],
    ])
    expect(categoryExtremes(history, pool)).toBeNull()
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
    expect(categoryExtremes(history, pool)?.best.domains).toEqual(['medias', 'politique'])
  })
})
