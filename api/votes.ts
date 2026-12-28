import people from '../public/people.json' with { type: 'json' }
import { clientAddress, createLimiter } from '../server/limiter.js'
import { getStore } from '../server/store.js'
import { parseVotes, tallyVotes } from '../src/lib/votes.js'

const domainOf = new Map(people.map((p) => [p.id, p.domain]))
const known = new Set(domainOf.keys())
const allow = createLimiter({ max: 20, windowMs: 60_000 })

/** Adds a batch of anonymous choices to the site-wide counters */
export async function POST(request: Request) {
  if (!allow(clientAddress(request))) return new Response(null, { status: 429 })
  let body: unknown
  try {
    // Sent as text by navigator.sendBeacon, hence no request.json()
    body = JSON.parse(await request.text())
  } catch {
    return new Response(null, { status: 400 })
  }
  const votes = parseVotes(body, known)
  if (!votes) return new Response(null, { status: 400 })
  try {
    if (votes.length > 0) await getStore().add(tallyVotes(votes, (id) => domainOf.get(id)))
  } catch {
    return new Response(null, { status: 503 })
  }
  return new Response(null, { status: 204 })
}
