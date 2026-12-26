import { getStore } from '../server/store.js'

/** Everyone sees the same counters: the CDN serves them for 5 minutes, then refreshes them in the background */
const CDN_CACHE = 'max-age=300, stale-while-revalidate=3600'

export async function GET() {
  try {
    return Response.json(await getStore().read(), {
      headers: { 'Vercel-CDN-Cache-Control': CDN_CACHE, 'Cache-Control': 'max-age=60' },
    })
  } catch {
    return new Response(null, { status: 503 })
  }
}
