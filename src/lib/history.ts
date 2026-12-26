/**
 * The player's own history, kept in this browser only (localStorage): the
 * pairs already played, and how often each person was chosen or refused.
 * Nothing here ever leaves the browser (see AGENTS.md, phase 3).
 */

import { ranking, type Tally } from '@/lib/rankings.ts'

const STORAGE_KEY = 'tpdaq:history'
const VERSION = 1

export interface History extends Tally {
  version: typeof VERSION
  dinners: number
  seenPairs: string[]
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
