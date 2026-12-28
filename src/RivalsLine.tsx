import { DomainIcon } from '@/DomainIcon.tsx'
import type { Rival } from '@/lib/rivals.ts'
import { DOMAIN_LABELS } from '@/lib/types.ts'

function Part({ label, rival }: { label: string; rival: Rival }) {
  const detail = `${rival.won} duel${rival.won > 1 ? 's' : ''} gagné${rival.won > 1 ? 's' : ''} sur ${rival.duels}`
  return (
    <span title={detail}>
      {label} :{' '}
      <span className="inline-flex items-center gap-1 text-haze">
        <DomainIcon domain={rival.domain} className="size-3.5" />
        {DOMAIN_LABELS[rival.domain]}
      </span>
      <span className="sr-only"> ({detail})</span>
    </span>
  )
}

export function RivalsLine({ nemesis, prey }: { nemesis?: Rival; prey?: Rival }) {
  if (!nemesis && !prey) return null
  return (
    <p className="mt-1 flex flex-wrap gap-x-3 text-xs text-dim">
      {nemesis && <Part label="Sa bête noire" rival={nemesis} />}
      {prey && <Part label="Sa proie favorite" rival={prey} />}
    </p>
  )
}
