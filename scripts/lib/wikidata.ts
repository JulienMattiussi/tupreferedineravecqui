import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import type { Bindings } from './rules.ts'

const ENDPOINT = 'https://query.wikidata.org/sparql'
const USER_AGENT = 'tupreferedineravecqui-pool-builder/0.1'
/** Wikimedia rate-limits anonymous clients: requests are spaced out and retried. */
const REQUEST_GAP_MS = 1000
const MAX_ATTEMPTS = 6

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Results are cached per query so that a run failing midway (the endpoint often
 * answers 5xx) resumes where it stopped. `fresh` ignores the cache.
 */
export async function sparql(query: string, cacheDir: URL, fresh: boolean): Promise<Bindings> {
  const key = createHash('sha256').update(query).digest('hex').slice(0, 16)
  const cacheFile = new URL(`${key}.json`, cacheDir)
  if (!fresh) {
    const cached = await readFile(cacheFile, 'utf8').catch(() => null)
    if (cached) return JSON.parse(cached)
  }
  const json = await postWithRetries(query)
  const bindings: Bindings = json.results.bindings
  await mkdir(cacheDir, { recursive: true })
  await writeFile(cacheFile, JSON.stringify(bindings))
  return bindings
}

async function postWithRetries(query: string): Promise<{ results: { bindings: Bindings } }> {
  for (let attempt = 1; ; attempt++) {
    await sleep(REQUEST_GAP_MS)
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      body: new URLSearchParams({ query, format: 'json' }),
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    })
    const text = await res.text()
    const last = attempt === MAX_ATTEMPTS
    if (res.ok) {
      // A query timing out mid-stream still answers 200, with truncated JSON.
      try {
        return JSON.parse(text)
      } catch {
        if (last) throw new Error('Invalid JSON from Wikidata')
        console.warn('truncated response, retrying')
        continue
      }
    }
    const retryable = res.status === 429 || res.status >= 500
    if (!retryable || last) throw new Error(`${res.status} from Wikidata: ${text.slice(0, 300)}`)
    const retryAfter = Number(res.headers.get('retry-after')) || 10 * attempt
    console.warn(`${res.status}, retrying in ${retryAfter}s`)
    await sleep(retryAfter * 1000)
  }
}
