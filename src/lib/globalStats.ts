import type { Tally } from '@/lib/rankings.ts'
import type { Versus } from '@/lib/votes.ts'

export interface GlobalStats extends Tally {
  dinners: number
  /** Missing from replies served before it was counted */
  versus?: Versus
}

export function parseGlobalStats(value: unknown): GlobalStats | null {
  if (typeof value !== 'object' || value === null) return null
  const { dinners, chosen, refused, beat, lostTo } = value as Record<string, unknown>
  if (typeof dinners !== 'number' || !isCounts(chosen) || !isCounts(refused)) return null
  const versus = isCounts(beat) && isCounts(lostTo) ? { beat, lostTo } : undefined
  return { dinners, chosen, refused, ...(versus && { versus }) }
}

function isCounts(value: unknown): value is Record<string, number> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((n) => typeof n === 'number')
  )
}

export async function fetchGlobalStats(): Promise<GlobalStats | null> {
  try {
    const response = await fetch('/api/stats')
    return response.ok ? parseGlobalStats(await response.json()) : null
  } catch {
    return null
  }
}
