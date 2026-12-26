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
            <path d="M60 84 C54 30 146 30 140 84 C139 112 148 132 156 146 C132 158 68 158 44 146 C52 132 61 112 60 84 Z" />
            <rect x="89" y="112" width="22" height="34" />
            <path d="M36 200 C38 166 62 146 100 144 C138 146 162 166 164 200 Z" />
            <ellipse cx="100" cy="84" rx="30" ry="37" />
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
