import { DomainIcon } from '@/DomainIcon.tsx'
import type { CategoryRate } from '@/lib/categories.ts'
import { DOMAIN_LABELS, type DomainFilter as Filter } from '@/lib/types.ts'

const OPTIONS: [Filter, string][] = [
  ['all', 'Tout le monde'],
  ...Object.entries(DOMAIN_LABELS),
] as [Filter, string][]

export function DomainFilter({
  value,
  onChange,
  rates,
}: {
  value: Filter
  onChange: (value: Filter) => void
  /** Best first; shown in each category's button, "- %" for those with too few duels */
  rates?: CategoryRate[]
}) {
  const rateOf = new Map(rates?.map((r) => [r.domain, r.rate]))
  const best = rates?.[0]?.rate
  const worst = rates?.at(-1)?.rate
  // Only the extremes keep a colour, so the favourite and least liked tiles stay the focus
  const accent = (rate: number) =>
    rate === best && best !== worst
      ? 'text-glow'
      : rate === worst && best !== worst
        ? 'text-neon'
        : 'text-dim'

  return (
    <nav aria-label="Domaine" className="flex flex-wrap justify-center gap-2">
      {OPTIONS.map(([option, label]) => {
        const rate = option === 'all' ? undefined : rateOf.get(option)
        const scored = rates !== undefined && option !== 'all'
        const percent = rate === undefined ? '- %' : `${Math.round(rate * 100)} %`
        const spoken =
          rate === undefined ? 'pas encore assez de duels' : `${percent} de duels gagnés`
        return (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            aria-label={scored ? `${label}, ${spoken}` : undefined}
            onClick={() => onChange(option)}
            className="group inline-flex cursor-pointer items-center gap-2 rounded border-2 border-spot bg-stage px-4 py-1 font-display text-lg tracking-widest text-haze aria-pressed:border-glow aria-pressed:bg-glow aria-pressed:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
          >
            {option !== 'all' && <DomainIcon domain={option} className="size-4" />}
            {label}
            {scored && (
              <span
                className={`tracking-wide ${rate === undefined ? 'text-dim' : accent(rate)} group-aria-pressed:text-night/70`}
              >
                {percent}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
