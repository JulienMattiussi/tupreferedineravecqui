import type { Domain } from '../../src/lib/types.ts'

/**
 * Occupations per domain, by priority: the first one a person holds becomes
 * their fallback role. When someone matches several domains, the first domain
 * in this object wins (an actor turned politician is a politician).
 * Journalists are left out of "medias": that occupation is held by many writers
 * and essayists, while TV journalists also hold one listed here. YouTubers and
 * influencers are left out too: they only come in through TV, film or politics.
 */
const OCCUPATIONS: Record<Domain, string[]> = {
  politique: ['Q82955'],
  medias: [
    'Q947873', // television presenter
    'Q270389', // news presenter
    'Q22976182', // television journalist
    'Q44508716', // television personality
  ],
  showbiz: [
    'Q33999', // actor
    'Q177220', // singer
    'Q2252262', // rapper
    'Q488205', // singer-songwriter
    'Q245068', // comedian
    'Q2526255', // film director
  ],
}

export const DOMAINS = Object.keys(OCCUPATIONS) as Domain[]

/**
 * Occupations that only count when the Wikidata description confirms a TV
 * activity: many TV hosts are only listed as radio hosts ("animateur de
 * télévision et de radio"), while radio-only hosts stay out.
 */
const CONDITIONAL_OCCUPATIONS: Partial<Record<Domain, Record<string, RegExp>>> = {
  medias: {
    Q2722764: /télévision|\btélé\b/i, // radio personality
  },
}

/** Occupations queried for a domain, by priority (conditional ones last) */
export function occupationsOf(domain: Domain): string[] {
  return [...OCCUPATIONS[domain], ...Object.keys(CONDITIONAL_OCCUPATIONS[domain] ?? {})]
}

/** TV hosts are mostly known in France only, so they get a lower bar. */
export const MIN_SITELINKS: Record<Domain, number> = {
  politique: 13,
  medias: 3,
  showbiz: 15,
}

/** Most people kept per domain */
export const MAX_PER_DOMAIN: Record<Domain, number> = {
  politique: 250,
  medias: 250,
  showbiz: 250,
}

/** Wikidata often lacks end dates for old mandates: only recent ones are trusted. */
export const POSITION_MIN_START_YEAR = 2015

const FEMALE = 'Q6581072'

export type Bindings = Record<string, { value: string } | undefined>[]

export interface Candidate {
  id: string
  name: string
  birthDate: string
  female: boolean
  description: string
  occupation: string
  articleTitle: string
  wikipediaUrl: string
  sitelinks: number
  imageFile: string | null
}

const entityId = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1)

/** "acteur ou actrice" -> "acteur" or "actrice" depending on gender */
export function genderedLabel(label: string, female: boolean): string {
  const [male, feminine, ...rest] = label.split(' ou ')
  if (!male || !feminine || rest.length > 0) return label
  return female ? feminine : male
}

/**
 * P27 (citizenship) lets in foreign stars who also hold French citizenship.
 * The French Wikidata description gives the main nationality: keep
 * "écrivain français et mauricien", drop "acteur américano-français" and
 * "footballeur ivoirien et français".
 */
export function isMainlyFrench(description: string): boolean {
  return (
    /\bfrançaise?s?\b/i.test(description) && !/(-|\bet )française?s?\b|franco-/i.test(description)
  )
}

/**
 * Wikidata lists as politicians many people known for something else, after a
 * short term as a local councillor ("footballeur français"): only those
 * described as politicians or holding a current position stay politicians.
 */
export function isPolitician(description: string, hasCurrentPosition: boolean): boolean {
  return (
    hasCurrentPosition ||
    /politi|d['’]État|président|député|sénat|ministre|maire/i.test(description)
  )
}

function toCandidate(row: Bindings[number]): Candidate | undefined {
  const { p, pLabel, pDescription, birth, gender, image, article, links, occLabel } = row
  if (!p || !pLabel || !birth || !article || !links) return undefined
  const female = gender ? entityId(gender.value) === FEMALE : false
  return {
    id: entityId(p.value),
    name: pLabel.value,
    birthDate: birth.value.slice(0, 10),
    female,
    description: pDescription?.value ?? '',
    occupation: occLabel ? genderedLabel(occLabel.value, female) : '',
    articleTitle: decodeURIComponent(article.value.split('/wiki/')[1] ?? '').replaceAll('_', ' '),
    wikipediaUrl: article.value,
    sitelinks: Number(links.value),
    imageFile: image ? decodeURIComponent(entityId(image.value)) : null,
  }
}

const byNotoriety = (a: Candidate, b: Candidate) => b.sitelinks - a.sitelinks

/**
 * Wikidata gives a TV occupation to many people known for something else (an
 * athlete turned consultant, a chef with a show): in "medias", only those whose
 * description mentions a media activity stay.
 */
export function isMediaPerson(description: string): boolean {
  return /télé|radio|animat|présentat|journalis|chroniqu|product(eur|rice)|audiovisuel|médias?\b|émission|speaker|éditorialiste|reporter|commentat|consultant/i.test(
    description,
  )
}

/**
 * Models make the choice too easy: they are left out of the game, unless they
 * are politicians. Spotted by their Wikidata occupation or their description.
 */
export const MODEL_OCCUPATION = 'Q4610556'

export function isModel(description: string): boolean {
  return /mannequin|\bmiss\b|reine de beauté/i.test(description)
}

/** Ids of the people (?p) found by a query */
export function personIds(rows: Bindings): Set<string> {
  return new Set(rows.flatMap((row) => (row.p ? [entityId(row.p.value)] : [])))
}

/** SPARQL rows (one per person and occupation) -> candidates, most notable first */
export function toCandidates(domain: Domain, rows: Bindings): Candidate[] {
  const byId = new Map<string, Candidate>()
  const occRanks = new Map<string, number>()
  for (const row of rows) {
    const candidate = toCandidate(row)
    if (!candidate?.imageFile || !row.occ || !candidate.occupation) continue
    if (!isMainlyFrench(candidate.description)) continue
    const occId = entityId(row.occ.value)
    const condition = CONDITIONAL_OCCUPATIONS[domain]?.[occId]
    if (condition && !condition.test(candidate.description)) continue
    const occRank = occupationsOf(domain).indexOf(occId)
    if ((occRanks.get(candidate.id) ?? Infinity) <= occRank) continue
    occRanks.set(candidate.id, occRank)
    byId.set(candidate.id, candidate)
  }
  return [...byId.values()].sort(byNotoriety)
}

/**
 * People the rules miss but who belong in the game: Wikidata lists no
 * matching occupation, or a dual nationality in the description. They may have
 * no photo: the card then shows their initials.
 */
export const MANUAL_ADDITIONS: Record<string, Domain> = {
  Q21511883: 'politique', // Brigitte Macron, "enseignante"
  Q143945: 'showbiz', // Carla Bruni, "franco-italienne"
  Q3009012: 'medias', // Cyril Hanouna, "franco-tunisien"
  Q3270032: 'medias', // Léa Salamé, "franco-libanaise", no photo
  Q23034454: 'politique', // Louis Sarkozy, no photo
}

/** People the rules let in but who are little known in France */
export const MANUAL_EXCLUSIONS = new Set([
  'Q57849', // Michel Roger, ministre d'État de Monaco
])

/** SPARQL rows for the manual additions -> candidates, whatever their occupation */
export function toManualCandidates(rows: Bindings): (Candidate & { domain: Domain })[] {
  const byId = new Map<string, Candidate & { domain: Domain }>()
  for (const row of rows) {
    const candidate = toCandidate(row)
    const domain = candidate && MANUAL_ADDITIONS[candidate.id]
    if (candidate && domain && !byId.has(candidate.id))
      byId.set(candidate.id, { ...candidate, domain })
  }
  return [...byId.values()].sort(byNotoriety)
}

/**
 * Keeps, per person, the most notable current position (most sitelinks).
 * Labels without a French translation or too vague ("président") are skipped.
 */
export function bestPositions(rows: Bindings, femaleById: Map<string, boolean>) {
  const best = new Map<string, { label: string; links: number }>()
  for (const { p, posLabel, posLinks } of rows) {
    if (!p || !posLabel || !posLinks) continue
    const id = entityId(p.value)
    const label = genderedLabel(posLabel.value, femaleById.get(id) ?? false)
    if (/^Q\d+$/.test(label) || !label.includes(' ')) continue
    const links = Number(posLinks.value)
    if ((best.get(id)?.links ?? -1) < links) best.set(id, { label, links })
  }
  return new Map([...best].map(([id, { label }]) => [id, label]))
}

/**
 * Takes the top people of each domain, in domain priority order. Everyone
 * matched by an earlier domain is out of the next ones, even when not kept
 * there (a minor politician turned TV host stays "politique").
 */
export function selectPeople(
  candidatesByDomain: Record<Domain, Candidate[]>,
  perDomain: Record<Domain, number>,
) {
  const claimed = new Set<string>()
  const selected: (Candidate & { domain: Domain })[] = []
  for (const domain of DOMAINS) {
    const candidates = candidatesByDomain[domain].filter((c) => !claimed.has(c.id))
    for (const c of candidates) claimed.add(c.id)
    for (const c of candidates.slice(0, perDomain[domain])) selected.push({ ...c, domain })
  }
  return selected
}
