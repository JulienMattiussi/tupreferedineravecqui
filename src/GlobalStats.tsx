import { useEffect, useState } from 'react'
import { StatsBoard } from '@/StatsBoard.tsx'
import { fetchGlobalStats, type GlobalStats as Stats } from '@/lib/globalStats.ts'
import type { Person } from '@/lib/types.ts'

/** Everyone's choices added up, anonymously (api/stats.ts) */
export function GlobalStats({ pool }: { pool: Person[] }) {
  const [stats, setStats] = useState<Stats | null | 'loading'>('loading')

  useEffect(() => {
    let current = true
    fetchGlobalStats().then((s) => current && setStats(s))
    return () => {
      current = false
    }
  }, [])

  if (stats === 'loading') return <p className="text-haze">Chargement des stats du site…</p>
  if (!stats)
    return (
      <p role="alert" className="text-center text-neon">
        Les stats du site sont indisponibles pour le moment.
      </p>
    )
  return (
    <StatsBoard
      pool={pool}
      tally={stats}
      dinners={stats.dinners}
      scope="sur le site"
      waiting="les classements du site"
      splitDuels={10}
      versus={stats.versus}
    />
  )
}
