import { useState } from 'react'
import { CategoryTile } from '@/CategoryTile.tsx'
import { DomainFilter } from '@/DomainFilter.tsx'
import { RankingList } from '@/RankingList.tsx'
import { categoryExtremes } from '@/lib/categories.ts'
import { ranking, type History } from '@/lib/history.ts'
import type { DomainFilter as Filter, Person } from '@/lib/types.ts'

/** Below this, a top 10 says nothing yet */
const MIN_DINNERS = 5
const TOP = 10

const BUTTON =
  'cursor-pointer rounded border-2 px-4 py-1 font-display text-xl tracking-[0.2em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export function StatsView({
  pool,
  history,
  onReset,
}: {
  pool: Person[]
  history: History
  onReset: () => void
}) {
  const [confirming, setConfirming] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const byId = new Map(pool.map((p) => [p.id, p]))

  // People since removed from the pool are left out of the rankings.
  function top(kind: 'chosen' | 'refused') {
    return ranking(history, kind, Infinity)
      .flatMap(({ id, count }) => {
        const person = byId.get(id)
        return person && (filter === 'all' || person.domain === filter) ? [{ person, count }] : []
      })
      .slice(0, TOP)
  }

  const plural = history.dinners > 1 ? 's' : ''
  const extremes = history.dinners >= MIN_DINNERS ? categoryExtremes(history, pool) : null

  return (
    <section className="flex w-full flex-col items-center gap-6 py-2">
      <div className="flex items-center gap-5">
        <a
          href="#"
          aria-label="Retour au jeu"
          title="Retour au jeu"
          className="flex size-11 -rotate-3 items-center justify-center rounded-lg bg-glow text-night shadow-[0_0_0_3px_var(--color-night),0_0_0_5px_var(--color-glow)] transition hover:rotate-0 hover:bg-neon hover:text-white hover:shadow-[0_0_0_3px_var(--color-night),0_0_0_5px_var(--color-neon)] focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-white sm:size-12"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-7 sm:size-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </a>
        <h1 className="font-display text-5xl leading-none tracking-wide text-glow sm:text-6xl">
          Tes stats
        </h1>
      </div>
      <div className="grid w-full max-w-3xl grid-cols-2 items-stretch gap-x-4 gap-y-6 sm:grid-cols-[1fr_auto_1fr] sm:gap-x-8">
        <p className="col-span-2 flex flex-col items-center justify-self-center rounded-2xl sm:order-2 sm:col-span-1 sm:col-start-2 border-3 border-neon bg-stage px-10 py-3 shadow-[0_0_0_6px_var(--color-night),0_0_0_9px_var(--color-neon)]">
          <span className="font-display text-7xl leading-none sm:text-8xl">{history.dinners}</span>
          <span className="font-display text-xl tracking-[0.2em] text-haze">
            dîner{plural} réservé{plural}
          </span>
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

      {history.dinners < MIN_DINNERS ? (
        <p className="text-center text-haze">
          Encore {MIN_DINNERS - history.dinners} dîner{MIN_DINNERS - history.dinners > 1 ? 's' : ''}{' '}
          avant de voir tes classements.
        </p>
      ) : (
        <>
          <DomainFilter value={filter} onChange={setFilter} />
          <div className="grid w-full gap-6 sm:grid-cols-2">
            <RankingList title="Les plus invités" accent="glow" items={top('chosen')} />
            <RankingList title="Les plus recalés" accent="neon" items={top('refused')} />
          </div>
        </>
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {history.dinners > 0 &&
          (confirming ? (
            <p className="flex flex-wrap items-center justify-center gap-3">
              <span className="font-bold text-haze">Tout effacer ?</span>
              <button
                type="button"
                onClick={() => {
                  onReset()
                  setConfirming(false)
                }}
                className={`${BUTTON} border-neon bg-neon text-white`}
              >
                Oui, effacer
              </button>
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className={`${BUTTON} border-dim text-haze`}
              >
                Annuler
              </button>
            </p>
          ) : (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`${BUTTON} border-dim text-haze`}
            >
              Effacer mes stats
            </button>
          ))}
      </div>
    </section>
  )
}
