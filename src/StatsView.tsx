import { useState } from 'react'
import { GlobalStats } from '@/GlobalStats.tsx'
import { StatsBoard } from '@/StatsBoard.tsx'
import type { History } from '@/lib/history.ts'
import { versusOf } from '@/lib/rivals.ts'
import type { Person } from '@/lib/types.ts'

const TABS = { mine: 'Mes stats', site: 'Tout le monde' } as const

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
  const [tab, setTab] = useState<keyof typeof TABS>('mine')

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
          {tab === 'mine' ? 'Tes stats' : 'Stats du site'}
        </h1>
      </div>
      <div role="tablist" aria-label="Stats" className="flex gap-2">
        {(['mine', 'site'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`${BUTTON} ${tab === value ? 'border-glow bg-glow text-night' : 'border-spot text-haze'}`}
          >
            {TABS[value]}
          </button>
        ))}
      </div>

      {tab === 'site' ? (
        <GlobalStats pool={pool} />
      ) : (
        <StatsBoard
          pool={pool}
          tally={history}
          dinners={history.dinners}
          waiting="de voir tes classements"
          splitDuels={4}
          versus={history.results && versusOf(history.results, pool)}
        />
      )}

      <div className="flex flex-wrap items-center justify-center gap-3">
        {tab === 'mine' &&
          history.dinners > 0 &&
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
