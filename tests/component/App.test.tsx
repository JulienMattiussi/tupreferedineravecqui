import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '@/App.tsx'
import type { Person } from '@/lib/types.ts'
import { emptyHistory, recordChoice, saveHistory } from '@/lib/history.ts'
import { encodeDuel } from '@/lib/share.ts'
import { clearDetailsCache } from '@/lib/wiki.ts'
import { person } from '../fixtures.ts'

const POOL: Person[] = [
  person('P1', 'politique', { name: 'Alice Politique' }),
  person('P2', 'politique', { name: 'Bruno Politique' }),
  person('S1', 'medias', { name: 'Chloé Medias' }),
  person('S2', 'medias', { name: 'David Medias' }),
  person('S3', 'medias', { name: 'Emma Medias' }),
]

const SITE_STATS = {
  dinners: 1234,
  chosen: { S2: 40, P1: 12, S3: 11, gone: 99 },
  refused: { P2: 30, S1: 9, S3: 10 },
}

function respond(url: string) {
  const body = url.endsWith('people.json')
    ? POOL
    : url === '/api/stats'
      ? SITE_STATS
      : url.includes('wikipedia')
        ? { extract: 'Un résumé.' }
        : {}
  return Promise.resolve(new Response(JSON.stringify(body)))
}

function shownNames() {
  return screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
}

beforeEach(() => {
  localStorage.clear()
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

  it('shows a silhouette and no photo credits for a person without a photo', async () => {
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
    await vi.waitFor(() => expect(card!.querySelector('svg')).toBeInTheDocument())
    expect(within(card!).queryByRole('img')).not.toBeInTheDocument()
    expect(within(card!).queryByText(/Photo :/)).not.toBeInTheDocument()
  })

  it('records the choice, then moves to another pair', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const [first] = shownNames()

    await user.click(screen.getByRole('button', { name: `Dîner avec ${first}` }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    expect(
      screen.getByText(new RegExp(`^Ce soir, tu dînes avec ${first}\\. .+ 1 dîner réservé\\.$`)),
    ).toBeInTheDocument()
    await vi.waitFor(() => expect(shownNames()).not.toContain(first), { timeout: 2000 })
  })

  it('numbers the round after the dinners already booked', async () => {
    saveHistory(recordChoice(recordChoice(emptyHistory(), 'P1', 'S1'), 'P2', 'S2'))
    render(<App />)
    await screen.findAllByRole('article')

    expect(screen.getByText('Manche 3')).toBeInTheDocument()
  })

  it('lets the player take the choice back before confirming', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const shown = shownNames()

    await user.click(screen.getByRole('button', { name: `Dîner avec ${shown[0]}` }))
    expect(screen.queryByText(/Vainqueur/)).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(screen.queryByRole('button', { name: 'Confirmer' })).not.toBeInTheDocument()
    expect(shownNames()).toEqual(shown)
    expect(localStorage.getItem('tpdaq:history')).not.toMatch(/"dinners":1/)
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

    await user.click(screen.getByRole('button', { name: 'Télé' }))

    expect(screen.getByRole('button', { name: 'Télé' })).toHaveAttribute('aria-pressed', 'true')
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

describe('Stats', () => {
  function playedFiveTimes() {
    const duels: [string, string][] = [
      ['P1', 'S1'],
      ['P1', 'S2'],
      ['P1', 'S3'],
      ['P2', 'S1'],
      ['S3', 'S1'],
    ]
    saveHistory(duels.reduce((h, [w, l]) => recordChoice(h, w, l), emptyHistory()))
  }

  it('keeps each dinner in this browser', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const [first] = shownNames()

    await user.click(screen.getByRole('button', { name: `Dîner avec ${first}` }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    const stored = JSON.parse(localStorage.getItem('tpdaq:history') ?? '{}')
    expect(stored.dinners).toBe(1)
    expect(stored.seenPairs).toHaveLength(1)
  })

  it('shows the dinners and both top lists', async () => {
    playedFiveTimes()
    window.history.replaceState(null, '', '/#stats')
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Tes stats' })).toBeInTheDocument()
    expect(screen.getByText('5')).toBeInTheDocument()
    const chosen = screen.getByRole('heading', { name: 'Les plus invités' }).parentElement!
    expect(within(chosen).getAllByRole('listitem')[0]).toHaveTextContent('Alice Politique')
    expect(within(chosen).getByRole('link', { name: 'Alice Politique' })).toHaveAttribute(
      'href',
      POOL[0]!.wikipediaUrl,
    )
    const photo = within(chosen).getByRole('link', { name: /^Photo de Alice Politique/ })
    expect(photo).toHaveAttribute('href', 'https://commons.wikimedia.org/wiki/File:P1.jpg')
    await userEvent.setup().hover(photo)
    expect(await within(photo).findByRole('tooltip')).toHaveTextContent(/^Photo : (?!…)/)
    const refused = screen.getByRole('heading', { name: 'Les plus recalés' }).parentElement!
    expect(within(refused).getAllByRole('listitem')[0]).toHaveTextContent('Chloé Medias')
  })

  it('filters the top lists by domain, not the dinners', async () => {
    playedFiveTimes()
    window.history.replaceState(null, '', '/#stats')
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: /^Télé/ }))

    expect(screen.getByText('5')).toBeInTheDocument()
    const chosen = screen.getByRole('heading', { name: 'Les plus invités' }).parentElement!
    expect(
      within(chosen)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([expect.stringContaining('Emma Medias')])

    await user.click(screen.getByRole('button', { name: /^Politique/ }))
    const refused = screen.getByRole('heading', { name: 'Les plus recalés' }).parentElement!
    expect(within(refused).getByText("Personne pour l'instant.")).toBeInTheDocument()
  })

  it('shows the favourite and the least liked category', async () => {
    playedFiveTimes()
    window.history.replaceState(null, '', '/#stats')
    render(<App />)

    const best = (await screen.findByText('Catégorie favorite')).parentElement!
    expect(best).toHaveTextContent('Politique')
    expect(best).toHaveTextContent('100 % de duels gagnés')
    const worst = screen.getByText('La moins appréciée').parentElement!
    expect(worst).toHaveTextContent('Télé')
    expect(worst).toHaveTextContent('17 % de duels gagnés')

    expect(
      screen.getByRole('button', { name: 'Politique, 100 % de duels gagnés' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Télé, 17 % de duels gagnés' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Artistes, pas encore assez de duels' }),
    ).toHaveTextContent('- %')
  })

  it('names the category a person loses to most, once they met it often enough', async () => {
    const duels: [string, string][] = [
      ...Array.from({ length: 8 }, (): [string, string] => ['S1', 'P1']),
      ['P1', 'S1'],
      ['P1', 'S2'],
    ]
    saveHistory(duels.reduce((h, [w, l]) => recordChoice(h, w, l), emptyHistory()))
    window.history.replaceState(null, '', '/#stats')
    render(<App />)

    const refused = (await screen.findByRole('heading', { name: 'Les plus recalés' }))
      .parentElement!
    const alice = within(refused).getByText('Alice Politique').closest('li')!
    expect(alice).toHaveTextContent('Sa bête noire : Télé')
    expect(within(refused).getByText('Chloé Medias').closest('li')).not.toHaveTextContent(
      'Bête noire',
    )
  })

  it('waits for a few dinners before ranking', async () => {
    window.history.replaceState(null, '', '/#stats')
    render(<App />)

    expect(await screen.findByText(/Encore 5 dîners/)).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Les plus invités' })).not.toBeInTheDocument()
  })

  it('asks before erasing the stats', async () => {
    playedFiveTimes()
    window.history.replaceState(null, '', '/#stats')
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Effacer mes stats' }))
    await user.click(screen.getByRole('button', { name: 'Annuler' }))
    expect(screen.getByText('5')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Effacer mes stats' }))
    await user.click(screen.getByRole('button', { name: 'Oui, effacer' }))
    expect(screen.getByText('0')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem('tpdaq:history') ?? '{}').dinners).toBe(0)
  })

  it('queues the choice for the site stats and sends it when the page is left', async () => {
    const sendBeacon = vi.fn(() => true)
    vi.stubGlobal('navigator', { ...navigator, sendBeacon })
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const [first, second] = shownNames()
    const ids = [first, second].map((name) => POOL.find((p) => p.name === name)!.id)

    await user.click(screen.getByRole('button', { name: `Dîner avec ${first}` }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))
    expect(JSON.parse(localStorage.getItem('tpdaq:outbox') ?? '[]')).toEqual([ids])

    window.dispatchEvent(new Event('pagehide'))
    expect(sendBeacon).toHaveBeenCalledWith('/api/votes', JSON.stringify([ids]))
    expect(localStorage.getItem('tpdaq:outbox')).toBe('[]')
  })

  it("shows everyone's stats in a tab of their own", async () => {
    window.history.replaceState(null, '', '/#stats')
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('tab', { name: 'Tout le monde' }))

    expect(await screen.findByRole('heading', { name: 'Stats du site' })).toBeInTheDocument()
    expect(screen.getByText('1234')).toBeInTheDocument()
    expect(screen.getByText('sur le site')).toBeInTheDocument()
    const chosen = screen.getByRole('heading', { name: 'Les plus invités' }).parentElement!
    expect(
      within(chosen)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      expect.stringContaining('David Medias'),
      expect.stringContaining('Alice Politique'),
      expect.stringContaining('Emma Medias'),
    ])
    const divided = screen.getByRole('heading', { name: 'Ça divise' }).parentElement!
    expect(within(divided).getAllByRole('listitem')).toHaveLength(1)
    expect(within(divided).getByRole('listitem')).toHaveTextContent('Emma Medias')
    expect(within(divided).getByRole('listitem')).toHaveTextContent(
      '11 fois invité, 10 fois recalé',
    )
    expect(screen.queryByRole('button', { name: 'Effacer mes stats' })).not.toBeInTheDocument()
  })

  it('says so when the site stats cannot be loaded', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url === '/api/stats' ? Promise.resolve(new Response(null, { status: 503 })) : respond(url),
      ),
    )
    window.history.replaceState(null, '', '/#stats')
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('tab', { name: 'Tout le monde' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('indisponibles')
  })

  it('copies a link to the dilemma just played', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findAllByRole('article')
    const [first, second] = shownNames()

    await user.click(screen.getByRole('button', { name: `Dîner avec ${first}` }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))
    await user.click(screen.getByRole('button', { name: 'Partager ce dilemme' }))

    expect(screen.getByRole('button', { name: 'Lien copié !' })).toBeInTheDocument()
    const copied = await navigator.clipboard.readText()
    expect(copied).toMatch(
      new RegExp(
        `^Ce soir, j'ai dîné avec ${first} plutôt qu'avec ${second}\\..* http.*\\?d=[0-9a-z]+$`,
      ),
    )
    expect(copied).not.toMatch(/P1|P2|S1|S2|S3/)
  })

  it('opens a shared link on its duel and tells whether the sender agrees', async () => {
    // Shared codes carry Wikidata ids (Q and digits)
    const wikidataPool = POOL.map((p, i) => ({ ...p, id: `Q${i + 1}` }))
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) =>
        url.endsWith('people.json')
          ? Promise.resolve(new Response(JSON.stringify(wikidataPool)))
          : respond(url),
      ),
    )
    window.history.replaceState(null, '', `/?d=${encodeDuel({ ids: ['Q4', 'Q1'], chosen: 'Q4' })}`)
    const user = userEvent.setup()
    render(<App />)

    await screen.findAllByRole('article')
    expect(shownNames().sort()).toEqual(['Alice Politique', 'David Medias'])
    expect(screen.getByText('On te pose la question : avec qui tu dînes ?')).toBeInTheDocument()
    expect(window.location.search).toBe('')

    await user.click(screen.getByRole('button', { name: 'Dîner avec Alice Politique' }))
    await user.click(screen.getByRole('button', { name: 'Confirmer' }))

    expect(
      screen.getByText('Ton ami·e avait choisi David Medias : pas d’accord !'),
    ).toBeInTheDocument()
  })
})
