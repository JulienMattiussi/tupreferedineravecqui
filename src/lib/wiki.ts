import type { Person, PersonDetails, Photo } from '@/lib/types.ts'

/**
 * The pool holds no summary nor photo credits: fetching them for every person
 * at build time gets rate-limited (HTTP 429) by Wikimedia. The browser loads
 * them for the pair on screen and the next one only.
 */

const THUMB_WIDTH = 480
const SUMMARY_MAX = 320

const cache = new Map<string, Promise<PersonDetails>>()

export function loadDetails(person: Person): Promise<PersonDetails> {
  let details = cache.get(person.id)
  if (!details) {
    details = Promise.all([fetchSummary(person), fetchPhoto(person.imageFile)]).then(
      ([summary, photo]) => ({ summary, photo }),
    )
    cache.set(person.id, details)
  }
  return details
}

export function clearDetailsCache() {
  cache.clear()
}

async function fetchSummary(person: Person): Promise<string> {
  const title = encodeURIComponent(person.articleTitle.replaceAll(' ', '_'))
  try {
    const res = await fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${title}`)
    if (!res.ok) return person.description
    const json: { extract?: string } = await res.json()
    return cleanSummary(json.extract ?? '') || person.description
  } catch {
    return person.description
  }
}

/** Drops pronunciation notes and keeps the first sentences */
export function cleanSummary(text: string): string {
  const cleaned = text
    .replace(/\s*\([^()]*(prononcé|Écouter)[^()]*\)/g, '')
    .replace(/\(\s*[,;]?\s*\)/g, '')
    .replace(/\s+([,.])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  if (cleaned.length <= SUMMARY_MAX) return cleaned
  const cut = cleaned.slice(0, SUMMARY_MAX)
  const lastStop = cut.lastIndexOf('. ')
  return lastStop > 120 ? cut.slice(0, lastStop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

interface CommonsImageInfo {
  url: string
  thumburl?: string
  descriptionurl?: string
  extmetadata?: Record<string, { value: string } | undefined>
}

/** Commons redirects to a thumbnail of the requested width, without an API call */
export function filePathUrl(file: string, width: number): string {
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`
}

export function filePageUrl(file: string): string {
  return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`
}

/** "Author, licence", or just the author when Commons gives no licence */
export function photoCredit(photo: Photo): string {
  return [photo.author, photo.license].filter(Boolean).join(', ')
}

async function fetchPhoto(file: string | null): Promise<Photo | null> {
  if (!file) return null
  const fallback: Photo = {
    url: filePathUrl(file, THUMB_WIDTH),
    author: 'Wikimedia Commons',
    license: '',
    sourceUrl: filePageUrl(file),
  }
  const params = new URLSearchParams({
    action: 'query',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiextmetadatafilter: 'Artist|LicenseShortName',
    iiurlwidth: String(THUMB_WIDTH),
    titles: `File:${file}`,
    format: 'json',
    formatversion: '2',
    origin: '*',
  })
  try {
    const res = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`)
    if (!res.ok) return fallback
    const json: { query?: { pages?: { imageinfo?: CommonsImageInfo[] }[] } } = await res.json()
    const info = json.query?.pages?.[0]?.imageinfo?.[0]
    if (!info) return fallback
    return {
      url: info.thumburl ?? info.url,
      author: textOf(info.extmetadata?.Artist?.value ?? '') || 'Auteur inconnu',
      license: info.extmetadata?.LicenseShortName?.value ?? '',
      sourceUrl: info.descriptionurl ?? fallback.sourceUrl,
    }
  } catch {
    return fallback
  }
}

/** Commons credits are HTML (often a link to the author's page) */
function textOf(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
}
