import type { DomainFilter, Person } from '@/lib/types.ts'

const RECENT_SIZE = 20
const MAX_DRAWS = 50

export type Pair = [Person, Person]

/**
 * Draws random pairs from the pool, keeping the last people shown out of the
 * next draws so the same faces do not come back every few rounds, and never
 * drawing a pair the player has already played (`isSeen`). With hundreds of
 * people that is a few draws at most; once a small domain is exhausted, the
 * last draw is kept rather than looping forever.
 * `required` asks for one of these people in the pair, recently shown or not.
 */
export class PairPicker {
  private recent: string[] = []
  private readonly pool: Person[]
  private readonly random: () => number
  private readonly isSeen: (a: string, b: string) => boolean

  constructor(
    pool: Person[],
    random: () => number = Math.random,
    isSeen: (a: string, b: string) => boolean = () => false,
  ) {
    this.pool = pool
    this.random = random
    this.isSeen = isSeen
  }

  next(filter: DomainFilter, required: Set<string> | null = null): Pair {
    const candidates = filter === 'all' ? this.pool : this.pool.filter((p) => p.domain === filter)
    if (candidates.length < 2) throw new Error(`Not enough people for domain ${filter}`)

    // A small domain must still leave at least two people to draw from.
    const recentLimit = Math.min(RECENT_SIZE, candidates.length - 2)
    const recent = new Set(this.recent.slice(Math.max(0, this.recent.length - recentLimit)))
    const fresh = candidates.filter((p) => !recent.has(p.id))
    const wanted = required ? candidates.filter((p) => required.has(p.id)) : []
    const firsts = wanted.length > 0 ? wanted : fresh

    let pair = this.draw(firsts, fresh)
    for (let i = 1; i < MAX_DRAWS && this.isSeen(pair[0].id, pair[1].id); i++) {
      pair = this.draw(firsts, fresh)
    }
    // A required person would otherwise always stand on the left.
    if (wanted.length > 0 && this.random() < 0.5) pair = [pair[1], pair[0]]
    this.recent = [...this.recent, pair[0].id, pair[1].id].slice(-RECENT_SIZE)
    return pair
  }

  private draw(firsts: Person[], people: Person[]): Pair {
    const first = this.pick(firsts)
    return [first, this.pick(people.filter((p) => p.id !== first.id))]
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
