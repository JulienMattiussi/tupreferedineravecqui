import { DomainIcon } from '@/DomainIcon.tsx'
import { DOMAIN_LABELS, type DomainFilter as Filter } from '@/lib/types.ts'

const OPTIONS: [Filter, string][] = [
  ['all', 'Tout le monde'],
  ...Object.entries(DOMAIN_LABELS),
] as [Filter, string][]

export function DomainFilter({
  value,
  onChange,
}: {
  value: Filter
  onChange: (value: Filter) => void
}) {
  return (
    <nav aria-label="Domaine" className="flex flex-wrap justify-center gap-2">
      {OPTIONS.map(([option, label]) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          onClick={() => onChange(option)}
          className="inline-flex cursor-pointer items-center gap-2 rounded border-2 border-spot bg-stage px-4 py-1 font-display text-lg tracking-widest text-haze aria-pressed:border-glow aria-pressed:bg-glow aria-pressed:text-night focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-glow"
        >
          {option !== 'all' && <DomainIcon domain={option} className="size-4" />}
          {label}
        </button>
      ))}
    </nav>
  )
}
