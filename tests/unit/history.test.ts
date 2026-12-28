import {
  FAVOURITE_EVERY,
  favouritesDue,
  emptyHistory,
  loadHistory,
  pairKey,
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
    const history = recordChoice(emptyHistory(), 'B', 'A')
    expect(history).toEqual({
      version: 1,
      dinners: 1,
      seenPairs: ['A|B'],
      chosen: { B: 1 },
      refused: { A: 1 },
      sinceFavourite: 0,
      results: [['B', 'A']],
    })
  })

  it('leaves the previous history untouched', () => {
    const before = emptyHistory()
    recordChoice(before, 'A', 'B')
    expect(before).toEqual(emptyHistory())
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

  it('judges each dinner against the top lists of its time', () => {
    // Ten winners and ten losers fill both lists, each chosen or refused once.
    let history = emptyHistory()
    for (let k = 0; k < 10; k++) history = recordChoice(history, `F${k}`, `G${k}`)
    // Newcomers with the same counts climb into the lists on the id tie-break,
    // but they were no favourites when they played.
    for (let i = 0; i < FAVOURITE_EVERY - 1; i++) history = recordChoice(history, `A${i}`, `B${i}`)
    expect(favouritesDue(history)).not.toBeNull()
  })

  it('starts counting again once a favourite is back', () => {
    const back = recordChoice(afterRounds(FAVOURITE_EVERY - 1), 'F0', 'X')
    expect(favouritesDue(back)).toBeNull()
  })
})

describe('storage', () => {
  it('saves and loads the history', () => {
    const storage = memoryStorage()
    const history = recordChoice(emptyHistory(), 'A', 'B')
    saveHistory(history, storage)
    expect(loadHistory(storage)).toEqual(history)
  })

  it('loads a history kept before the results were, and adds to it', () => {
    const storage = memoryStorage()
    const older = recordChoice(emptyHistory(), 'A', 'B')
    delete older.results
    saveHistory(older, storage)
    const loaded = loadHistory(storage)
    expect(loaded.dinners).toBe(1)
    expect(recordChoice(loaded, 'C', 'D').results).toEqual([['C', 'D']])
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
