import { emptyHistory, recordChoice } from '@/lib/history.ts'
import { divisive, rankTiers, ranking, sharedRanks } from '@/lib/rankings.ts'

describe('ranking', () => {
  const play = (...duels: [string, string][]) =>
    duels.reduce((h, [winner, loser]) => recordChoice(h, winner, loser), emptyHistory())

  it('ranks by count, then by rate', () => {
    // A: chosen 2 out of 2. B: chosen 2 out of 3. C: chosen once.
    const history = play(['A', 'X'], ['A', 'Y'], ['B', 'X'], ['B', 'Y'], ['Z', 'B'], ['C', 'X'])
    expect(ranking(history, 'chosen').map((r) => r.id)).toEqual(['A', 'B', 'C', 'Z'])
    expect(ranking(history, 'refused')[0]).toEqual({ id: 'X', count: 3, rate: 1 })
  })

  it('keeps the first ten only', () => {
    const history = play(...Array.from({ length: 15 }, (_, i): [string, string] => [`W${i}`, 'L']))
    expect(ranking(history, 'chosen')).toHaveLength(10)
  })
})

describe('sharedRanks', () => {
  it('gives ties the same rank and skips the places they take', () => {
    expect(sharedRanks([5, 5, 4, 3, 3, 3, 1])).toEqual([1, 1, 3, 4, 4, 4, 7])
  })

  it('handles an empty list', () => {
    expect(sharedRanks([])).toEqual([])
  })
})

describe('rankTiers', () => {
  it('sets apart a winner and a podium ahead of the others', () => {
    expect(rankTiers([5, 4, 3, 2])).toEqual(['winner', 'podium', 'podium', 'rest'])
  })

  it('keeps the podium without a winner when first place is shared', () => {
    expect(rankTiers([5, 5, 3, 2])).toEqual(['podium', 'podium', 'podium', 'rest'])
  })

  it('keeps the winner without a podium when third place is shared with fourth', () => {
    expect(rankTiers([5, 3, 2, 2])).toEqual(['winner', 'rest', 'rest', 'rest'])
  })

  it('sets apart no one when nobody is ahead', () => {
    expect(rankTiers([1, 1, 1, 1])).toEqual(['rest', 'rest', 'rest', 'rest'])
    expect(rankTiers([2])).toEqual(['rest'])
  })
})

describe('divisive', () => {
  const tally = {
    chosen: { even: 10, close: 6, lopsided: 9, few: 1, onlyRefused: 0 },
    refused: { even: 10, close: 4, lopsided: 1, few: 1, onlyRefused: 12 },
  }

  it('keeps the people won 40 to 60 % of their duels, the most duels first', () => {
    expect(divisive(tally, 4).map((s) => s.id)).toEqual(['even', 'close'])
    expect(divisive(tally, 4)[0]).toEqual({ id: 'even', chosen: 10, refused: 10 })
  })

  it('leaves out an even split over too few duels', () => {
    expect(divisive(tally, 2).map((s) => s.id)).toContain('few')
    expect(divisive(tally, 4).map((s) => s.id)).not.toContain('few')
  })
})
