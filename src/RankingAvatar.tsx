import { useState } from 'react'
import { Silhouette, type Spotlight } from '@/Silhouette.tsx'
import type { Person } from '@/lib/types.ts'
import { filePageUrl, filePathUrl, loadDetails, photoCredit } from '@/lib/wiki.ts'

const AVATAR_WIDTH = 160

/**
 * A round photo too small to carry its credits: they show on hover or focus,
 * loaded only then, and the photo links to its Commons page.
 */
export function RankingAvatar({
  person,
  spotlight,
  className,
}: {
  person: Person
  spotlight: Spotlight
  className: string
}) {
  const [credit, setCredit] = useState<string | null>(null)
  const frame = `flex items-center justify-center overflow-hidden rounded-full bg-spot ${className}`

  if (!person.imageFile) {
    return (
      <span aria-hidden="true" className={frame}>
        <Silhouette female={person.female} spotlight={spotlight} className="size-full" />
      </span>
    )
  }

  function loadCredit() {
    if (credit === null) {
      loadDetails(person).then(({ photo }) => setCredit(photo ? photoCredit(photo) : ''))
    }
  }

  return (
    <a
      href={filePageUrl(person.imageFile)}
      target="_blank"
      rel="noopener"
      aria-label={`Photo de ${person.name}${credit ? ` : ${credit}` : ''}`}
      onMouseEnter={loadCredit}
      onFocus={loadCredit}
      className="group relative block rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <span className={frame}>
        <img
          src={filePathUrl(person.imageFile, AVATAR_WIDTH)}
          alt=""
          loading="lazy"
          className="size-full object-cover object-[center_25%]"
        />
      </span>
      <span
        role="tooltip"
        className="pointer-events-none invisible absolute bottom-full left-0 z-20 mb-2 w-max max-w-56 rounded bg-night px-2 py-1 text-[11px] leading-tight text-haze opacity-0 shadow-lg ring-1 ring-spot transition-opacity group-hover:visible group-hover:opacity-100 group-focus-visible:visible group-focus-visible:opacity-100"
      >
        Photo : {credit ?? '…'}
      </span>
    </a>
  )
}
