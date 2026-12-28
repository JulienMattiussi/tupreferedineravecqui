import { PersonLabel } from '@/PersonLabel.tsx'
import { RankingAvatar } from '@/RankingAvatar.tsx'
import { RivalsLine } from '@/RivalsLine.tsx'
import type { Rival } from '@/lib/rivals.ts'
import type { Person } from '@/lib/types.ts'

/** The people who split the table: a bar halved between choices and refusals */
export function DividedList({
  items,
}: {
  items: { person: Person; chosen: number; refused: number; nemesis?: Rival; prey?: Rival }[]
}) {
  return (
    <section className="w-full rounded-2xl border-3 border-haze bg-stage p-4 sm:p-5">
      <h2 className="font-display text-3xl tracking-wide text-haze">Ça divise</h2>
      <p className="text-sm text-dim">Autant invités que recalés</p>
      <ol className="mt-3 flex flex-col gap-3">
        {items.map(({ person, chosen, refused, nemesis, prey }) => (
          <li key={person.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-1">
            <RankingAvatar
              person={person}
              spotlight="glow"
              className="size-11 border-2 border-haze"
            />
            <div className="min-w-0">
              <PersonLabel person={person} nameClass="truncate font-semibold" />
              <div aria-hidden="true" className="relative mt-1.5 flex h-2 gap-0.5">
                <div
                  className="rounded-l-full bg-glow"
                  style={{ width: `${(chosen / (chosen + refused)) * 100}%` }}
                />
                <div className="flex-1 rounded-r-full bg-neon" />
                <span className="absolute -top-1 left-1/2 h-4 w-0.5 -translate-x-1/2 rounded-full bg-white" />
              </div>
              <RivalsLine nemesis={nemesis} prey={prey} />
            </div>
            <span className="font-display text-xl leading-none whitespace-nowrap">
              <span className="text-glow">{chosen}</span>
              <span className="text-dim"> / </span>
              <span className="text-neon">{refused}</span>
              <span className="sr-only">
                {' '}
                : {chosen} fois invité, {refused} fois recalé
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
