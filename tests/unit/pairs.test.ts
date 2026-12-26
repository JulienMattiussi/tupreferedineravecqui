import { ageOf, PairPicker } from '@/lib/pairs.ts'
import { person } from '../fixtures.ts'

describe('PairPicker', () => {
  const pool = [
    ...Array.from({ length: 30 }, (_, i) => person(`P${i}`, 'politique')),
    person('S1', 'medias'),
    person('S2', 'medias'),
    person('S3', 'medias'),
  ]

  it('draws two different people', () => {
    const picker = new PairPicker(pool)
    for (let i = 0; i < 50; i++) {
      const [a, b] = picker.next('all')
      expect(a.id).not.toBe(b.id)
    }
  })

  it('only draws from the chosen domain', () => {
    const picker = new PairPicker(pool)
    for (let i = 0; i < 10; i++) {
      expect(picker.next('medias').every((p) => p.domain === 'medias')).toBe(true)
    }
  })

  it('keeps the last 20 people shown out of the next draws', () => {
    const picker = new PairPicker(pool.filter((p) => p.domain === 'politique'))
    const shown: string[] = []
    for (let i = 0; i < 10; i++) shown.push(...picker.next('all').map((p) => p.id))
    expect(new Set(shown).size).toBe(20)
    const [a, b] = picker.next('all')
    expect(shown.slice(-18)).not.toContain(a.id)
    expect(shown.slice(-18)).not.toContain(b.id)
  })

  it('still draws in a domain smaller than the recent window', () => {
    const picker = new PairPicker(pool)
    for (let i = 0; i < 10; i++) expect(picker.next('medias')).toHaveLength(2)
  })

  it('uses the injected random source', () => {
    const picker = new PairPicker(pool, () => 0)
    expect(picker.next('all').map((p) => p.id)).toEqual(['P0', 'P1'])
  })

  it('throws when a domain has fewer than two people', () => {
    expect(() => new PairPicker([person('A', 'medias')]).next('medias')).toThrow()
  })
})

describe('ageOf', () => {
  const today = new Date(2026, 11, 26)

  it('counts a birthday already passed this year', () => {
    expect(ageOf('1977-12-21', today)).toBe(49)
  })

  it('does not count a birthday still to come', () => {
    expect(ageOf('1998-12-27', today)).toBe(27)
  })

  it('counts a birthday today', () => {
    expect(ageOf('2000-12-26', today)).toBe(26)
  })
})
