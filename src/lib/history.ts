/**
 * The player's own history, kept in this browser only (localStorage): the
 * pairs already played, and how often each person was chosen or refused.
 * Nothing here ever leaves the browser (see AGENTS.md, phase 3).
 */

const STORAGE_KEY = 'tpdaq:history'
const VERSION = 1

export interface History {
  version: typeof VERSION
  dinners: number
  seenPairs: string[]
  chosen: Record<string, number>
  refused: Record<string, number>
}

export interface Ranked {
  id: string
  count: number
  rate: number
}

export function emptyHistory(): History {
  return { version: VERSION, dinners: 0, seenPairs: [], chosen: {}, refused: {} }
}

/** The same key whichever side each person was on */
export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`
}

export function recordChoice(history: History, winnerId: string, loserId: string): History {
  return {
    ...history,
    dinners: history.dinners + 1,
    seenPairs: [...history.seenPairs, pairKey(winnerId, loserId)],
    chosen: { ...history.chosen, [winnerId]: (history.chosen[winnerId] ?? 0) + 1 },
    refused: { ...history.refused, [loserId]: (history.refused[loserId] ?? 0) + 1 },
  }
}

/** Ties go to the highest rate: 3 choices out of 3 beat 3 out of 8 */
export function ranking(history: History, kind: 'chosen' | 'refused', limit = 10): Ranked[] {
  return Object.entries(history[kind])
    .map(([id, count]) => {
      const duels = (history.chosen[id] ?? 0) + (history.refused[id] ?? 0)
      return { id, count, rate: count / duels }
    })
    .sort((a, b) => b.count - a.count || b.rate - a.rate || a.id.localeCompare(b.id))
    .slice(0, limit)
}

/** At least one round in this many brings back someone from the player's top lists */
export const FAVOURITE_EVERY = 15
const TOP_SIZE = 10

/**
 * The people to bring back in the next round (the top 10 chosen and refused), or
 * null when one of them showed up recently enough, or while either top 10 is not full. `pending` is a pair already
 * drawn but not played yet: it comes before the round being drawn.
 */
export function favouritesDue(history: History, pending: string[] = []): Set<string> | null {
  const chosen = ranking(history, 'chosen', TOP_SIZE)
  const refused = ranking(history, 'refused', TOP_SIZE)
  if (chosen.length < TOP_SIZE || refused.length < TOP_SIZE) return null
  const top = new Set([...chosen, ...refused].map(({ id }) => id))
  const rounds = history.seenPairs.map((key) => key.split('|'))
  if (pending.length > 0) rounds.push(pending)
  let without = 0
  for (let i = rounds.length - 1; i >= 0 && !rounds[i]?.some((id) => top.has(id)); i--) without++
  return without >= FAVOURITE_EVERY - 1 ? top : null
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

/** An unreadable or outdated history starts over rather than breaking the game */
export function loadHistory(storage: Storage = localStorage): History {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null')
    return isHistory(parsed) ? parsed : emptyHistory()
  } catch {
    return emptyHistory()
  }
}

/** Storage may be full or blocked (private browsing): the game goes on without it */
export function saveHistory(history: History, storage: Storage = localStorage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(history))
  } catch {
    // The history is simply not kept.
  }
}

function isHistory(value: unknown): value is History {
  if (typeof value !== 'object' || value === null) return false
  const h = value as Partial<History>
  return (
    h.version === VERSION &&
    typeof h.dinners === 'number' &&
    Array.isArray(h.seenPairs) &&
    typeof h.chosen === 'object' &&
    h.chosen !== null &&
    typeof h.refused === 'object' &&
    h.refused !== null
  )
}
