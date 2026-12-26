import type { Tally } from '@/lib/rankings.ts'
import type { Domain, Person } from '@/lib/types.ts'

/** Below this many duels, a category's share of wins says nothing yet */
const MIN_DUELS = 3

export interface CategoryScore {
  /** Several when tied */
  domains: Domain[]
  /** Share of its duels the category won, 0 to 1 */
  rate: number
}

/**
 * The category picked most often and the one turned down most (by the player,
 * or by everyone), by share of duels won: raw counts would favour the biggest
 * categories.
 * Null until two categories can be compared and differ.
 */
export function categoryExtremes(
  counts: Tally,
  pool: Person[],
): { best: CategoryScore; worst: CategoryScore } | null {
  const domainOf = new Map(pool.map((p) => [p.id, p.domain]))
  const tally = new Map<Domain, { won: number; duels: number }>()
  const add = (counts: Record<string, number>, won: boolean) => {
    for (const [id, count] of Object.entries(counts)) {
      const domain = domainOf.get(id)
      if (!domain) continue
      const entry = tally.get(domain) ?? { won: 0, duels: 0 }
      entry.duels += count
      if (won) entry.won += count
      tally.set(domain, entry)
    }
  }
  add(counts.chosen, true)
  add(counts.refused, false)

  const rates = [...tally]
    .filter(([, { duels }]) => duels >= MIN_DUELS)
    .map(([domain, { won, duels }]) => ({ domain, rate: won / duels }))
  if (rates.length < 2) return null
  const max = Math.max(...rates.map((r) => r.rate))
  const min = Math.min(...rates.map((r) => r.rate))
  if (max === min) return null
  const at = (rate: number) => ({
    domains: rates.filter((r) => r.rate === rate).map((r) => r.domain),
    rate,
  })
  return { best: at(max), worst: at(min) }
}
