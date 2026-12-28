import { MAX_VOTES_PER_BATCH, parseVotes, tallyVotes } from '@/lib/votes.ts'

const KNOWN = new Set(['A', 'B', 'C'])

describe('parseVotes', () => {
  it('keeps the pairs of known people', () => {
    expect(
      parseVotes(
        [
          ['A', 'B'],
          ['C', 'A'],
        ],
        KNOWN,
      ),
    ).toEqual([
      ['A', 'B'],
      ['C', 'A'],
    ])
  })

  it('drops unknown ids and a person against themselves', () => {
    expect(
      parseVotes(
        [
          ['A', 'Z'],
          ['B', 'B'],
          ['B', 'C'],
        ],
        KNOWN,
      ),
    ).toEqual([['B', 'C']])
  })

  it('rejects anything but a list of pairs of strings', () => {
    for (const body of [null, {}, 'A', [['A']], [['A', 'B', 'C']], [['A', 1]], [42]]) {
      expect(parseVotes(body, KNOWN)).toBeNull()
    }
  })

  it('rejects a batch over the limit', () => {
    const many = Array.from({ length: MAX_VOTES_PER_BATCH + 1 }, () => ['A', 'B'])
    expect(parseVotes(many, KNOWN)).toBeNull()
  })
})

describe('tallyVotes', () => {
  const domainOf = (id: string) => ({ A: 'politique', B: 'showbiz', C: 'showbiz' })[id]

  it('adds up the choices and refusals of a batch, and who beat which category', () => {
    expect(
      tallyVotes(
        [
          ['A', 'B'],
          ['A', 'C'],
          ['B', 'C'],
        ],
        domainOf,
      ),
    ).toEqual({
      dinners: 3,
      chosen: { A: 2, B: 1 },
      refused: { B: 1, C: 2 },
      beat: { 'A>showbiz': 2, 'B>showbiz': 1 },
      lostTo: { 'B>politique': 1, 'C>politique': 1, 'C>showbiz': 1 },
    })
  })

  it('leaves people of unknown category out of the record by category', () => {
    expect(tallyVotes([['A', 'Z']], domainOf)).toMatchObject({
      chosen: { A: 1 },
      beat: {},
      lostTo: { 'Z>politique': 1 },
    })
  })
})
