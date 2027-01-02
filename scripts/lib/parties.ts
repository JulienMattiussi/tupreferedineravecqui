import { entityId, type Bindings } from './rules.ts'

/**
 * Wikidata rarely closes a party membership: beyond two open ones, the current
 * party cannot be told from the old ones, so none is shown.
 */
const MAX_PARTIES = 2

/** Parties renamed rather than dissolved: their members count as members of the new one */
const RENAMED_PARTIES: Record<string, string> = {
  Q173152: 'Q20012759', // UMP became Les Républicains in 2015
}

/** Only well-known acronyms: Wikidata also has obscure ones ("RE" for Renaissance) */
const ACRONYMS: Record<string, string> = {
  Q170972: 'PS',
  Q20012759: 'LR',
  Q205150: 'RN',
  Q107877569: 'FN',
  Q27978402: 'LFI',
  Q613786: 'EELV',
  Q192821: 'PCF',
  Q587370: 'MoDem',
  Q82892: 'UDI',
  Q1045425: 'NPA',
  Q870667: 'LO',
  Q12962: 'DLF',
  Q427965: 'PRG',
  Q7030472: 'UPR',
  Q127038760: 'UDR',
  Q1052584: 'RPR',
  Q827415: 'UDF',
  Q862627: 'LCR',
}

/**
 * The parties shown after a politician's role: the open memberships if there are
 * one or two, otherwise the only former party ("ex-"), otherwise none. A party is
 * former when the membership has ended or the party was dissolved. An open
 * membership of a renamed party only counts when there is no other: Wikidata
 * often left the UMP open for people who moved on.
 */
export function shownParties(rows: Bindings): Map<string, string[]> {
  const current = new Map<string, Set<string>>()
  const renamed = new Map<string, Set<string>>()
  const former = new Map<string, Set<string>>()
  for (const { p, party, partyLabel, left, dissolved } of rows) {
    if (!p || !party || !partyLabel) continue
    const member = entityId(party.value)
    const id = RENAMED_PARTIES[member] ?? member
    const name = ACRONYMS[id] ?? partyLabel.value.replace(/[\u2013\u2014]/g, '-')
    if (/^Q\d+$/.test(name)) continue
    const ended = left?.value === 'true' || (dissolved?.value === 'true' && id === member)
    const byPerson = ended ? former : id === member ? current : renamed
    const person = entityId(p.value)
    byPerson.set(person, (byPerson.get(person) ?? new Set<string>()).add(name))
  }
  const shown = new Map<string, string[]>()
  for (const person of new Set([...current.keys(), ...renamed.keys(), ...former.keys()])) {
    const open = current.get(person) ?? renamed.get(person) ?? new Set<string>()
    const past = [...(former.get(person) ?? [])].filter((name) => !open.has(name))
    if (open.size > 0 && open.size <= MAX_PARTIES) {
      shown.set(
        person,
        [...open].sort((a, b) => a.localeCompare(b, 'fr')),
      )
    } else if (open.size === 0 && past.length === 1) {
      shown.set(person, [`ex-${past[0]}`])
    }
  }
  return shown
}

export function withParties(role: string, parties: string[] | undefined): string {
  return parties?.length ? `${role} (${parties.join(', ')})` : role
}
