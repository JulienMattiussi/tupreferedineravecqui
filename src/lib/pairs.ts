import type { DomainFilter, Person } from '@/lib/types.ts'

const RECENT_SIZE = 20

export type Pair = [Person, Person]

/**
 * Draws random pairs from the pool, keeping the last people shown out of the
 * next draws so the same faces do not come back every few rounds.
 */
export class PairPicker {
  private recent: string[] = []
  private readonly pool: Person[]
  private readonly random: () => number

  constructor(pool: Person[], random: () => number = Math.random) {
    this.pool = pool
    this.random = random
  }

  next(filter: DomainFilter): Pair {
    const candidates = filter === 'all' ? this.pool : this.pool.filter((p) => p.domain === filter)
    if (candidates.length < 2) throw new Error(`Not enough people for domain ${filter}`)

    // A small domain must still leave at least two people to draw from.
    const recentLimit = Math.min(RECENT_SIZE, candidates.length - 2)
    const recent = new Set(this.recent.slice(Math.max(0, this.recent.length - recentLimit)))
    const fresh = candidates.filter((p) => !recent.has(p.id))

    const first = this.pick(fresh)
    const second = this.pick(fresh.filter((p) => p.id !== first.id))
    this.recent = [...this.recent, first.id, second.id].slice(-RECENT_SIZE)
    return [first, second]
  }

  private pick(items: Person[]): Person {
    const item = items[Math.floor(this.random() * items.length)]
    if (!item) throw new Error('Cannot pick from an empty list')
    return item
  }
}

export function ageOf(birthDate: string, today = new Date()): number {
  const [year = 0, month = 1, day = 1] = birthDate.split('-').map(Number)
  const age = today.getFullYear() - year
  const beforeBirthday =
    today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)
  return beforeBirthday ? age - 1 : age
}
