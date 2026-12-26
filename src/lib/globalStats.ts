import type { Tally } from '@/lib/rankings.ts'

export interface GlobalStats extends Tally {
  dinners: number
}

export function parseGlobalStats(value: unknown): GlobalStats | null {
  if (typeof value !== 'object' || value === null) return null
  const { dinners, chosen, refused } = value as Partial<Record<keyof GlobalStats, unknown>>
  if (typeof dinners !== 'number' || !isCounts(chosen) || !isCounts(refused)) return null
  return { dinners, chosen, refused }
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
