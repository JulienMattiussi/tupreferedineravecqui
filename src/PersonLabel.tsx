import { DomainIcon } from '@/DomainIcon.tsx'
import { domainLabel, type Person } from '@/lib/types.ts'

/** A ranked person's name, linked to Wikipédia, and their category */
export function PersonLabel({ person, nameClass }: { person: Person; nameClass: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <a
        href={person.wikipediaUrl}
        target="_blank"
        rel="noopener"
        title="Lire sur Wikipédia"
        className={`underline decoration-dim underline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-white ${nameClass}`}
      >
        {person.name}
      </a>
      <span className="inline-flex shrink-0 items-center gap-1 text-xs text-dim">
        <DomainIcon domain={person.domain} className="size-3" />
        {domainLabel(person)}
      </span>
    </p>
  )
}
