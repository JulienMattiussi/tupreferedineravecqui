export type Domain = 'politique' | 'showbiz' | 'medias'

export type DomainFilter = Domain | 'all'

export const DOMAIN_LABELS: Record<Domain, string> = {
  politique: 'Politique',
  showbiz: 'Showbiz',
  medias: 'Médias',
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
