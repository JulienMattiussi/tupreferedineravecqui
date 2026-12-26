import { useState } from 'react'
import { shareLink, shareText } from '@/lib/share.ts'
import type { Person } from '@/lib/types.ts'

/**
 * The phone's own share sheet (messaging apps, SMS, mail) where there is one;
 * elsewhere, mostly on desktop, the message is copied instead.
 */
export function ShareButton({ winner, loser }: { winner: Person; loser: Person }) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const text = shareText(winner, loser)
    const url = shareLink(winner, loser)
    if (navigator.share) {
      try {
        await navigator.share({ text, url })
      } catch {
        // Closed without sharing: nothing to do.
      }
      return
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // Clipboard refused: the button simply does nothing.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded border-2 border-neon px-3 py-0.5 font-display text-base tracking-[0.15em] whitespace-nowrap text-neon transition-colors hover:bg-neon hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="size-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M12 15V3M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
      </svg>
      {copied ? 'Lien copié !' : 'Partager ce dilemme'}
    </button>
  )
}
