import { tallyVotes, versusKey, type Versus, type Vote } from '@/lib/votes.ts'
import { DOMAIN_LABELS, type Domain, type Person } from '@/lib/types.ts'

/** Below this many duels against a category, a win rate says nothing yet */
const RIVAL_DUELS = 10

export interface Rival {
  domain: Domain
  won: number
  duels: number
}

/**
 * The category a person loses to most (nemesis) and the one they beat most
 * (prey), by share of duels won. A nemesis must win more than half the time, a
 * prey lose more than half: otherwise there is none.
 */
export function rivals(
  versus: Versus,
  id: string,
  minDuels = RIVAL_DUELS,
): { nemesis?: Rival; prey?: Rival } {
  const records = (Object.keys(DOMAIN_LABELS) as Domain[])
    .map((domain) => {
      const key = versusKey(id, domain)
      const won = versus.beat[key] ?? 0
      return { domain, won, duels: won + (versus.lostTo[key] ?? 0) }
    })
    .filter(({ duels }) => duels >= minDuels)
  const rate = (r: Rival) => r.won / r.duels
  // On a tie, the record with more duels is the surer one
  const byRate = (direction: 1 | -1) =>
    [...records].sort((a, b) => direction * (rate(a) - rate(b)) || b.duels - a.duels)
  const prey = byRate(-1).find((r) => rate(r) > 0.5)
  const nemesis = byRate(1).find((r) => rate(r) < 0.5)
  return { ...(nemesis && { nemesis }), ...(prey && { prey }) }
}

/** The player's own record, by today's categories: the site counts with those of the day */
export function versusOf(results: Vote[], pool: Person[]): Versus {
  const domainOf = new Map(pool.map((p) => [p.id, p.domain]))
  const { beat, lostTo } = tallyVotes(results, (id) => domainOf.get(id))
  return { beat, lostTo }
}
