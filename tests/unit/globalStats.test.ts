import { parseGlobalStats } from '@/lib/globalStats.ts'

describe('parseGlobalStats', () => {
  it('reads the counters sent by the API', () => {
    const stats = { dinners: 3, chosen: { A: 2 }, refused: { B: 3 } }
    expect(parseGlobalStats(stats)).toEqual(stats)
  })

  it('rejects anything else', () => {
    for (const value of [null, 'x', {}, { dinners: '3', chosen: {}, refused: {} }]) {
      expect(parseGlobalStats(value)).toBeNull()
    }
    expect(parseGlobalStats({ dinners: 1, chosen: { A: 'x' }, refused: {} })).toBeNull()
  })
})
