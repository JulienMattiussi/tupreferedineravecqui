import { DomainIcon } from '@/DomainIcon.tsx'
import type { CategoryScore } from '@/lib/categories.ts'
import { DOMAIN_LABELS } from '@/lib/types.ts'

const ACCENTS = {
  glow: 'border-glow text-glow',
  neon: 'border-neon text-neon',
}

export function CategoryTile({
  title,
  score,
  accent,
  className = '',
}: {
  title: string
  score: CategoryScore
  accent: keyof typeof ACCENTS
  className?: string
}) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 bg-stage px-4 py-3 text-center ${ACCENTS[accent]} ${className}`}
    >
      <span className="font-display text-sm tracking-[0.2em] text-haze">{title}</span>
      <span className="flex gap-2">
        {score.domains.map((domain) => (
          <DomainIcon key={domain} domain={domain} className="size-7 sm:size-8" />
        ))}
      </span>
      <span className="font-display text-3xl leading-none tracking-wide sm:text-4xl">
        {score.domains.map((domain) => DOMAIN_LABELS[domain]).join(' et ')}
      </span>
      <span className="text-sm text-dim">{Math.round(score.rate * 100)} % de duels gagnés</span>
    </div>
  )
}
