import { rivals, versusOf } from '@/lib/rivals.ts'
import { person } from '../fixtures.ts'

const record = (won: number, lost: number) => ({ won, lost })

function versus(id: string, byDomain: Record<string, { won: number; lost: number }>) {
  const beat: Record<string, number> = {}
  const lostTo: Record<string, number> = {}
  for (const [domain, { won, lost }] of Object.entries(byDomain)) {
    beat[`${id}>${domain}`] = won
    lostTo[`${id}>${domain}`] = lost
  }
  return { beat, lostTo }
}

describe('rivals', () => {
  it('finds the category a person loses to most and the one they beat most', () => {
    const v = versus('X', {
      showbiz: record(2, 9),
      medias: record(4, 7),
      politique: record(9, 3),
      malgrelui: record(6, 5),
    })
    expect(rivals(v, 'X')).toEqual({
      nemesis: { domain: 'showbiz', won: 2, duels: 11 },
      prey: { domain: 'politique', won: 9, duels: 12 },
    })
  })

  it('waits for enough duels against a category', () => {
    expect(rivals(versus('X', { showbiz: record(0, 9) }), 'X')).toEqual({})
  })

  it('needs a real lead: an even record is neither', () => {
    expect(rivals(versus('X', { showbiz: record(5, 5) }), 'X')).toEqual({})
  })

  it('prefers the surer record on a tie', () => {
    const v = versus('X', { showbiz: record(2, 8), medias: record(4, 16) })
    expect(rivals(v, 'X').nemesis?.domain).toBe('medias')
  })
})

describe('versusOf', () => {
  it('counts the player’s dinners by today’s categories', () => {
    const pool = [person('P1', 'politique'), person('S1', 'showbiz')]
    const v = versusOf(
      [
        ['P1', 'S1'],
        ['GONE', 'P1'],
      ],
      pool,
    )
    expect(v.beat['P1>showbiz']).toBe(1)
    // Someone gone from the pool has no category to lose to
    expect(v.lostTo).toEqual({ 'S1>politique': 1 })
  })
})
