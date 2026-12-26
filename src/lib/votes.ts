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

export function tallyVotes(votes: Vote[]) {
  const chosen: Record<string, number> = {}
  const refused: Record<string, number> = {}
  for (const [winner, loser] of votes) {
    chosen[winner] = (chosen[winner] ?? 0) + 1
    refused[loser] = (refused[loser] ?? 0) + 1
  }
  return { dinners: votes.length, chosen, refused }
}
