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
