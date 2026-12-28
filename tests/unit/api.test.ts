// @vitest-environment node
import { GET } from '../../api/stats.ts'
import { POST } from '../../api/votes.ts'
import { createLimiter } from '../../server/limiter.ts'
import { memoryStore } from '../../server/store.ts'
import { tallyVotes } from '../../src/lib/votes.ts'
import people from '../../public/people.json' with { type: 'json' }

const [a, b, c] = people.map((p) => p.id)

function vote(body: unknown, address = '10.0.0.1') {
  return POST(
    new Request('http://localhost/api/votes', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      headers: { 'x-forwarded-for': address },
    }),
  )
}

describe('the votes and stats API', () => {
  it('counts the votes, then serves the totals with a CDN cache', async () => {
    const before = await (await GET()).json()
    expect(
      (
        await vote([
          [a, b],
          [a, c],
          ['nobody', a],
        ])
      ).status,
    ).toBe(204)

    const response = await GET()
    expect(response.headers.get('Vercel-CDN-Cache-Control')).toMatch(/max-age=300/)
    const after = await response.json()
    expect(after.dinners - before.dinners).toBe(2)
    expect(after.chosen[a!] - (before.chosen[a!] ?? 0)).toBe(2)
    expect(after.chosen.nobody).toBeUndefined()
    const domainOf = (id: string) => people.find((p) => p.id === id)!.domain
    const beatKey = `${a}>${domainOf(b!)}`
    expect(after.beat[beatKey] - (before.beat[beatKey] ?? 0)).toBeGreaterThanOrEqual(1)
  })

  it('rejects a body that is not a list of pairs', async () => {
    expect((await vote('{oops', '10.0.0.2')).status).toBe(400)
    expect((await vote({ a: 1 }, '10.0.0.2')).status).toBe(400)
  })

  it('turns away an address that sends too often', async () => {
    const statuses = []
    for (let i = 0; i < 21; i++) statuses.push((await vote([], '10.0.0.3')).status)
    expect(statuses.at(-1)).toBe(429)
    expect((await vote([], '10.0.0.4')).status).toBe(204)
  })
})

describe('createLimiter', () => {
  it('allows again once the window has passed', () => {
    const allow = createLimiter({ max: 1, windowMs: 1000 })
    expect(allow('x', 0)).toBe(true)
    expect(allow('x', 500)).toBe(false)
    expect(allow('x', 1000)).toBe(true)
  })
})

describe('memoryStore', () => {
  it('adds batches together', async () => {
    const store = memoryStore()
    const domain = () => 'politique'
    await store.add(tallyVotes([['A', 'B']], domain))
    await store.add(tallyVotes([['A', 'C']], domain))
    expect(await store.read()).toEqual({
      dinners: 2,
      chosen: { A: 2 },
      refused: { B: 1, C: 1 },
      beat: { 'A>politique': 2 },
      lostTo: { 'B>politique': 1, 'C>politique': 1 },
    })
  })
})
