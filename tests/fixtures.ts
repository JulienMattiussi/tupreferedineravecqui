import type { Domain, Person } from '@/lib/types.ts'

export function person(
  id: string,
  domain: Domain = 'politique',
  extra: Partial<Person> = {},
): Person {
  return {
    id,
    name: `Personne ${id}`,
    birthDate: '1980-06-15',
    domain,
    role: 'rôle',
    description: 'description courte',
    articleTitle: `Personne ${id}`,
    wikipediaUrl: `https://fr.wikipedia.org/wiki/Personne_${id}`,
    sitelinks: 20,
    imageFile: `${id}.jpg`,
    female: false,
    ...extra,
  }
}
