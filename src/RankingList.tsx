import { DomainIcon } from '@/DomainIcon.tsx'
import { RankingAvatar } from '@/RankingAvatar.tsx'
import { rankTiers, sharedRanks, type Tier } from '@/lib/rankings.ts'
import { domainLabel, type Person } from '@/lib/types.ts'

/** A full list spreads over the height of its neighbour; a short one stays packed at the top */
const FULL = 10

export type Accent = 'glow' | 'neon'

const ACCENT_CLASSES: Record<
  Accent,
  { frame: string; title: string; bar: string; badge: string; halo: string }
> = {
  glow: {
    frame: 'border-glow',
    title: 'text-glow',
    bar: 'bg-glow',
    badge: 'bg-glow text-night',
    halo: 'shadow-[0_0_24px_-4px_var(--color-glow)]',
  },
  neon: {
    frame: 'border-neon',
    title: 'text-neon',
    bar: 'bg-neon',
    badge: 'bg-neon text-white',
    halo: 'shadow-[0_0_24px_-4px_var(--color-neon)]',
  },
}

const TIER_CLASSES: Record<
  Tier,
  { row: string; avatar: string; rank: string; name: string; count: string }
> = {
  winner: {
    row: 'rounded-xl border-2 bg-night p-3',
    avatar: 'size-20 border-3',
    rank: 'size-8 text-2xl',
    name: 'font-display text-3xl leading-none tracking-wide text-balance',
    count: 'text-5xl',
  },
  podium: {
    row: 'px-1',
    avatar: 'size-14 border-2',
    rank: 'size-6 text-lg',
    name: 'truncate font-bold',
    count: 'text-3xl',
  },
  rest: {
    row: 'px-1',
    avatar: 'size-9 border-2 opacity-80',
    rank: 'size-5 text-sm',
    name: 'truncate text-sm font-semibold',
    count: 'text-xl text-haze',
  },
}

export function RankingList({
  title,
  accent,
  items,
}: {
  title: string
  accent: Accent
  items: { person: Person; count: number }[]
}) {
  const colors = ACCENT_CLASSES[accent]
  const max = Math.max(1, ...items.map((item) => item.count))
  const counts = items.map((item) => item.count)
  const ranks = sharedRanks(counts)
  const tiers = rankTiers(counts)

  return (
    <section className={`flex flex-col rounded-2xl border-3 bg-stage p-4 sm:p-5 ${colors.frame}`}>
      <h2 className={`font-display text-3xl tracking-wide ${colors.title}`}>{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-dim">Personne pour l'instant.</p>
      ) : (
        <ol
          className={`mt-3 flex flex-1 flex-col gap-3 ${items.length >= FULL ? 'justify-between' : ''}`}
        >
          {items.map(({ person, count }, index) => {
            const rank = ranks[index] ?? index + 1
            const tier = tiers[index] ?? 'rest'
            const firstAfterPodium = tier === 'rest' && index > 0 && tiers[index - 1] !== 'rest'
            const sizes = TIER_CLASSES[tier]
            return (
              <li
                key={person.id}
                className={`grid grid-cols-[auto_1fr_auto] items-center gap-3 ${sizes.row} ${tier === 'winner' ? `${colors.frame} ${colors.halo}` : ''} ${firstAfterPodium ? 'mt-1 border-t border-spot pt-4' : ''}`}
              >
                <span className="relative">
                  <RankingAvatar
                    person={person}
                    spotlight={accent}
                    className={`${sizes.avatar} ${colors.frame}`}
                  />
                  <span
                    className={`absolute -bottom-1 -left-1 flex items-center justify-center rounded-full font-display leading-none pointer-events-none ring-2 ring-night ${sizes.rank} ${tier === 'rest' ? 'bg-spot text-haze' : colors.badge}`}
                  >
                    {rank}
                  </span>
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <a
                      href={person.wikipediaUrl}
                      target="_blank"
                      rel="noopener"
                      title="Lire sur Wikipédia"
                      className={`underline decoration-dim underline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-white ${sizes.name}`}
                    >
                      {person.name}
                    </a>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-dim">
                      <DomainIcon domain={person.domain} className="size-3" />
                      {domainLabel(person)}
                    </span>
                  </p>
                  <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-spot">
                    <div
                      className={`h-full rounded-full ${colors.bar}`}
                      style={{ width: `${(count / max) * 100}%` }}
                    />
                  </div>
                </div>
                <span className={`font-display leading-none ${sizes.count}`}>
                  {count}
                  <span className="sr-only"> fois</span>
                </span>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
