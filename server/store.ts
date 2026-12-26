import { Redis } from 'ioredis'
import { tallyVotes, type Vote } from '../src/lib/votes.js'

/**
 * The site-wide counters. In Redis when REDIS_URL is set (production): the
 * store is shared with other projects, so every key of this one starts with
 * `tpdaq:`. In memory otherwise (local dev, previews), lost on restart.
 */
interface GlobalCounts {
  dinners: number
  chosen: Record<string, number>
  refused: Record<string, number>
}

export interface Store {
  add(votes: Vote[]): Promise<void>
  read(): Promise<GlobalCounts>
}

const KEYS = {
  dinners: 'tpdaq:dinners',
  chosen: 'tpdaq:chosen',
  refused: 'tpdaq:refused',
} as const

export function memoryStore(): Store {
  const counts: GlobalCounts = { dinners: 0, chosen: {}, refused: {} }
  return {
    async add(votes) {
      const batch = tallyVotes(votes)
      counts.dinners += batch.dinners
      for (const kind of ['chosen', 'refused'] as const) {
        for (const [id, n] of Object.entries(batch[kind])) {
          counts[kind][id] = (counts[kind][id] ?? 0) + n
        }
      }
    },
    async read() {
      return structuredClone(counts)
    },
  }
}

function redisStore(redis: Redis): Store {
  return {
    async add(votes) {
      const batch = tallyVotes(votes)
      // One round trip, applied as a whole or not at all
      const multi = redis.multi().incrby(KEYS.dinners, batch.dinners)
      for (const [id, n] of Object.entries(batch.chosen)) multi.hincrby(KEYS.chosen, id, n)
      for (const [id, n] of Object.entries(batch.refused)) multi.hincrby(KEYS.refused, id, n)
      const results = await multi.exec()
      const failure = results?.find(([error]) => error)?.[0]
      if (failure) throw failure
    },
    async read() {
      const results = await redis
        .pipeline()
        .get(KEYS.dinners)
        .hgetall(KEYS.chosen)
        .hgetall(KEYS.refused)
        .exec()
      const value = (index: number) => {
        const [error, result] = results?.[index] ?? [new Error('No reply from Redis')]
        if (error) throw error
        return result
      }
      return {
        dinners: Number(value(0) ?? 0),
        chosen: numbers(value(1)),
        refused: numbers(value(2)),
      }
    },
  }
}

function numbers(hash: unknown): Record<string, number> {
  const entries = Object.entries((hash ?? {}) as Record<string, string>)
  return Object.fromEntries(entries.map(([id, n]) => [id, Number(n)]))
}

// One per warm instance: the connection is reused across requests.
let store: Store | undefined

export function getStore(): Store {
  const url = process.env.REDIS_URL
  store ??= url ? redisStore(new Redis(url, { maxRetriesPerRequest: 2 })) : memoryStore()
  return store
}
