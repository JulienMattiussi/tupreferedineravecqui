import { parseGlobalStats } from '@/lib/globalStats.ts'

describe('parseGlobalStats', () => {
  it('reads the counters sent by the API', () => {
    const stats = { dinners: 3, chosen: { A: 2 }, refused: { B: 3 } }
    expect(parseGlobalStats(stats)).toEqual(stats)
  })

  it('reads the record by category when the reply has it', () => {
    const versus = { beat: { 'A>showbiz': 2 }, lostTo: { 'B>politique': 2 } }
    expect(parseGlobalStats({ dinners: 2, chosen: {}, refused: {}, ...versus })).toEqual({
      dinners: 2,
      chosen: {},
      refused: {},
      versus,
    })
  })

  it('rejects anything else', () => {
    for (const value of [null, 'x', {}, { dinners: '3', chosen: {}, refused: {} }]) {
      expect(parseGlobalStats(value)).toBeNull()
    }
    expect(parseGlobalStats({ dinners: 1, chosen: { A: 'x' }, refused: {} })).toBeNull()
  })
})
