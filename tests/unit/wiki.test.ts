import { cleanSummary, clearDetailsCache, filePathUrl, loadDetails } from '@/lib/wiki.ts'
import { person } from '../fixtures.ts'

function jsonResponse(body: unknown, status = 200) {
  return Promise.resolve(new Response(JSON.stringify(body), { status }))
}

const COMMONS = {
  query: {
    pages: [
      {
        imageinfo: [
          {
            url: 'https://upload.example/full.jpg',
            thumburl: 'https://upload.example/thumb.jpg',
            descriptionurl: 'https://commons.example/File:A.jpg',
            extmetadata: {
              Artist: { value: '<a href="https://flickr.example">Jane  Doe</a>' },
              LicenseShortName: { value: 'CC BY-SA 4.0' },
            },
          },
        ],
      },
    ],
  },
}

describe('filePathUrl', () => {
  it('asks Commons for a thumbnail of the given width', () => {
    expect(filePathUrl('Jean Dupont 2020.jpg', 96)).toBe(
      'https://commons.wikimedia.org/wiki/Special:FilePath/Jean%20Dupont%202020.jpg?width=96',
    )
  })
})

describe('cleanSummary', () => {
  it('drops pronunciation notes', () => {
    expect(cleanSummary('Emmanuel Macron (prononcé [ɛ.ma.nɥɛl ma.kʁɔ̃] ), né le 21 décembre.')).toBe(
      'Emmanuel Macron, né le 21 décembre.',
    )
  })

  it('keeps short text as is', () => {
    expect(cleanSummary('  Une phrase.  ')).toBe('Une phrase.')
  })

  it('cuts long text at the last sentence that fits', () => {
    const first = `${'a'.repeat(200)}.`
    const result = cleanSummary(`${first} ${'b'.repeat(200)}.`)
    expect(result).toBe(first)
  })

  it('cuts at a word with an ellipsis when no sentence fits', () => {
    const result = cleanSummary(`${'mot '.repeat(100)}`)
    expect(result.endsWith('mot…')).toBe(true)
    expect(result.length).toBeLessThanOrEqual(321)
  })
})

describe('loadDetails', () => {
  beforeEach(() => clearDetailsCache())
  afterEach(() => vi.unstubAllGlobals())

  it('loads the Wikipedia summary and the photo credits', async () => {
    const fetchMock = vi.fn((url: string) =>
      url.includes('wikipedia')
        ? jsonResponse({ extract: 'Résumé de la personne.' })
        : jsonResponse(COMMONS),
    )
    vi.stubGlobal('fetch', fetchMock)

    const details = await loadDetails(person('A', 'medias', { articleTitle: 'Kylian Mbappé' }))

    expect(details).toEqual({
      summary: 'Résumé de la personne.',
      photo: {
        url: 'https://upload.example/thumb.jpg',
        author: 'Jane Doe',
        license: 'CC BY-SA 4.0',
        sourceUrl: 'https://commons.example/File:A.jpg',
      },
    })
    expect(fetchMock).toHaveBeenCalledWith(
      'https://fr.wikipedia.org/api/rest_v1/page/summary/Kylian_Mbapp%C3%A9',
    )
  })

  it('falls back on the Wikidata description and a Commons link when the APIs fail', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => jsonResponse({}, 429)),
    )

    const details = await loadDetails(person('B', 'medias', { imageFile: 'B b.jpg' }))

    expect(details.summary).toBe('description courte')
    expect(details.photo?.url).toContain('Special:FilePath/B%20b.jpg')
    expect(details.photo?.author).toBe('Wikimedia Commons')
  })

  it('has no photo for a person without an image file', async () => {
    const fetchMock = vi.fn(() => jsonResponse({}))
    vi.stubGlobal('fetch', fetchMock)

    const details = await loadDetails(person('C', 'medias', { imageFile: null }))

    expect(details.photo).toBeNull()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('fetches each person only once', async () => {
    const fetchMock = vi.fn(() => jsonResponse({}))
    vi.stubGlobal('fetch', fetchMock)

    await loadDetails(person('C'))
    await loadDetails(person('C'))

    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
