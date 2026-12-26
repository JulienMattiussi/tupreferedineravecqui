import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DomainIcon } from '@/DomainIcon.tsx'
import { Silhouette, type Spotlight } from '@/Silhouette.tsx'
import { ageOf } from '@/lib/pairs.ts'
import { domainLabel, type Person, type PersonDetails } from '@/lib/types.ts'
import { loadDetails, photoCredit } from '@/lib/wiki.ts'

/** chosen: picked, waiting for confirmation; winner: confirmed, stamped */
export type CardState = 'idle' | 'chosen' | 'winner' | 'rejected' | 'dismissed'

const STATE_CLASSES: Record<CardState, string> = {
  idle: 'hover:-translate-y-1',
  chosen: 'z-10 scale-[1.06] sm:scale-[1.03]',
  winner: 'z-10 scale-[1.06] sm:scale-[1.03]',
  rejected: 'pointer-events-none scale-75 opacity-40 grayscale',
  dismissed: 'pointer-events-none scale-75 opacity-0 grayscale',
}

/** Each side of the stage has its own spotlight colour, whatever the domain. */
export type Side = 'left' | 'right'

const SPOTLIGHT: Record<Side, Spotlight> = { left: 'glow', right: 'neon' }

const SIDE_CLASSES: Record<
  Side,
  { frame: string; photo: string; badge: string; stamp: string; enter: string }
> = {
  left: {
    frame: 'border-glow shadow-[0_0_0_6px_var(--color-night),0_0_0_9px_var(--color-glow)]',
    photo: 'border-glow',
    badge: 'bg-glow',
    stamp: 'bg-glow text-night',
    enter: 'motion-safe:animate-enter-left',
  },
  right: {
    frame: 'border-neon shadow-[0_0_0_6px_var(--color-night),0_0_0_9px_var(--color-neon)]',
    photo: 'border-neon',
    badge: 'bg-neon',
    stamp: 'bg-neon text-white',
    enter: 'motion-safe:animate-enter-right',
  },
}

/**
 * Re-mounted per person (keyed by id), so the details state never leaks between people.
 * Once chosen, the card moves to the middle of the stage and waits for confirmation
 * before getting the winner stamp; `leaving` fades it out before the next pair.
 */
export function PersonCard({
  person,
  side,
  state,
  leaving,
  onChoose,
  actions,
}: {
  person: Person
  side: Side
  state: CardState
  leaving: boolean
  onChoose: () => void
  /** Shown over the photo; kept out of the card's button, which cannot hold other buttons */
  actions?: ReactNode
}) {
  const [details, setDetails] = useState<PersonDetails | null>(null)
  const [photoLoaded, setPhotoLoaded] = useState(false)
  const [shiftToCenter, setShiftToCenter] = useState(0)
  const card = useRef<HTMLElement>(null)

  function choose() {
    // Once moved, the card's own position is the middle: measuring again would send it back.
    if (state !== 'idle') return
    const stage = card.current?.parentElement?.getBoundingClientRect()
    const own = card.current?.getBoundingClientRect()
    if (stage && own) setShiftToCenter(stage.left + stage.width / 2 - (own.left + own.width / 2))
    onChoose()
  }

  useEffect(() => {
    let active = true
    loadDetails(person).then((loaded) => active && setDetails(loaded))
    return () => {
      active = false
    }
  }, [person])

  const colors = SIDE_CLASSES[side]

  return (
    <article
      ref={card}
      inert={state === 'rejected' || state === 'dismissed'}
      style={
        state === 'chosen' || state === 'winner' ? { translate: `${shiftToCenter}px 0` } : undefined
      }
      className={`relative flex flex-col rounded-2xl border-3 bg-stage transition duration-500 ease-out ${colors.frame} ${colors.enter} ${STATE_CLASSES[state]} ${leaving ? 'opacity-0 duration-200' : ''}`}
    >
      <button
        type="button"
        onClick={choose}
        aria-label={`Dîner avec ${person.name}`}
        className="flex flex-1 cursor-pointer flex-col rounded-2xl text-left select-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <div className="relative aspect-[2/3] w-full shrink-0 overflow-hidden rounded-t-[13px] bg-spot sm:aspect-[8/7]">
          {details && !details.photo && (
            <Silhouette
              female={person.female}
              spotlight={SPOTLIGHT[side]}
              className="absolute inset-0"
            />
          )}
          {details?.photo && (
            <img
              src={details.photo.url}
              alt={person.name}
              onLoad={() => setPhotoLoaded(true)}
              className={`absolute inset-0 h-full w-full object-cover object-[center_25%] transition-opacity duration-300 ${photoLoaded ? '' : 'opacity-0'}`}
            />
          )}
          {state === 'winner' && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-4 flex justify-center motion-safe:animate-pop"
            >
              <span
                className={`-rotate-6 rounded-lg border-4 border-night px-3 py-1 font-display text-2xl tracking-wider whitespace-nowrap sm:px-4 shadow-[6px_6px_0_var(--color-night)] sm:text-6xl ${colors.stamp}`}
              >
                Vainqueur !
              </span>
            </span>
          )}
        </div>
        <div
          className={`flex flex-col items-start gap-1 border-t-4 bg-night px-3 py-2 sm:px-5 sm:py-3 ${colors.photo}`}
        >
          <span
            className={`inline-flex items-center gap-1.5 rounded px-2 font-display text-sm tracking-[0.12em] whitespace-nowrap text-night sm:text-lg sm:tracking-[0.2em] ${colors.badge}`}
          >
            <DomainIcon domain={person.domain} className="size-[1em]" />
            {domainLabel(person)}
          </span>
          <h2 className="font-display text-2xl leading-none tracking-wide sm:text-5xl">
            {person.name}
          </h2>
        </div>
        <div className="flex flex-col gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
          <p className="text-sm font-bold text-haze sm:text-base">
            {ageOf(person.birthDate)} ans · {capitalize(person.role)}
          </p>
          <p className={`hidden leading-relaxed sm:block ${details ? 'text-haze' : 'text-dim'}`}>
            {details?.summary ?? 'Chargement…'}
          </p>
        </div>
      </button>
      <footer className="flex flex-col gap-1 px-3 pt-2 pb-3 text-[10px] text-dim sm:px-5 sm:pb-4 sm:text-[11px]">
        <a href={person.wikipediaUrl} target="_blank" rel="noopener" className="underline">
          Lire sur Wikipédia
        </a>
        {details?.photo && (
          <p>
            Photo :{' '}
            <a href={details.photo.sourceUrl} target="_blank" rel="noopener">
              {photoCredit(details.photo)}
            </a>
          </p>
        )}
      </footer>
      {actions && (
        <div className="pointer-events-none absolute inset-x-0 top-0 flex aspect-[2/3] items-end justify-center rounded-t-[13px] bg-gradient-to-t from-night/80 via-transparent to-transparent p-3 motion-safe:animate-fade sm:aspect-[8/7] sm:p-5">
          <div className="pointer-events-auto flex flex-col items-stretch gap-2 sm:flex-row">
            {actions}
          </div>
        </div>
      )}
    </article>
  )
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
