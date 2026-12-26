import { domainLabel } from '@/lib/types.ts'

describe('domainLabel', () => {
  it('uses the domain label', () => {
    expect(domainLabel({ domain: 'medias', female: true })).toBe('Télé')
    expect(domainLabel({ domain: 'showbiz', female: false })).toBe('Artiste')
  })

  it('agrees "célèbre malgré lui" with the gender', () => {
    expect(domainLabel({ domain: 'malgrelui', female: false })).toBe('Célèbre malgré lui')
    expect(domainLabel({ domain: 'malgrelui', female: true })).toBe('Célèbre malgré elle')
  })

  it('names one billionaire in the singular', () => {
    expect(domainLabel({ domain: 'milliardaires', female: false })).toBe('Milliardaire ou pas loin')
  })
})
