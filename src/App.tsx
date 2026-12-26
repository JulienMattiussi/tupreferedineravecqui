import { useCallback, useEffect, useRef, useState } from 'react'
import { DomainFilter } from '@/DomainFilter.tsx'
import { PersonCard, type CardState } from '@/PersonCard.tsx'
import { PairPicker, type Pair } from '@/lib/pairs.ts'
import type { DomainFilter as Filter, Person } from '@/lib/types.ts'
import { loadDetails } from '@/lib/wiki.ts'

/** The chosen card holds the middle of the stage, then fades out before the next pair */
const CHOSEN_MS = 1200
const LEAVE_MS = 200

/** The domain filter is hidden unless the page is opened with ?withfilter=true */
const showFilter = () => new URLSearchParams(window.location.search).get('withfilter') === 'true'

export function App() {
  const [loadError, setLoadError] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [pair, setPair] = useState<Pair | null>(null)
  const [chosen, setChosen] = useState<0 | 1 | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [lastChoice, setLastChoice] = useState<string | null>(null)
  const [choices, setChoices] = useState(0)
  const picker = useRef<PairPicker | null>(null)
  const upcoming = useRef<Pair | null>(null)
  const timer = useRef<number | undefined>(undefined)

  const showNextPair = useCallback((activeFilter: Filter, reuseUpcoming = true) => {
    if (!picker.current) return
    window.clearTimeout(timer.current)
    const next = (reuseUpcoming && upcoming.current) || picker.current.next(activeFilter)
    upcoming.current = picker.current.next(activeFilter)
    upcoming.current.forEach((person) =>
      loadDetails(person).then(({ photo }) => {
        if (photo) new Image().src = photo.url
      }),
    )
    setPair(next)
    setChosen(null)
    setLeaving(false)
  }, [])

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}people.json`)
      .then((res) => res.json() as Promise<Person[]>)
      .then((pool) => {
        picker.current = new PairPicker(pool)
        showNextPair('all', false)
      })
      .catch(() => setLoadError(true))
  }, [showNextPair])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const choose = useCallback(
    (side: 0 | 1) => {
      if (!pair || chosen !== null) return
      setChosen(side)
      setLastChoice(pair[side].name)
      setChoices((n) => n + 1)
      timer.current = window.setTimeout(() => {
        setLeaving(true)
        timer.current = window.setTimeout(() => showNextPair(filter), LEAVE_MS)
      }, CHOSEN_MS)
    },
    [pair, chosen, filter, showNextPair],
  )

  function changeFilter(value: Filter) {
    setFilter(value)
    showNextPair(value, false)
  }

  function cardState(side: 0 | 1): CardState {
    if (chosen === null) return 'idle'
    return chosen === side ? 'chosen' : 'dismissed'
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center px-3 pt-3 pb-6 sm:px-4">
      <header className="flex flex-col items-center gap-1 text-center">
        <p className="flex flex-wrap items-center justify-center gap-x-4 font-display text-base tracking-[0.2em] whitespace-nowrap sm:text-lg">
          <span key={choices} className="text-neon motion-safe:animate-pop">
            Manche {choices + 1}
          </span>
          <span aria-hidden="true" className="hidden size-2 rounded-full bg-neon sm:block" />
          <span className="text-glow">Un invité : deux choix possibles</span>
        </p>
        <h1 className="font-display text-4xl leading-none tracking-wide text-glow sm:text-6xl">
          Tu préfères dîner avec qui&nbsp;?
        </h1>
        {showFilter() && <DomainFilter value={filter} onChange={changeFilter} />}
      </header>

      <main aria-live="polite" className="my-5 w-full">
        {loadError && (
          <p role="alert" className="text-center text-neon">
            Impossible de charger la liste des invités. Recharge la page.
          </p>
        )}
        {pair && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-5">
            <PersonCard
              key={pair[0].id}
              person={pair[0]}
              side="left"
              state={cardState(0)}
              leaving={leaving}
              onChoose={() => choose(0)}
            />
            <div
              key={`${pair[0].id}-${pair[1].id}`}
              aria-hidden="true"
              className={`self-center justify-self-center font-display text-xl leading-none text-neon transition-opacity motion-safe:animate-pop sm:text-7xl ${chosen === null ? '' : 'opacity-0'}`}
            >
              VS
            </div>
            <PersonCard
              key={pair[1].id}
              person={pair[1]}
              side="right"
              state={cardState(1)}
              leaving={leaving}
              onChoose={() => choose(1)}
            />
          </div>
        )}
      </main>

      <footer className="flex flex-col items-center gap-3 text-center text-sm text-haze">
        <p className="min-h-6 text-base font-bold text-glow">
          {lastChoice &&
            `Ce soir, tu dînes avec ${lastChoice}. ${choices} dîner${choices > 1 ? 's' : ''} réservé${choices > 1 ? 's' : ''}.`}
        </p>
        <p className="text-xs text-dim">
          Données :{' '}
          <a href="https://www.wikidata.org" target="_blank" rel="noopener" className="underline">
            Wikidata
          </a>{' '}
          et{' '}
          <a href="https://fr.wikipedia.org" target="_blank" rel="noopener" className="underline">
            Wikipédia
          </a>
          , photos : Wikimedia Commons (auteurs et licences sous chaque photo).
        </p>
      </footer>
    </div>
  )
}
