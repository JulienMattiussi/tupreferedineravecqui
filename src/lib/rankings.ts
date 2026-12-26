/**
 * Rankings over choice counts: the player's own (history.ts) or the whole
 * site's (globalStats.ts).
 */

/** How often each person was chosen or refused, by id */
export interface Tally {
  chosen: Record<string, number>
  refused: Record<string, number>
}

export interface Ranked {
  id: string
  count: number
  rate: number
}

/** Ties go to the highest rate: 3 choices out of 3 beat 3 out of 8 */
export function ranking(tally: Tally, kind: 'chosen' | 'refused', limit = 10): Ranked[] {
  return Object.entries(tally[kind])
    .map(([id, count]) => {
      const duels = (tally.chosen[id] ?? 0) + (tally.refused[id] ?? 0)
      return { id, count, rate: count / duels }
    })
    .sort((a, b) => b.count - a.count || b.rate - a.rate || a.id.localeCompare(b.id))
    .slice(0, limit)
}

/** Same count, same rank (1, 1, 3): the rate only decides who is listed first */
export function sharedRanks(counts: number[]): number[] {
  const ranks: number[] = []
  counts.forEach((count, index) => {
    const previous = ranks[index - 1]
    ranks.push(previous !== undefined && counts[index - 1] === count ? previous : index + 1)
  })
  return ranks
}

export type Tier = 'winner' | 'podium' | 'rest'

const PODIUM = 3

/**
 * The winner and the podium only stand out when they are ahead of someone:
 * a tie across the line (5, 5 for first, or 4, 4 for third and fourth) cancels it.
 */
export function rankTiers(counts: number[]): Tier[] {
  const ahead = (index: number) => {
    const count = counts[index]
    const next = counts[index + 1]
    return count !== undefined && next !== undefined && count > next
  }
  const winner = ahead(0)
  const podium = ahead(PODIUM - 1)
  return counts.map((_, index) => {
    if (index === 0 && winner) return 'winner'
    if (index < PODIUM && podium) return 'podium'
    return 'rest'
  })
}

export interface Split {
  id: string
  chosen: number
  refused: number
}

/** How far from an even split still counts as divided: 40 to 60 % of duels won */
const SPLIT_MARGIN = 0.1

/**
 * The people chosen about as often as refused, the most duels first: 25 to 24
 * says more than 2 to 2. Below `minDuels`, an even split is mere chance.
 */
export function divisive(tally: Tally, minDuels: number): Split[] {
  const ids = new Set([...Object.keys(tally.chosen), ...Object.keys(tally.refused)])
  return [...ids]
    .map((id) => ({ id, chosen: tally.chosen[id] ?? 0, refused: tally.refused[id] ?? 0 }))
    .filter(({ chosen, refused }) => {
      const duels = chosen + refused
      return duels >= minDuels && Math.abs(chosen / duels - 0.5) <= SPLIT_MARGIN
    })
    .sort(
      (a, b) =>
        b.chosen + b.refused - (a.chosen + a.refused) ||
        Math.abs(a.chosen - a.refused) - Math.abs(b.chosen - b.refused) ||
        a.id.localeCompare(b.id),
    )
}
