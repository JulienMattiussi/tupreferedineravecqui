import {
  FAVOURITE_EVERY,
  favouritesDue,
  rankTiers,
  sharedRanks,
  emptyHistory,
  loadHistory,
  pairKey,
  ranking,
  recordChoice,
  saveHistory,
} from '@/lib/history.ts'

function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, value),
  }
}

describe('pairKey', () => {
  it('is the same whichever side each person was on', () => {
    expect(pairKey('Q2', 'Q1')).toBe(pairKey('Q1', 'Q2'))
  })
})

describe('recordChoice', () => {
  it('counts the dinner, the pair, the choice and the refusal', () => {
    const history = recordChoice(emptyHistory(), 'A', 'B')
    expect(history).toEqual({
      version: 1,
      dinners: 1,
      seenPairs: ['A|B'],
      chosen: { A: 1 },
      refused: { B: 1 },
    })
  })

  it('leaves the previous history untouched', () => {
    const before = emptyHistory()
    recordChoice(before, 'A', 'B')
    expect(before).toEqual(emptyHistory())
  })
})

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

describe('favouritesDue', () => {
  /** Ten favourites in each top list (chosen or refused twice), then `rounds` dinners between newcomers */
  function afterRounds(rounds: number) {
    let history = emptyHistory()
    for (let k = 0; k < 10; k++) {
      history = recordChoice(recordChoice(history, `F${k}`, `G${k}`), `F${k}`, `G${k}`)
    }
    for (let i = 0; i < rounds; i++) history = recordChoice(history, `W${i}`, `L${i}`)
    return history
  }
  const favourites = new Set([
    ...Array.from({ length: 10 }, (_, k) => `F${k}`),
    ...Array.from({ length: 10 }, (_, k) => `G${k}`),
  ])

  it('waits while a favourite showed up recently', () => {
    expect(favouritesDue(emptyHistory())).toBeNull()
    expect(favouritesDue(afterRounds(FAVOURITE_EVERY - 2))).toBeNull()
  })

  it('asks for the top 10 people after 14 rounds without any of them', () => {
    expect(favouritesDue(afterRounds(FAVOURITE_EVERY - 1))).toEqual(favourites)
  })

  it('counts the pair drawn but not played yet', () => {
    expect(favouritesDue(afterRounds(FAVOURITE_EVERY - 2), ['X', 'Y'])).toEqual(favourites)
  })

  it('waits until both top 10s are full', () => {
    let history = emptyHistory()
    // Nine people chosen so far, against plenty of refused ones.
    for (let k = 0; k < 8; k++) history = recordChoice(history, `F${k}`, `G${k}`)
    for (let i = 0; i < 30; i++) history = recordChoice(history, 'W', `L${i}`)
    expect(favouritesDue(history)).toBeNull()
  })

  it('starts counting again once a favourite is back', () => {
    const back = recordChoice(afterRounds(FAVOURITE_EVERY - 1), 'F0', 'X')
    expect(favouritesDue(back)).toBeNull()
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

describe('storage', () => {
  it('saves and loads the history', () => {
    const storage = memoryStorage()
    const history = recordChoice(emptyHistory(), 'A', 'B')
    saveHistory(history, storage)
    expect(loadHistory(storage)).toEqual(history)
  })

  it('starts over when nothing, garbage or an older format is stored', () => {
    const storage = memoryStorage()
    expect(loadHistory(storage)).toEqual(emptyHistory())
    storage.setItem('tpdaq:history', '{not json')
    expect(loadHistory(storage)).toEqual(emptyHistory())
    storage.setItem('tpdaq:history', JSON.stringify({ version: 0, dinners: 3 }))
    expect(loadHistory(storage)).toEqual(emptyHistory())
  })

  it('keeps the game going when storage is blocked', () => {
    const blocked = {
      ...memoryStorage(),
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
    }
    expect(() => saveHistory(emptyHistory(), blocked)).not.toThrow()
  })
})
