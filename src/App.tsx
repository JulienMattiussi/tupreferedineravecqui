import { useEffect, useState } from 'react'
import { Duel } from '@/Duel.tsx'
import { StatsView } from '@/StatsView.tsx'
import { emptyHistory, loadHistory, recordChoice, saveHistory } from '@/lib/history.ts'
import { BATCH_SIZE, beacon, flushOutbox, queueVote } from '@/lib/outbox.ts'
import type { Person } from '@/lib/types.ts'

type View = 'duel' | 'stats'

const currentView = (): View => (window.location.hash === '#stats' ? 'stats' : 'duel')

const NAV_LINK =
  'rounded border-2 border-glow px-3 py-0.5 font-display text-lg tracking-[0.2em] text-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

export function App() {
  const [pool, setPool] = useState<Person[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [history, setHistory] = useState(() => loadHistory())
  const [view, setView] = useState(currentView)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}people.json`)
      .then((res) => res.json() as Promise<Person[]>)
      .then(setPool)
      .catch(() => setLoadError(true))
  }, [])

  useEffect(() => {
    const onHashChange = () => setView(currentView())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => saveHistory(history), [history])

  // Choices left over from a previous visit go first, the rest when the page is left
  useEffect(() => {
    const flush = () => flushOutbox(beacon)
    const onHide = () => document.visibilityState === 'hidden' && flush()
    flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
    }
  }, [])

  function recordDinner(winner: Person, loser: Person) {
    setHistory((h) => recordChoice(h, winner.id, loser.id))
    if (queueVote([winner.id, loser.id]) >= BATCH_SIZE) flushOutbox(beacon)
  }

  return (
    <div className="relative mx-auto flex min-h-screen max-w-5xl flex-col items-center px-3 pt-3 pb-6 sm:px-4">
      {view === 'duel' && (
        <nav className="mb-2 self-end sm:absolute sm:top-3 sm:right-4 sm:mb-0">
          <a href="#stats" className={NAV_LINK}>
            Les stats
          </a>
        </nav>
      )}

      {loadError && (
        <p role="alert" className="my-10 text-center text-neon">
          Impossible de charger la liste des invités. Recharge la page.
        </p>
      )}
      {pool && (
        <>
          {/* Hidden rather than unmounted, so the round in progress survives a look at the stats */}
          <div hidden={view !== 'duel'} className="w-full">
            <Duel pool={pool} history={history} onChoice={recordDinner} />
          </div>
          {view === 'stats' && (
            <StatsView pool={pool} history={history} onReset={() => setHistory(emptyHistory())} />
          )}
        </>
      )}

      <footer className="mt-auto pt-3 text-center text-xs text-dim">
        Données :{' '}
        <a href="https://www.wikidata.org" target="_blank" rel="noopener" className="underline">
          Wikidata
        </a>{' '}
        et{' '}
        <a href="https://fr.wikipedia.org" target="_blank" rel="noopener" className="underline">
          Wikipédia
        </a>
        , photos : Wikimedia Commons (auteurs et licences sous chaque photo). Tes stats restent dans
        ce navigateur : seuls tes choix, anonymes, comptent dans les stats du site.
        <p className="mt-1">
          <a
            href="https://github.com/JulienMattiussi/tupreferedineravecqui"
            target="_blank"
            rel="noopener noreferrer"
            className="transition-colors hover:text-glow"
          >
            Made with{' '}
            <span role="img" aria-label="amour">
              ❤️
            </span>{' '}
            by YavaDeus
          </a>
        </p>
      </footer>
    </div>
  )
}
