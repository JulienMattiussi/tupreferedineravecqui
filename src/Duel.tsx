import { useCallback, useEffect, useRef, useState } from 'react'
import { DomainFilter } from '@/DomainFilter.tsx'
import { PersonCard, type CardState } from '@/PersonCard.tsx'
import { ShareButton } from '@/ShareButton.tsx'
import { favouritesDue, pairKey, type History } from '@/lib/history.ts'
import { PairPicker, type Pair } from '@/lib/pairs.ts'
import { pickRemark } from '@/lib/remarks.ts'
import { SHARE_PARAM, sharedDuelFrom } from '@/lib/share.ts'
import type { DomainFilter as Filter, Person } from '@/lib/types.ts'
import { loadDetails } from '@/lib/wiki.ts'

/** Once confirmed, the winner holds the middle of the stage, then fades out before the next pair */
const CHOSEN_MS = 1200
const LEAVE_MS = 200

/** The buttons rise once the chosen card has mostly reached the middle */
const CONFIRM_BUTTON =
  'cursor-pointer rounded border-2 px-4 py-1 font-display text-xl tracking-[0.15em] shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-5 sm:text-2xl sm:tracking-[0.2em] motion-safe:animate-rise'

/** The domain filter is hidden unless the page is opened with ?withfilter=true */
const showFilter = () => new URLSearchParams(window.location.search).get('withfilter') === 'true'

/** The game screen. The pool and the player's history belong to App, shared with the stats. */
export function Duel({
  pool,
  history,
  onChoice,
}: {
  pool: Person[]
  history: History
  onChoice: (winner: Person, loser: Person) => void
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const [pair, setPair] = useState<Pair | null>(null)
  const [chosen, setChosen] = useState<0 | 1 | null>(null)
  const [confirmed, setConfirmed] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [lastDuel, setLastDuel] = useState<{ winner: Person; loser: Person } | null>(null)
  /** Opened from a shared link: the shared pair, and who the sender chose */
  const [invite, setInvite] = useState(() => sharedDuelFrom(window.location.search, pool))
  const openingPair = useRef(invite?.pair)
  const [verdict, setVerdict] = useState<string | null>(null)
  const [remark, setRemark] = useState<string | null>(null)
  const picker = useRef<PairPicker | null>(null)
  const upcoming = useRef<Pair | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const seenPairs = useRef(new Set<string>())
  const latestHistory = useRef(history)

  useEffect(() => {
    seenPairs.current = new Set(history.seenPairs)
    latestHistory.current = history
  }, [history])

  const showNextPair = useCallback((activeFilter: Filter, reuseUpcoming = true, forced?: Pair) => {
    if (!picker.current) return
    window.clearTimeout(timer.current)
    const next =
      forced ??
      ((reuseUpcoming && upcoming.current) ||
        picker.current.next(activeFilter, favouritesDue(latestHistory.current)))
    upcoming.current = picker.current.next(
      activeFilter,
      favouritesDue(
        latestHistory.current,
        next.map((person) => person.id),
      ),
    )
    upcoming.current.forEach((person) =>
      loadDetails(person).then(({ photo }) => {
        if (photo) new Image().src = photo.url
      }),
    )
    setPair(next)
    setChosen(null)
    setConfirmed(false)
    setLeaving(false)
  }, [])

  useEffect(() => {
    picker.current = new PairPicker(pool, Math.random, (a, b) =>
      seenPairs.current.has(pairKey(a, b)),
    )
    if (openingPair.current) {
      // A reload goes back to the normal game
      const url = new URL(window.location.href)
      url.searchParams.delete(SHARE_PARAM)
      window.history.replaceState(null, '', url)
    }
    showNextPair('all', false, openingPair.current)
  }, [pool, showNextPair])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  function choose(side: 0 | 1) {
    if (pair && chosen === null) setChosen(side)
  }

  /** The choice only counts once confirmed: the stamp, the history, then the next pair */
  function confirm() {
    if (!pair || chosen === null || confirmed) return
    setConfirmed(true)
    const [winner, loser] = [pair[chosen], pair[chosen === 0 ? 1 : 0]]
    onChoice(winner, loser)
    setLastDuel({ winner, loser })
    const fromInvite = invite?.pair === pair
    setVerdict(
      fromInvite && invite.chosen
        ? `Ton ami·e avait choisi ${invite.chosen.name} : ${invite.chosen === winner ? 'vous êtes d’accord !' : 'pas d’accord !'}`
        : null,
    )
    if (fromInvite) setInvite(null)
    setRemark((previous) => pickRemark(previous))
    timer.current = window.setTimeout(() => {
      setLeaving(true)
      timer.current = window.setTimeout(() => showNextPair(filter), LEAVE_MS)
    }, CHOSEN_MS)
  }

  function changeFilter(value: Filter) {
    setFilter(value)
    showNextPair(value, false)
  }

  function cardState(side: 0 | 1): CardState {
    if (chosen === null) return 'idle'
    if (chosen !== side) return confirmed ? 'dismissed' : 'rejected'
    return confirmed ? 'winner' : 'chosen'
  }

  const plural = history.dinners > 1 ? 's' : ''

  const confirmButtons = (
    <>
      <button
        type="button"
        autoFocus
        onClick={confirm}
        className={`${CONFIRM_BUTTON} border-glow bg-glow text-night motion-safe:[animation-delay:250ms]`}
      >
        Confirmer
      </button>
      <button
        type="button"
        onClick={() => setChosen(null)}
        className={`${CONFIRM_BUTTON} border-haze bg-night/90 text-haze motion-safe:[animation-delay:350ms]`}
      >
        Annuler
      </button>
    </>
  )

  return (
    <div className="flex w-full flex-col items-center">
      <header className="flex flex-col items-center gap-1 text-center">
        <p className="flex flex-wrap items-center justify-center gap-x-4 font-display text-base tracking-[0.2em] whitespace-nowrap sm:text-lg">
          <span key={history.dinners} className="text-neon motion-safe:animate-pop">
            Manche {history.dinners + 1}
          </span>
          <span aria-hidden="true" className="hidden size-2 rounded-full bg-neon sm:block" />
          <span className="text-glow">Un invité : deux choix possibles</span>
        </p>
        <h1 className="flex items-center gap-2 font-display text-4xl leading-none tracking-wide text-glow sm:gap-4 sm:text-6xl">
          <img
            src={`${import.meta.env.BASE_URL}favicon.svg`}
            alt=""
            className="hidden size-[0.85em] shrink-0 -rotate-6 sm:block"
          />
          <span>Tu préfères dîner avec qui&nbsp;?</span>
        </h1>
        {showFilter() && <DomainFilter value={filter} onChange={changeFilter} />}
      </header>

      {invite?.pair === pair && (
        <p className="mt-3 font-display text-xl tracking-[0.15em] text-neon">
          On te pose la question : avec qui tu dînes ?
        </p>
      )}

      <main aria-live="polite" className="my-5 w-full">
        {pair && (
          <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-2 sm:gap-5">
            <PersonCard
              key={pair[0].id}
              person={pair[0]}
              side="left"
              state={cardState(0)}
              leaving={leaving}
              onChoose={() => choose(0)}
              actions={chosen === 0 && !confirmed && confirmButtons}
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
              actions={chosen === 1 && !confirmed && confirmButtons}
            />
          </div>
        )}
      </main>

      {verdict && <p className="font-display text-xl tracking-[0.1em] text-neon">{verdict}</p>}
      <div className="flex min-h-11 flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
        {lastDuel && (
          <>
            <p className="text-base font-bold text-glow">
              {`Ce soir, tu dînes avec ${lastDuel.winner.name}. ${remark} ${history.dinners} dîner${plural} réservé${plural}.`}
            </p>
            <ShareButton winner={lastDuel.winner} loser={lastDuel.loser} />
          </>
        )}
      </div>
    </div>
  )
}
