import type { Domain, QueriedDomain } from '../../src/lib/types.ts'

/**
 * Occupations per domain, by priority: the first one a person holds becomes
 * their fallback role. When someone matches several domains, the first domain
 * in this object wins (an actor turned politician is a politician).
 * Journalists are left out of "medias": that occupation is held by many writers
 * and essayists, while TV journalists also hold one listed here. YouTubers and
 * influencers are left out too: they only come in through TV, film or politics.
 */
const OCCUPATIONS: Record<QueriedDomain, string[]> = {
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

export const DOMAINS = Object.keys(OCCUPATIONS) as QueriedDomain[]

/**
 * Occupations that only count when the Wikidata description confirms a TV
 * activity: many TV hosts are only listed as radio hosts ("animateur de
 * télévision et de radio"), while radio-only hosts stay out.
 */
const CONDITIONAL_OCCUPATIONS: Partial<Record<QueriedDomain, Record<string, RegExp>>> = {
  medias: {
    Q2722764: /télévision|\btélé\b/i, // radio personality
  },
}

/** Occupations queried for a domain, by priority (conditional ones last) */
export function occupationsOf(domain: QueriedDomain): string[] {
  return [...OCCUPATIONS[domain], ...Object.keys(CONDITIONAL_OCCUPATIONS[domain] ?? {})]
}

/** TV hosts are mostly known in France only, so they get a lower bar. */
export const MIN_SITELINKS: Record<QueriedDomain, number> = {
  politique: 13,
  medias: 3,
  showbiz: 15,
}

/**
 * Sitelinks overrate people known abroad (Nathalie Licard, famous on German TV):
 * a yearly floor of fr.wikipedia views catches them. Manual additions are exempt.
 */
const MIN_FRWIKI_VIEWS: Record<QueriedDomain, number> = {
  politique: 3000,
  medias: 5000,
  showbiz: 3000,
}

/** People missing from the views file are kept: the file is refreshed by hand, not by `make pool`. */
export function isViewedEnough(
  id: string,
  domain: QueriedDomain,
  views: Record<string, number>,
): boolean {
  const count = views[id]
  return count === undefined || count >= MIN_FRWIKI_VIEWS[domain]
}

/** Domains where a person without a photo still gets in (the card shows a silhouette): many TV faces have none on Wikidata */
export const PHOTO_OPTIONAL = new Set<QueriedDomain>(['medias'])

/** Most people kept per domain */
export const MAX_PER_DOMAIN: Record<QueriedDomain, number> = {
  politique: 250,
  medias: 200,
  showbiz: 156,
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

export const entityId = (uri: string) => uri.slice(uri.lastIndexOf('/') + 1)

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
export function toCandidates(domain: QueriedDomain, rows: Bindings): Candidate[] {
  const byId = new Map<string, Candidate>()
  const occRanks = new Map<string, number>()
  for (const row of rows) {
    const candidate = toCandidate(row)
    if (!candidate || !row.occ || !candidate.occupation) continue
    if (!candidate.imageFile && !PHOTO_OPTIONAL.has(domain)) continue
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
 * no photo: the card then shows a silhouette.
 */
export const MANUAL_ADDITIONS: Record<string, Domain> = {
  Q21511883: 'politique', // Brigitte Macron, "enseignante"
  Q945181: 'politique', // Patrick Balkany, 4 wikis: below the politique threshold
  Q3154865: 'politique', // Isabelle Balkany, 2 wikis, no photo
  Q111050069: 'politique', // Sylvain Durif, "personnalité médiatique": no occupation the queries look for
  Q137612820: 'politique', // Bally Bagayoko, 10 wikis: below the politique threshold
  Q353514: 'politique', // Teddy Riner, judoka: no sports category, filed here by choice
  Q76837: 'politique', // Daniel Cohn-Bendit, "franco-allemand": fails the nationality check
  Q143945: 'showbiz', // Carla Bruni, "franco-italienne"
  Q3009012: 'medias', // Cyril Hanouna, "franco-tunisien"
  Q3270032: 'medias', // Léa Salamé, "franco-libanaise", no photo
  Q23034454: 'politique', // Louis Sarkozy, no photo
  Q3559703: 'medias', // Vincent Lagaf', no photo
  Q8298: 'showbiz', // David Guetta, DJ: no occupation the queries look for
  Q1190688: 'showbiz', // Raël, "gourou": no occupation the queries look for
  Q673103: 'showbiz', // Olivier Dahan, kept below the showbiz cap
  Q242005: 'showbiz', // Diam's, kept below the showbiz cap
  Q459676: 'showbiz', // Marie-Anne Chazel, kept below the showbiz cap
  Q3219319: 'showbiz', // Laurent Lafitte, kept below the showbiz cap
  Q1429449: 'showbiz', // Florent Pagny, kept below the showbiz cap
  Q261489: 'showbiz', // Sheila, kept below the showbiz cap
  Q448508: 'showbiz', // Chantal Goya, kept below the showbiz cap
  Q466982: 'showbiz', // Line Renaud, kept below the showbiz cap
  Q1509297: 'showbiz', // Pierre Palmade, 11 wikis: below the showbiz threshold
  Q318991: 'showbiz', // Gad Elmaleh, "maroco-canadien": fails the nationality check
  Q310692: 'showbiz', // Christian Clavier, "franco-belge": fails the nationality check
  Q3167575: 'showbiz', // Jean-Marie Bigard, humoriste: no occupation the queries look for
  Q3219247: 'showbiz', // Laurent Gerra, imitateur: no occupation the queries look for
  Q3310156: 'showbiz', // Michel Leeb, humoriste: no occupation the queries look for
  Q545516: 'showbiz', // Bertrand Cantat, 20 wikis: below the showbiz cap
  Q27182: 'politique', // Rachida Dati, "franco-marocaine": fails the nationality check
  Q2617157: 'politique', // Alain Soral, 15 wikis, "franco-suisse": fails the nationality check
  Q29574353: 'politique', // Jean Messiha, "né égyptien": fails the nationality check
  Q112654108: 'politique', // Louis Boyard, below the politique threshold
  Q3085763: 'politique', // François Ruffin, 12 wikis, below the politique threshold
  Q642477: 'showbiz', // Booba, 28 wikis: below the showbiz cap
  Q51552: 'showbiz', // Roman Polanski, "franco-polonais": fails the nationality check
  Q380443: 'showbiz', // Alain Finkielkraut, essayist: no occupation the queries look for
  Q7060: 'showbiz', // Michel Onfray, philosopher: no occupation the queries look for
  Q3081533: 'showbiz', // Francis Lalanne, below the showbiz cap
  Q741655: 'showbiz', // Nicolas Bedos, 16 wikis: below the showbiz cap
  Q10872855: 'medias', // Nabilla, 12 wikis, "franco-suisse-algerienne": fails the nationality check
  Q276347: 'medias', // Christine Angot, writer best known on TV talk shows
  Q767547: 'medias', // Yann Moix, writer best known on TV talk shows
  Q915676: 'medias', // Didier Raoult, microbiologist made famous by TV during Covid
  Q2966089: 'medias', // Christophe Barbier, journalist without the television keyword
  Q3124179: 'medias', // Gérard Miller, psychoanalyst and TV pundit
  Q43697: 'showbiz', // Jean Reno, "franco-espagnol": fails the nationality check
  Q221908: 'showbiz', // Yannick Noah, "franco-camerounais": fails the nationality check
  Q3340173: 'medias', // Nicolas Canteloup, radio host whose description lacks television
  // Billionaires
  Q32055: 'milliardaires', // Bernard Arnault
  Q1371822: 'milliardaires', // François-Henri Pinault
  Q721491: 'milliardaires', // Vincent Bolloré
  Q1450891: 'milliardaires', // Xavier Niel
  Q15714038: 'milliardaires', // Patrick Drahi
  Q557074: 'milliardaires', // Alain Wertheimer
  Q1415359: 'milliardaires', // Gérard Mulliez
  Q680669: 'milliardaires', // Martin Bouygues
  Q3438372: 'milliardaires', // Rodolphe Saadé
  Q1338183: 'milliardaires', // Emmanuel Besnier
  Q56305953: 'milliardaires', // Pierre-Édouard Stérin
  Q3308806: 'milliardaires', // Michel-Édouard Leclerc, family fortune (E.Leclerc)
  // Famous for a court case, judged more than two years ago
  Q442162: 'malgrelui', // Jérôme Kerviel
  Q130220187: 'malgrelui', // Dominique Pelicot
  Q1614833: 'malgrelui', // Hervé Falciani
  Q1348718: 'malgrelui', // Jean-Claude Romand
  Q371704: 'malgrelui', // Guy Georges
  Q704586: 'malgrelui', // Maxime Brunerie
  Q724396: 'malgrelui', // Stéphane Breitwieser
  Q3367555: 'malgrelui', // Pascal Payet
  Q2825901: 'malgrelui', // Véronique Courjault
  Q21559848: 'malgrelui', // Jawad Bendaoud
  Q2087661: 'malgrelui', // Philippe Maurice
  Q46832086: 'malgrelui', // Nordahl Lelandais
  Q2825730: 'malgrelui', // Patrice Alègre
  Q3310457: 'malgrelui', // Michel Neyret
  Q46579094: 'malgrelui', // Gilbert Chikli
  Q125143199: 'malgrelui', // Monique Olivier
  Q55649583: 'malgrelui', // Alexandre Benalla, affaire Benalla (appeal ruling 2023)
}

/** Wikidata has no French description for these people */
export const DESCRIPTION_OVERRIDES: Record<string, string> = {
  Q1614833: "lanceur d'alerte franco-italien", // Hervé Falciani: "Italo-French whistleblower"
  Q3310156: 'humoriste, imitateur et acteur français', // Michel Leeb: only "acteur français"
  Q27182: 'femme politique française, maire du 7e arrondissement de Paris', // Rachida Dati: left the ministry of Culture in February 2026, Wikidata still has it open
  Q30339422: "femme politique française, présidente de l'Assemblée nationale", // Yaël Braun-Pivet: her mandates tie on sitelinks, the latest is deputy
  Q521021: 'homme politique français, président du conseil régional de Normandie', // Hervé Morin: his mandates tie on sitelinks, the latest is an intercommunal council
  Q1348718: 'criminel français', // Jean-Claude Romand: the item now describes the case, "affaire criminelle française"
}

/** People the rules let in but who do not belong in the game (little known in France, or by choice) */
export const MANUAL_EXCLUSIONS = new Set([
  'Q57849', // Michel Roger, ministre d'État de Monaco
  'Q3008986', // Cyril Chauquet
  'Q281352', // Claire Keim
  'Q42397176', // Pomme
  'Q263178', // Julie Dreyfus
  'Q159704', // Patricia Kaas
  'Q262822', // Sandrine Kiberlain
  'Q31353', // Adèle Haenel
  'Q18684181', // Louane
  'Q456668', // Françoise Fabian
  'Q238869', // Elsa Lunghini
  'Q460201', // Elsa Zylberstein
  'Q28736241', // Alma
  'Q3479546', // Serge Telle, ministre d'État de Monaco
  'Q441502', // Philippe Jaroussky
  'Q106365', // Isabelle Huppert
  'Q433193', // Dominique Rocheteau
  'Q230747', // Jacqueline Boyer
  'Q106349', // Fanny Ardant
  'Q359066', // Martin Solveig
  'Q436682', // Valérie Kaprisky
  'Q457268', // Alexandra Lamy
  'Q21405456', // Jain
  'Q1888059', // Woodkid
  'Q465971', // Laura Smet
  'Q168012', // Alizée
  'Q58168', // Nolwenn Leroy
  'Q3046479', // Earvin N'Gapeth, volleyball player listed as a singer
  'Q369421', // Frédérick Bousquet, former swimmer with a current local mandate
  'Q11485', // Jean-Claude Killy, skier filed under showbiz
  'Q298338', // Vikash Dhorasoo, footballer filed under showbiz
  'Q1322456', // Serge Blanco, rugby player with a dubious current mandate
  'Q1379905', // Roger Bambuck, former minister little known today
  'Q1966443', // Nathalie Licard, known for German TV (261 views a year on fr.wikipedia)
  'Q63765646', // Michèle Rubirola, little known (politique)
  'Q2853819', // Antoine Cormery, little known (medias)
  'Q3083880', // François Bachy, little known (medias)
  'Q3380194', // Philippe Lefait, little known (medias)
  'Q3073957', // Florence Dauchez, little known (medias)
  'Q3193324', // Karine de Ménonville, little known (medias)
  'Q139052', // Zabou Breitman, little known (showbiz)
  'Q1150409', // Céline Sallette, little known (showbiz)
  'Q272804', // Emmanuelle Bercot, little known (showbiz)
  'Q272416', // Salomé Zourabichvili, president of Georgia, a career mostly abroad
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
  const best = new Map<string, { label: string; links: number; start: string }>()
  for (const { p, posLabel, posLinks, start } of rows) {
    if (!p || !posLabel || !posLinks) continue
    const id = entityId(p.value)
    const label = genderedLabel(posLabel.value, femaleById.get(id) ?? false)
    if (/^Q\d+$/.test(label) || !label.includes(' ')) continue
    const candidate = { label, links: Number(posLinks.value), start: start?.value ?? '' }
    const current = best.get(id)
    // Most local mandates have no sitelinks: without a tie-break, the role would depend on row order
    const better =
      !current ||
      candidate.links > current.links ||
      (candidate.links === current.links && candidate.start > current.start)
    if (better) best.set(id, candidate)
  }
  return new Map([...best].map(([id, { label }]) => [id, label]))
}

/**
 * Takes the top people of each domain, in domain priority order. Everyone
 * matched by an earlier domain is out of the next ones, even when not kept
 * there (a minor politician turned TV host stays "politique").
 */
export function selectPeople(
  candidatesByDomain: Record<QueriedDomain, Candidate[]>,
  perDomain: Record<QueriedDomain, number>,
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
