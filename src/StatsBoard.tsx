import { useState } from 'react'
import { CategoryTile } from '@/CategoryTile.tsx'
import { DomainFilter } from '@/DomainFilter.tsx'
import { DividedList } from '@/DividedList.tsx'
import { RankingList } from '@/RankingList.tsx'
import { categoryExtremes, categoryRates } from '@/lib/categories.ts'
import { divisive, ranking, type Tally } from '@/lib/rankings.ts'
import { rivals } from '@/lib/rivals.ts'
import type { Versus } from '@/lib/votes.ts'
import type { DomainFilter as Filter, Person } from '@/lib/types.ts'

/** Below this, a top 10 says nothing yet */
const MIN_DINNERS = 5
const TOP = 10
const DIVIDED = 5

/** The dinner count, the categories (favourite, least liked, every rate), both top 10s and their rivals */
export function StatsBoard({
  pool,
  tally,
  dinners,
  scope = '',
  waiting,
  splitDuels,
  versus,
}: {
  pool: Person[]
  tally: Tally
  dinners: number
  /** After "dîners réservés", e.g. "sur le site" */
  scope?: string
  /** Ends "Encore 3 dîners … avant", shown instead of the rankings below MIN_DINNERS */
  waiting: string
  /** The fewest duels before an even split means something */
  splitDuels: number
  /** Who beats whom, by category: absent while nothing was counted */
  versus?: Versus
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const byId = new Map(pool.map((p) => [p.id, p]))

  // People since removed from the pool are left out of the rankings.
  function shown<T extends { id: string }>(items: T[], limit: number) {
    return items
      .flatMap((item) => {
        const person = byId.get(item.id)
        return person && (filter === 'all' || person.domain === filter)
          ? [{ ...item, person, ...(versus && rivals(versus, item.id)) }]
          : []
      })
      .slice(0, limit)
  }
  const top = (kind: 'chosen' | 'refused') => shown(ranking(tally, kind, Infinity), TOP)
  const divided = shown(divisive(tally, splitDuels), DIVIDED)

  const plural = dinners > 1 ? 's' : ''
  const missing = MIN_DINNERS - dinners
  const where = scope ? ` ${scope}` : ''
  const rates = dinners >= MIN_DINNERS ? categoryRates(tally, pool) : []
  const extremes = categoryExtremes(rates)

  return (
    <>
      <div className="grid w-full max-w-3xl grid-cols-2 items-stretch gap-x-4 gap-y-6 sm:grid-cols-[1fr_auto_1fr] sm:gap-x-8">
        <p className="col-span-2 flex flex-col items-center justify-self-center rounded-2xl border-3 border-neon bg-stage px-10 py-3 shadow-[0_0_0_6px_var(--color-night),0_0_0_9px_var(--color-neon)] sm:order-2 sm:col-span-1 sm:col-start-2">
          <span className="font-display text-7xl leading-none sm:text-8xl">{dinners}</span>
          <span className="text-center font-display text-xl tracking-[0.2em] text-haze">
            dîner{plural} réservé{plural}
          </span>
          {scope && <span className="font-display text-lg tracking-[0.2em] text-dim">{scope}</span>}
        </p>
        {extremes && (
          <>
            <CategoryTile
              title="Catégorie favorite"
              score={extremes.best}
              accent="glow"
              className="sm:order-1"
            />
            <CategoryTile
              title="La moins appréciée"
              score={extremes.worst}
              accent="neon"
              className="sm:order-3"
            />
          </>
        )}
      </div>

      {dinners < MIN_DINNERS ? (
        <p className="text-center text-haze">
          Encore {missing} dîner{missing > 1 ? 's' : ''}
          {where} avant {waiting}.
        </p>
      ) : (
        <>
          <DomainFilter value={filter} onChange={setFilter} rates={rates} />
          <div className="grid w-full gap-6 sm:grid-cols-2">
            <RankingList title="Les plus invités" accent="glow" items={top('chosen')} />
            <RankingList title="Les plus recalés" accent="neon" items={top('refused')} />
          </div>
          {divided.length > 0 && <DividedList items={divided} />}
        </>
      )}
    </>
  )
}
