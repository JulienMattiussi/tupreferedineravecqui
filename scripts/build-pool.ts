/**
 * Builds public/people.json: living French public figures, ranked by notoriety.
 * Only Wikidata is queried here (see AGENTS.md, "Données").
 * Run with `make pool`; `npm run pool -- --fresh` ignores the SPARQL cache.
 */
import { readFile, writeFile } from 'node:fs/promises'
import { DOMAIN_LABELS, type Person, type QueriedDomain } from '../src/lib/types.ts'
import {
  bestPositions,
  DESCRIPTION_OVERRIDES,
  DOMAINS,
  isPolitician,
  isViewedEnough,
  MANUAL_ADDITIONS,
  MANUAL_EXCLUSIONS,
  MAX_PER_DOMAIN,
  MIN_SITELINKS,
  PHOTO_OPTIONAL,
  isMediaPerson,
  isModel,
  MODEL_OCCUPATION,
  personIds,
  occupationsOf,
  POSITION_MIN_START_YEAR,
  selectPeople,
  toCandidates,
  toManualCandidates,
  type Bindings,
  type Candidate,
} from './lib/rules.ts'
import { shownParties, withParties } from './lib/parties.ts'
import { sparql } from './lib/wikidata.ts'

const OUTPUT = new URL('../public/people.json', import.meta.url)
const VIEWS = new URL('./data/frwiki-views.json', import.meta.url)
const CACHE_DIR = new URL('./.cache/', import.meta.url)
const FRESH = process.argv.includes('--fresh')

const query = (text: string) => sparql(text, CACHE_DIR, FRESH)

/** One query per occupation: a single query for a whole domain times out. */
async function fetchCandidates(domain: QueriedDomain): Promise<Candidate[]> {
  const rows: Bindings = []
  for (const occupation of occupationsOf(domain)) {
    rows.push(
      ...(await query(
        occupationQuery(occupation, MIN_SITELINKS[domain], !PHOTO_OPTIONAL.has(domain)),
      )),
    )
  }
  return toCandidates(domain, rows)
}

function occupationQuery(occupation: string, minSitelinks: number, photoRequired: boolean) {
  // Same text as before when the photo is required, so the cached results still apply
  const photo = photoRequired ? 'wdt:P18 ?image;' : ''
  return `
    SELECT ?p ?pLabel ?pDescription ?birth ?gender ?image ?article ?links ?occ ?occLabel WHERE {
      BIND(wd:${occupation} AS ?occ)
      ?p wdt:P106 ?occ;
         wdt:P27 wd:Q142;
         wdt:P31 wd:Q5;
         wdt:P569 ?birth;
         ${photo}
         wikibase:sitelinks ?links.
      FILTER(?links >= ${minSitelinks})
      FILTER(YEAR(?birth) >= 1925)
      FILTER NOT EXISTS { ?p wdt:P570 [] }
      OPTIONAL { ?p wdt:P21 ?gender }${photoRequired ? '' : '\n      OPTIONAL { ?p wdt:P18 ?image }'}
      ?article schema:about ?p; schema:isPartOf <https://fr.wikipedia.org/>.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en". }
    }
  `
}

function manualQuery(ids: string[]) {
  return `
    SELECT ?p ?pLabel ?pDescription ?birth ?gender ?image ?article ?links WHERE {
      VALUES ?p { ${ids.map((id) => `wd:${id}`).join(' ')} }
      ?p wdt:P569 ?birth;
         wikibase:sitelinks ?links.
      OPTIONAL { ?p wdt:P18 ?image }
      OPTIONAL { ?p wdt:P21 ?gender }
      ?article schema:about ?p; schema:isPartOf <https://fr.wikipedia.org/>.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en". }
    }
  `
}

function positionsQuery(politicians: Candidate[]) {
  return `
    SELECT ?p ?posLabel ?posLinks ?start WHERE {
      VALUES ?p { ${politicians.map((c) => `wd:${c.id}`).join(' ')} }
      ?p p:P39 ?st.
      ?st ps:P39 ?pos;
          pq:P580 ?start.
      FILTER(YEAR(?start) >= ${POSITION_MIN_START_YEAR})
      FILTER NOT EXISTS { ?st pq:P582 [] }
      FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
      ?pos wikibase:sitelinks ?posLinks.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en". }
    }
  `
}

/** Party memberships, open or not, of French parties (or parties without a country) */
function partiesQuery(politicians: Candidate[]) {
  return `
    SELECT ?p ?party ?partyLabel ?left ?dissolved WHERE {
      VALUES ?p { ${politicians.map((c) => `wd:${c.id}`).join(' ')} }
      ?p p:P102 ?st.
      ?st ps:P102 ?party.
      FILTER NOT EXISTS { ?st wikibase:rank wikibase:DeprecatedRank }
      ?party wdt:P31/wdt:P279* wd:Q7278.
      FILTER NOT EXISTS { ?party wdt:P17 ?country. FILTER(?country != wd:Q142) }
      BIND(EXISTS { ?st pq:P582 [] } AS ?left)
      BIND(EXISTS { ?party wdt:P576 [] } AS ?dissolved)
      SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,mul,en". }
    }
  `
}

async function main() {
  const { views } = JSON.parse(await readFile(VIEWS, 'utf8')) as { views: Record<string, number> }
  const candidatesByDomain = {} as Record<QueriedDomain, Candidate[]>
  for (const domain of DOMAINS) {
    const candidates = await fetchCandidates(domain)
    candidatesByDomain[domain] = candidates.filter(
      (c) =>
        !(c.id in MANUAL_ADDITIONS) &&
        !MANUAL_EXCLUSIONS.has(c.id) &&
        isViewedEnough(c.id, domain, views),
    )
  }
  const manual = toManualCandidates(await query(manualQuery(Object.keys(MANUAL_ADDITIONS))))

  const politicians = candidatesByDomain.politique
  const manualPoliticians = manual.filter((c) => c.domain === 'politique')
  const positions = bestPositions(
    await query(positionsQuery([...politicians, ...manualPoliticians])),
    new Map([...politicians, ...manualPoliticians].map((c) => [c.id, c.female])),
  )
  const parties = shownParties(await query(partiesQuery([...politicians, ...manualPoliticians])))
  candidatesByDomain.politique = politicians.filter((c) =>
    isPolitician(c.description, positions.has(c.id)),
  )

  candidatesByDomain.medias = candidatesByDomain.medias.filter((c) => isMediaPerson(c.description))

  const minSitelinks = Math.min(...Object.values(MIN_SITELINKS))
  const models = personIds(await query(occupationQuery(MODEL_OCCUPATION, minSitelinks, false)))
  for (const domain of DOMAINS) {
    if (domain === 'politique') continue
    candidatesByDomain[domain] = candidatesByDomain[domain].filter(
      (c) => !models.has(c.id) && !isModel(c.description),
    )
  }

  const selected = [...selectPeople(candidatesByDomain, MAX_PER_DOMAIN), ...manual]
  for (const domain of Object.keys(DOMAIN_LABELS)) {
    console.log(`${domain}: ${selected.filter((c) => c.domain === domain).length} kept`)
  }

  const people: Person[] = selected.map((c) => {
    const override = DESCRIPTION_OVERRIDES[c.id]
    const description = override ?? (c.description || c.occupation)
    return {
      id: c.id,
      name: c.name,
      birthDate: c.birthDate,
      domain: c.domain,
      // An override also corrects a mandate Wikidata has not closed yet
      role: withParties(
        override ?? positions.get(c.id) ?? description,
        c.domain === 'politique' ? parties.get(c.id) : undefined,
      ),
      description,
      articleTitle: c.articleTitle,
      wikipediaUrl: c.wikipediaUrl,
      sitelinks: c.sitelinks,
      imageFile: c.imageFile,
      female: c.female,
    }
  })

  await writeFile(OUTPUT, `${JSON.stringify(people, null, 2)}\n`)
  console.log(`${people.length} people written to public/people.json`)
}

await main()
