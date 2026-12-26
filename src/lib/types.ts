/** Filled from Wikidata occupations by scripts/build-pool.ts */
export type QueriedDomain = 'politique' | 'showbiz' | 'medias'

/** Plus hand-picked ones (MANUAL_ADDITIONS): people famous for a court case, billionaires */
export type Domain = QueriedDomain | 'malgrelui' | 'milliardaires'

export type DomainFilter = Domain | 'all'

export const DOMAIN_LABELS: Record<Domain, string> = {
  politique: 'Politique',
  showbiz: 'Artistes',
  medias: 'Télé',
  malgrelui: 'Malgré eux',
  milliardaires: 'Milliardaires ou pas loin',
}

/** The domain badge of one person, agreed with their gender */
export function domainLabel(person: Pick<Person, 'domain' | 'female'>): string {
  switch (person.domain) {
    case 'malgrelui':
      return person.female ? 'Célèbre malgré elle' : 'Célèbre malgré lui'
    case 'showbiz':
      return 'Artiste'
    case 'milliardaires':
      return 'Milliardaire ou pas loin'
    default:
      return DOMAIN_LABELS[person.domain]
  }
}

/** One entry of public/people.json, built from Wikidata by scripts/build-pool.ts */
export interface Person {
  /** Wikidata id, e.g. "Q3052772" */
  id: string
  name: string
  /** YYYY-MM-DD: the age is computed client-side so it stays current */
  birthDate: string
  domain: Domain
  /** Current position for politicians, Wikidata description otherwise */
  role: string
  /** Shown when the Wikipedia summary cannot be loaded */
  description: string
  articleTitle: string
  wikipediaUrl: string
  /** Number of Wikipedia editions with an article: the notoriety score */
  sitelinks: number
  /** Wikimedia Commons file name, null for a manual addition without a photo */
  imageFile: string | null
  /** From Wikidata (P21), for the silhouette shown without a photo */
  female: boolean
}

/** Loaded by the browser for the people on screen (see wiki.ts) */
export interface PersonDetails {
  summary: string
  photo: Photo | null
}

export interface Photo {
  url: string
  author: string
  license: string
  sourceUrl: string
}
