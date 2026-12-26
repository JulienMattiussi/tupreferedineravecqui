import { MAX_VOTES_PER_BATCH, type Vote } from '@/lib/votes.ts'

/**
 * The choices waiting to be sent to the site-wide stats. Kept in localStorage
 * so that a tab killed before sending them (mobile) sends them on the next
 * visit. Only the two ids of each dinner: nothing about the player.
 */
const STORAGE_KEY = 'tpdaq:outbox'

/** Sent in batches, to spare the shared Redis store */
export const BATCH_SIZE = 10

/** Offline for long: the oldest choices give way rather than filling the storage */
const MAX_WAITING = 200

export type Send = (body: string) => boolean

export function loadOutbox(storage: Storage = localStorage): Vote[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as Vote[]) : []
  } catch {
    return []
  }
}

function saveOutbox(votes: Vote[], storage: Storage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(votes))
  } catch {
    // Storage full or blocked: these choices are simply not counted.
  }
}

export function queueVote(vote: Vote, storage: Storage = localStorage): number {
  const votes = [...loadOutbox(storage), vote].slice(-MAX_WAITING)
  saveOutbox(votes, storage)
  return votes.length
}

/**
 * Sends everything waiting, batch by batch. A batch leaves the outbox as soon
 * as the browser accepts it: losing one on a failed delivery skews the stats
 * less than counting it twice.
 */
export function flushOutbox(send: Send, storage: Storage = localStorage) {
  let votes = loadOutbox(storage)
  while (votes.length > 0 && send(JSON.stringify(votes.slice(0, MAX_VOTES_PER_BATCH)))) {
    votes = votes.slice(MAX_VOTES_PER_BATCH)
    saveOutbox(votes, storage)
  }
}

/** sendBeacon still delivers while the page is closing */
export const beacon: Send = (body) => navigator.sendBeacon?.('/api/votes', body) ?? false
