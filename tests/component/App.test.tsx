import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/App.tsx'
import type { Person } from '@/lib/types.ts'
import { clearDetailsCache } from '@/lib/wiki.ts'
import { person } from '../fixtures.ts'

const POOL: Person[] = [
  person('P1', 'politique', { name: 'Alice Politique' }),
  person('P2', 'politique', { name: 'Bruno Politique' }),
  person('S1', 'medias', { name: 'Chloé Medias' }),
  person('S2', 'medias', { name: 'David Medias' }),
  person('S3', 'medias', { name: 'Emma Medias' }),
]

function respond(url: string) {
  const body = url.endsWith('people.json')
    ? POOL
    : url.includes('wikipedia')
      ? { extract: 'Un résumé.' }
      : {}
  return Promise.resolve(new Response(JSON.stringify(body)))
}

function shownNames() {
  return screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
}

beforeEach(() => {
  clearDetailsCache()
  vi.stubGlobal('fetch', vi.fn(respond))
})
afterEach(() => {
  vi.unstubAllGlobals()
  window.history.replaceState(null, '', '/')
})

describe('App', () => {
  it('shows two people side by side with their details', async () => {
    render(<App />)

    const cards = await screen.findAllByRole('article')
    expect(cards).toHaveLength(2)
    expect(await within(cards[0]!).findByText('Un résumé.')).toBeInTheDocument()
    expect(within(cards[0]!).getByText(/ans · Rôle/)).toBeInTheDocument()
    expect(within(cards[0]!).getByRole('link', { name: 'Lire sur Wikipédia' })).toBeInTheDocument()
  })

  it('shows initials and no photo credits for a person without a photo', async () => {
    const noPhotos = POOL.map((p) => ({ ...p, imageFile: null }))
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url.endsWith('people.json')
          ? Promise.resolve(new Response(JSON.stringify(noPhotos)))
          : respond(url),
      ),
    )
    render(<App />)

    const [card] = await screen.findAllByRole('article')
    const name = within(card!).getByRole('heading', { level: 2 }).textContent ?? ''
    const initials = name
      .split(' ')
      .map((w) => w[0])
      .join('')
    expect(await within(card!).findByText(initials)).toBeInTheDocument()
    expect(within(card!).queryByText(/Photo :/)).not.toBeInTheDocument()
  })

  it('records the choice, then moves to another pair', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const [first] = shownNames()

    await user.click(screen.getByRole('button', { name: `Dîner avec ${first}` }))

    expect(
      screen.getByText(`Ce soir, tu dînes avec ${first}. 1 dîner réservé.`),
    ).toBeInTheDocument()
    await vi.waitFor(() => expect(shownNames()).not.toContain(first), { timeout: 2000 })
  })

  it('hides the domain filter by default', async () => {
    render(<App />)
    await screen.findAllByRole('article')

    expect(screen.queryByRole('navigation', { name: 'Domaine' })).not.toBeInTheDocument()
  })

  it('filters by domain when the URL asks for the filter', async () => {
    window.history.replaceState(null, '', '/?withfilter=true')
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')

    await user.click(screen.getByRole('button', { name: 'Médias' }))

    expect(screen.getByRole('button', { name: 'Médias' })).toHaveAttribute('aria-pressed', 'true')
    for (const name of shownNames()) expect(name).toMatch(/Medias$/)
  })

  it('says so when the guest list cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.reject(new Error('offline'))),
    )
    render(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Impossible de charger')
  })
})
