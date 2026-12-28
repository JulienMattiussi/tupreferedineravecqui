/** Shared with the API, bundled apart from the app: no aliased import here */

export type Vote = [winner: string, loser: string]

export const MAX_VOTES_PER_BATCH = 50

/** Unknown ids are dropped so that a forged request can never add keys to the store */
export function parseVotes(body: unknown, known: ReadonlySet<string>): Vote[] | null {
  if (!Array.isArray(body) || body.length > MAX_VOTES_PER_BATCH) return null
  const votes: Vote[] = []
  for (const item of body) {
    if (!Array.isArray(item) || item.length !== 2) return null
    const [winner, loser] = item as unknown[]
    if (typeof winner !== 'string' || typeof loser !== 'string') return null
    if (winner !== loser && known.has(winner) && known.has(loser)) votes.push([winner, loser])
  }
  return votes
}

export type Counts = Record<string, number>

/**
 * How each person fared against each category, keyed by `versusKey`. Kept per
 * category rather than per pair: there are too many pairs for any of them to
 * meet often, and one counter per pair would not fit the shared store.
 */
export interface Versus {
  beat: Counts
  lostTo: Counts
}

export function versusKey(id: string, domain: string): string {
  return `${id}>${domain}`
}

export interface VoteTally extends Versus {
  dinners: number
  chosen: Counts
  refused: Counts
}

/** People missing from `domainOf` still count as chosen or refused, but not against a category */
export function tallyVotes(votes: Vote[], domainOf: (id: string) => string | undefined): VoteTally {
  const tally: VoteTally = { dinners: votes.length, chosen: {}, refused: {}, beat: {}, lostTo: {} }
  const add = (counts: Counts, key: string) => {
    counts[key] = (counts[key] ?? 0) + 1
  }
  for (const [winner, loser] of votes) {
    add(tally.chosen, winner)
    add(tally.refused, loser)
    const winnerDomain = domainOf(winner)
    const loserDomain = domainOf(loser)
    if (loserDomain) add(tally.beat, versusKey(winner, loserDomain))
    if (winnerDomain) add(tally.lostTo, versusKey(loser, winnerDomain))
  }
  return tally
}
