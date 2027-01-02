import {
  bestPositions,
  genderedLabel,
  isMainlyFrench,
  isMediaPerson,
  isModel,
  personIds,
  isPolitician,
  isViewedEnough,
  selectPeople,
  toCandidates,
  toManualCandidates,
  type Bindings,
  type Candidate,
} from '../../scripts/lib/rules.ts'

const v = (value: string) => ({ value })
const wd = (id: string) => v(`http://www.wikidata.org/entity/${id}`)

function row(id: string, occupation: string, extra: Bindings[number] = {}): Bindings[number] {
  return {
    p: wd(id),
    pLabel: v(`Nom ${id}`),
    pDescription: v('actrice française'),
    birth: v('1975-09-30T00:00:00Z'),
    gender: wd('Q6581072'),
    image: v('http://commons.wikimedia.org/wiki/Special:FilePath/Photo%20de%20test.jpg'),
    article: v(`https://fr.wikipedia.org/wiki/Nom_${id}`),
    links: v('40'),
    occ: wd(occupation),
    occLabel: v('acteur ou actrice'),
    ...extra,
  }
}

describe('genderedLabel', () => {
  it('picks the form matching the gender', () => {
    expect(genderedLabel('acteur ou actrice', false)).toBe('acteur')
    expect(genderedLabel('acteur ou actrice', true)).toBe('actrice')
  })

  it('leaves other labels untouched', () => {
    expect(genderedLabel('humoriste', true)).toBe('humoriste')
  })
})

describe('isMainlyFrench', () => {
  it.each([
    ['actrice française', true],
    ['homme politique français', true],
    ['écrivain français et mauricien', true],
    ['acteur américano-français', false],
    ['footballeur ivoirien et français', false],
    ['réalisateur franco-polonais', false],
    ['chanteuse canadienne', false],
    ['', false],
  ])('%s -> %s', (description, expected) => {
    expect(isMainlyFrench(description)).toBe(expected)
  })
})

describe('isPolitician', () => {
  it.each([
    ['femme politique française', false, true],
    ['journaliste, écrivain et homme politique français', false, true],
    ['ancienne ministre française', false, true],
    ['homme d’État français', false, true],
    ['footballeur français', true, true],
    ['footballeur français', false, false],
  ])('%s, current position: %s -> %s', (description, hasPosition, expected) => {
    expect(isPolitician(description, hasPosition)).toBe(expected)
  })
})

describe('isMediaPerson', () => {
  it.each([
    ['footballeur et consultant sportif français', true],
    ['journaliste français', true],
    ['animateur de télévision et de radio français', true],
    ['arbitre de football français', false],
    ['chef cuisinier français', false],
  ])('%s -> %s', (description, expected) => {
    expect(isMediaPerson(description)).toBe(expected)
  })
})

describe('isModel', () => {
  it.each([
    ['actrice et mannequin française', true],
    ['miss France, miss Univers 2016 et animatrice de télévision française', true],
    ['mannequin, reine de beauté, animatrice française et miss France 2015', true],
    ['actrice française', false],
    ['animatrice de télévision française', false],
  ])('%s -> %s', (description, expected) => {
    expect(isModel(description)).toBe(expected)
  })
})

describe('personIds', () => {
  it('extracts the Wikidata ids of the people found', () => {
    const rows = [row('Q1', 'Q4610556'), row('Q1', 'Q4610556'), { p: undefined }]
    expect(personIds(rows)).toEqual(new Set(['Q1']))
  })
})

describe('toCandidates', () => {
  it('maps a row to a candidate', () => {
    expect(toCandidates('showbiz', [row('Q1', 'Q33999')])).toEqual([
      {
        id: 'Q1',
        name: 'Nom Q1',
        birthDate: '1975-09-30',
        female: true,
        description: 'actrice française',
        occupation: 'actrice',
        articleTitle: 'Nom Q1',
        wikipediaUrl: 'https://fr.wikipedia.org/wiki/Nom_Q1',
        sitelinks: 40,
        imageFile: 'Photo de test.jpg',
      },
    ])
  })

  it('keeps one candidate per person, with the highest-priority occupation', () => {
    const rows = [
      row('Q1', 'Q177220', { occLabel: v('chanteur ou chanteuse') }),
      row('Q1', 'Q33999'),
    ]
    const candidates = toCandidates('showbiz', rows)
    expect(candidates).toHaveLength(1)
    expect(candidates[0]?.occupation).toBe('actrice')
  })

  it('drops people without a photo', () => {
    const noPhoto = row('Q1', 'Q33999', { image: undefined })
    expect(toCandidates('showbiz', [noPhoto])).toEqual([])
  })

  it('drops people who are not mainly French', () => {
    const rows = [row('Q1', 'Q33999', { pDescription: v('acteur américano-français') })]
    expect(toCandidates('showbiz', rows)).toEqual([])
  })

  it('keeps radio hosts only when their description mentions TV', () => {
    const rows = [
      row('Q1', 'Q2722764', { pDescription: v('animateur de télévision et de radio français') }),
      row('Q2', 'Q2722764', { pDescription: v('animateur de radio français') }),
    ]
    expect(toCandidates('medias', rows).map((c) => c.id)).toEqual(['Q1'])
  })

  it('prefers a listed occupation over a conditional one', () => {
    const rows = [
      row('Q1', 'Q2722764', { pDescription: v('animatrice de télévision française') }),
      row('Q1', 'Q947873', {
        pDescription: v('animatrice de télévision française'),
        occLabel: v('animateur ou animatrice de télévision'),
      }),
    ]
    expect(toCandidates('medias', rows)[0]?.occupation).toBe('animatrice de télévision')
  })

  it('sorts by notoriety', () => {
    const rows = [row('Q1', 'Q33999', { links: v('10') }), row('Q2', 'Q33999', { links: v('90') })]
    expect(toCandidates('showbiz', rows).map((c) => c.id)).toEqual(['Q2', 'Q1'])
  })
})

describe('toManualCandidates', () => {
  it('keeps listed people whatever their occupation or nationality, in their domain', () => {
    const rows = [
      row('Q143945', '', { pDescription: v('chanteuse et mannequin franco-italienne') }),
      row('Q143945', '', {
        image: v('http://commons.wikimedia.org/wiki/Special:FilePath/Autre.jpg'),
      }),
      row('Q1', ''),
    ]
    for (const r of rows) delete r.occ
    const candidates = toManualCandidates(rows)
    expect(candidates.map((c) => [c.id, c.domain, c.imageFile])).toEqual([
      ['Q143945', 'showbiz', 'Photo de test.jpg'],
    ])
  })

  it('keeps a listed person without a photo', () => {
    const noPhoto = row('Q3270032', '', { image: undefined })
    expect(toManualCandidates([noPhoto])[0]?.imageFile).toBeNull()
  })
})

describe('bestPositions', () => {
  it('keeps the most notable position, gendered', () => {
    const rows = [
      { p: wd('Q1'), posLabel: v('maire de Lille'), posLinks: v('5') },
      { p: wd('Q1'), posLabel: v('député ou députée de la Somme'), posLinks: v('30') },
    ]
    expect(bestPositions(rows, new Map([['Q1', true]])).get('Q1')).toBe('députée de la Somme')
  })

  it('keeps the most recent position among equally notable ones', () => {
    const rows = [
      {
        p: wd('Q1'),
        posLabel: v('conseiller régional'),
        posLinks: v('0'),
        start: v('2021-07-02T00:00:00Z'),
      },
      {
        p: wd('Q1'),
        posLabel: v('maire de Cannes'),
        posLinks: v('0'),
        start: v('2026-03-22T00:00:00Z'),
      },
      {
        p: wd('Q1'),
        posLabel: v('conseiller municipal'),
        posLinks: v('0'),
        start: v('2020-05-23T00:00:00Z'),
      },
    ]
    expect(bestPositions(rows, new Map()).get('Q1')).toBe('maire de Cannes')
  })

  it('skips untranslated and vague labels', () => {
    const rows = [
      { p: wd('Q1'), posLabel: v('Q123456'), posLinks: v('50') },
      { p: wd('Q1'), posLabel: v('président ou présidente'), posLinks: v('40') },
    ]
    expect(bestPositions(rows, new Map()).has('Q1')).toBe(false)
  })
})

describe('selectPeople', () => {
  const candidate = (id: string): Candidate => ({
    id,
    name: id,
    birthDate: '1980-01-01',
    female: false,
    description: '',
    occupation: '',
    articleTitle: id,
    wikipediaUrl: '',
    sitelinks: 1,
    imageFile: '',
  })

  it('gives a person to the first matching domain, even when not kept there', () => {
    const selected = selectPeople(
      {
        politique: [candidate('A'), candidate('B')],
        medias: [candidate('B'), candidate('C')],
        showbiz: [candidate('A'), candidate('D')],
      },
      { politique: 1, medias: 1, showbiz: 1 },
    )
    expect(selected.map((c) => `${c.domain}:${c.id}`)).toEqual([
      'politique:A',
      'medias:C',
      'showbiz:D',
    ])
  })
})

describe('isViewedEnough', () => {
  const views = { Q1: 2999, Q2: 3000 }

  it('rejects people under the yearly floor of fr.wikipedia views', () => {
    expect(isViewedEnough('Q1', 'politique', views)).toBe(false)
    expect(isViewedEnough('Q2', 'politique', views)).toBe(true)
  })

  it('asks more of TV faces', () => {
    expect(isViewedEnough('Q2', 'medias', { Q2: 4999 })).toBe(false)
    expect(isViewedEnough('Q2', 'medias', { Q2: 5000 })).toBe(true)
  })

  it('keeps people missing from the views file', () => {
    expect(isViewedEnough('Q3', 'medias', views)).toBe(true)
  })
})
