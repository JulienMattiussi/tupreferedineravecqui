/**
 * Caps how many requests one address may send per window. Kept in the
 * instance's memory only, never stored: a rough guard against a script
 * stuffing the counters, not an exact count across instances.
 */
export function createLimiter({ max, windowMs }: { max: number; windowMs: number }) {
  const hits = new Map<string, { count: number; since: number }>()
  return function allow(key: string, now = Date.now()): boolean {
    for (const [k, entry] of hits) if (now - entry.since >= windowMs) hits.delete(k)
    const entry = hits.get(key) ?? { count: 0, since: now }
    entry.count++
    hits.set(key, entry)
    return entry.count <= max
  }
}

/** The caller's address, as Vercel forwards it */
export function clientAddress(request: Request): string {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'
}
