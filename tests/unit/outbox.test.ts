import { flushOutbox, loadOutbox, queueVote } from '@/lib/outbox.ts'
import { MAX_VOTES_PER_BATCH, type Vote } from '@/lib/votes.ts'

beforeEach(() => localStorage.clear())

describe('outbox', () => {
  it('keeps the choices waiting across visits', () => {
    expect(queueVote(['A', 'B'])).toBe(1)
    expect(queueVote(['C', 'A'])).toBe(2)
    expect(loadOutbox()).toEqual([
      ['A', 'B'],
      ['C', 'A'],
    ])
  })

  it('drops the oldest choices past 200', () => {
    for (let i = 0; i < 205; i++) queueVote([`W${i}`, 'L'])
    const waiting = loadOutbox()
    expect(waiting).toHaveLength(200)
    expect(waiting[0]).toEqual(['W5', 'L'])
  })

  it('sends everything in batches the API accepts, then empties', () => {
    for (let i = 0; i < 60; i++) queueVote([`W${i}`, 'L'])
    const sent: Vote[][] = []
    flushOutbox((body) => sent.push(JSON.parse(body)) > 0)
    expect(sent.map((batch) => batch.length)).toEqual([MAX_VOTES_PER_BATCH, 10])
    expect(loadOutbox()).toEqual([])
  })

  it('keeps what the browser refused to send', () => {
    for (let i = 0; i < 60; i++) queueVote([`W${i}`, 'L'])
    let calls = 0
    flushOutbox(() => ++calls === 1)
    expect(loadOutbox()).toHaveLength(10)
  })

  it('sends nothing when nothing waits', () => {
    const send = vi.fn(() => true)
    flushOutbox(send)
    expect(send).not.toHaveBeenCalled()
  })

  it('starts over from an unreadable outbox', () => {
    localStorage.setItem('tpdaq:outbox', '{oops')
    expect(loadOutbox()).toEqual([])
  })
})
