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

export interface CategoryRate {
  domain: Domain
  /** Share of its duels the category won, 0 to 1 */
  rate: number
}

/**
 * Each category's share of duels won (by the player, or by everyone), best
 * first: raw counts would favour the biggest categories. Categories with too
 * few duels are left out.
 */
export function categoryRates(counts: Tally, pool: Person[]): CategoryRate[] {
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

  return [...tally]
    .filter(([, { duels }]) => duels >= MIN_DUELS)
    .map(([domain, { won, duels }]) => ({ domain, rate: won / duels }))
    .sort((a, b) => b.rate - a.rate || a.domain.localeCompare(b.domain))
}

/**
 * The category picked most often and the one turned down most.
 * Null until two categories can be compared and differ.
 */
export function categoryExtremes(
  rates: CategoryRate[],
): { best: CategoryScore; worst: CategoryScore } | null {
  const max = rates[0]?.rate
  const min = rates.at(-1)?.rate
  if (max === undefined || min === undefined || max === min) return null
  const at = (rate: number) => ({
    domains: rates.filter((r) => r.rate === rate).map((r) => r.domain),
    rate,
  })
  return { best: at(max), worst: at(min) }
}
