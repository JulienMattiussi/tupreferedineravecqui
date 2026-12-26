import type { Domain } from '@/lib/types.ts'

const PATHS: Record<Domain, string[]> = {
  politique: [
    'M12 3l9 5H3z',
    'M4 10h16',
    'M6 10v8',
    'M10 10v8',
    'M14 10v8',
    'M18 10v8',
    'M3 21h18',
    'M4 18h16',
  ],
  showbiz: ['M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z'],
  medias: [
    'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z',
    'M19 11a7 7 0 0 1-14 0',
    'M12 18v4',
    'M8 22h8',
  ],
  malgrelui: ['M7 11a4.5 4.5 0 1 0 .01 0z', 'M17 11a4.5 4.5 0 1 0 .01 0z', 'M7 11V7h10v4'],
  milliardaires: ['M6 3h12l4 6-10 12L2 9z', 'M2 9h20', 'M10 3L8 9l4 12 4-12-2-6'],
}

/** One icon per category, in the current text colour */
export function DomainIcon({ domain, className = '' }: { domain: Domain; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 ${className}`}
    >
      {PATHS[domain].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
}
