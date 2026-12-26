import type { Pair } from '@/lib/pairs.ts'
import type { Person } from '@/lib/types.ts'

/**
 * Shared duels travel as an opaque code (`?d=`), so that players do not think
 * of forging a duel from two Wikidata ids seen elsewhere. Obfuscation only:
 * the code is public, a determined player can rebuild it.
 *
 * The digits of both ids are interleaved behind a digit for the sender's
 * choice, written in base 36, then followed by a check character.
 */
export const SHARE_PARAM = 'd'

const ALPHABET = '0123456789abcdefghijklmnopqrstuvwxyz'

export interface SharedDuel {
  ids: [string, string]
  chosen: string | null
}

function checkChar(code: string): string {
  let sum = 0
  for (const [index, char] of [...code].entries()) sum += (index + 1) * ALPHABET.indexOf(char)
  return ALPHABET[sum % ALPHABET.length] ?? '0'
}

export function encodeDuel({ ids: [a, b], chosen }: SharedDuel): string {
  const width = Math.max(a.length, b.length) - 1
  const [x, y] = [a, b].map((id) => id.slice(1).padStart(width, '0')) as [string, string]
  const interleaved = [...x].map((digit, i) => digit + y[i]).join('')
  const choice = chosen === a ? '2' : chosen === b ? '3' : '1'
  const code = BigInt(choice + interleaved).toString(36)
  return code + checkChar(code)
}

export function decodeDuel(token: string): SharedDuel | null {
  const code = token.slice(0, -1).toLowerCase()
  if (!/^[0-9a-z]+$/.test(code) || checkChar(code) !== token.slice(-1).toLowerCase()) return null
  let value = 0n
  for (const char of code) value = value * 36n + BigInt(ALPHABET.indexOf(char))
  const [choice, ...digits] = value.toString()
  if (digits.length === 0 || digits.length % 2 !== 0) return null
  const id = (parity: number) =>
    'Q' +
    digits
      .filter((_, i) => i % 2 === parity)
      .join('')
      .replace(/^0+/, '')
  const ids: [string, string] = [id(0), id(1)]
  if (ids.some((x) => x === 'Q') || ids[0] === ids[1]) return null
  const chosen =
    choice === '2' ? ids[0] : choice === '3' ? ids[1] : choice === '1' ? null : undefined
  return chosen === undefined ? null : { ids, chosen }
}

export function sharedDuelFrom(
  search: string,
  pool: Person[],
  random: () => number = Math.random,
): { pair: Pair; chosen: Person | null } | null {
  const token = new URLSearchParams(search).get(SHARE_PARAM)
  const duel = token ? decodeDuel(token) : null
  if (!duel) return null
  const [a, b] = duel.ids.map((id) => pool.find((p) => p.id === id))
  if (!a || !b) return null
  // The sender's choice would otherwise always stand on the left.
  const pair: Pair = random() < 0.5 ? [a, b] : [b, a]
  return { pair, chosen: duel.chosen === a.id ? a : duel.chosen === b.id ? b : null }
}

export function shareLink(winner: Person, loser: Person, origin = window.location.origin): string {
  return `${origin}/?${SHARE_PARAM}=${encodeDuel({ ids: [winner.id, loser.id], chosen: winner.id })}`
}

export function shareText(winner: Person, loser: Person): string {
  return `Ce soir, j'ai dîné avec ${winner.name} plutôt qu'avec ${loser.name}. Et toi, tu préfères dîner avec qui ?`
}
