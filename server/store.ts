import { Redis } from 'ioredis'
import type { Counts, VoteTally } from '../src/lib/votes.js'

/**
 * The site-wide counters. In Redis when REDIS_URL is set (production): the
 * store is shared with other projects, so every key of this one starts with
 * `tpdaq:`. In memory otherwise (local dev, previews), lost on restart.
 */
type GlobalCounts = VoteTally

export interface Store {
  add(batch: VoteTally): Promise<void>
  read(): Promise<GlobalCounts>
}

const HASHES = {
  chosen: 'tpdaq:chosen',
  refused: 'tpdaq:refused',
  beat: 'tpdaq:beat',
  lostTo: 'tpdaq:lostto',
} as const
const DINNERS = 'tpdaq:dinners'
const HASH_NAMES = Object.keys(HASHES) as (keyof typeof HASHES)[]

export function memoryStore(): Store {
  const counts: GlobalCounts = { dinners: 0, chosen: {}, refused: {}, beat: {}, lostTo: {} }
  return {
    async add(batch) {
      counts.dinners += batch.dinners
      for (const name of HASH_NAMES) {
        for (const [key, n] of Object.entries(batch[name])) {
          counts[name][key] = (counts[name][key] ?? 0) + n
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
    async add(batch) {
      // One round trip, applied as a whole or not at all
      const multi = redis.multi().incrby(DINNERS, batch.dinners)
      for (const name of HASH_NAMES) {
        for (const [key, n] of Object.entries(batch[name])) multi.hincrby(HASHES[name], key, n)
      }
      const results = await multi.exec()
      const failure = results?.find(([error]) => error)?.[0]
      if (failure) throw failure
    },
    async read() {
      const pipeline = redis.pipeline().get(DINNERS)
      for (const name of HASH_NAMES) pipeline.hgetall(HASHES[name])
      const results = await pipeline.exec()
      const value = (index: number) => {
        const [error, result] = results?.[index] ?? [new Error('No reply from Redis')]
        if (error) throw error
        return result
      }
      const counts: GlobalCounts = {
        dinners: Number(value(0) ?? 0),
        chosen: {},
        refused: {},
        beat: {},
        lostTo: {},
      }
      HASH_NAMES.forEach((name, index) => {
        counts[name] = numbers(value(index + 1))
      })
      return counts
    },
  }
}

function numbers(hash: unknown): Counts {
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
