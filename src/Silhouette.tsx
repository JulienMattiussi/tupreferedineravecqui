export type Spotlight = 'glow' | 'neon'

/** Backlit like a mystery guest on a TV set: the rim light takes the side's colour */
const SPOTLIGHT_CLASSES: Record<Spotlight, string> = {
  glow: 'text-glow bg-[radial-gradient(circle_at_50%_45%,color-mix(in_srgb,var(--color-glow)_45%,transparent),transparent_70%)]',
  neon: 'text-neon bg-[radial-gradient(circle_at_50%_45%,color-mix(in_srgb,var(--color-neon)_45%,transparent),transparent_70%)]',
}

/** Stands in for a missing photo, as a woman or a man (Wikidata P21) */
export function Silhouette({
  female,
  spotlight,
  className = '',
}: {
  female: boolean
  spotlight: Spotlight
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-end justify-center ${SPOTLIGHT_CLASSES[spotlight]} ${className}`}
    >
      <svg
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMax meet"
        className="h-[88%] w-full fill-night drop-shadow-[0_0_6px_currentColor]"
      >
        {female ? (
          <>
            <path d="M100 34 C128 34 144 52 142 80 L147 168 L53 168 L58 80 C56 52 72 34 100 34 Z" />
            <path d="M90 116 L110 116 L111 146 L89 146 Z" />
            <path d="M40 200 C42 170 64 150 100 148 C136 150 158 170 160 200 Z" />
          </>
        ) : (
          <>
            <ellipse cx="67" cy="86" rx="7" ry="11" />
            <ellipse cx="133" cy="86" rx="7" ry="11" />
            <ellipse cx="100" cy="82" rx="34" ry="41" />
            <path d="M66 78 C60 38 84 26 104 28 C126 30 142 44 134 80 C130 62 118 56 100 56 C84 56 72 62 66 78 Z" />
            <rect x="88" y="114" width="24" height="20" />
            <path d="M24 200 C26 152 54 132 100 130 C146 132 174 152 176 200 Z" />
          </>
        )}
      </svg>
    </div>
  )
}
