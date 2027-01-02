import { shownParties, withParties } from '../../scripts/lib/parties.ts'

const v = (value: string) => ({ value })
const PS = 'Q170972'
const LR = 'Q20012759'
const UMP = 'Q173152'

function row(
  person: string,
  party: string,
  label: string,
  state: { left?: boolean; dissolved?: boolean } = {},
) {
  return {
    p: v(`http://www.wikidata.org/entity/${person}`),
    party: v(`http://www.wikidata.org/entity/${party}`),
    partyLabel: v(label),
    left: v(String(state.left ?? false)),
    dissolved: v(String(state.dissolved ?? false)),
  }
}

describe('shownParties', () => {
  it('keeps one or two open memberships, sorted, without duplicates, with known acronyms', () => {
    const parties = shownParties([
      row('Q1', 'Q23731823', 'Renaissance'),
      row('Q1', PS, 'Parti socialiste'),
      row('Q1', 'Q23731823', 'Renaissance'),
      row('Q2', 'Q108846587', 'Horizons'),
    ])
    expect(parties.get('Q1')).toEqual(['PS', 'Renaissance'])
    expect(parties.get('Q2')).toEqual(['Horizons'])
  })

  it('shows nothing beyond two open memberships', () => {
    const rows = [row('Q1', 'Q10', 'A'), row('Q1', 'Q11', 'B'), row('Q1', 'Q12', 'C')]
    expect(shownParties(rows).has('Q1')).toBe(false)
  })

  it('shows the only former party when none is open', () => {
    const parties = shownParties([
      row('Q1', PS, 'Parti socialiste', { left: true }),
      row('Q2', PS, 'Parti socialiste', { left: true }),
      row('Q2', 'Q743390', 'Les Verts', { dissolved: true }),
    ])
    expect(parties.get('Q1')).toEqual(['ex-PS'])
    expect(parties.has('Q2')).toBe(false)
  })

  it('counts a party both left and rejoined as open', () => {
    const parties = shownParties([
      row('Q1', PS, 'Parti socialiste', { left: true }),
      row('Q1', PS, 'Parti socialiste'),
    ])
    expect(parties.get('Q1')).toEqual(['PS'])
  })

  it('counts members of a renamed party as members of the new one', () => {
    const parties = shownParties([
      row('Q1', UMP, 'Union pour un mouvement populaire', { dissolved: true }),
      row('Q2', UMP, 'Union pour un mouvement populaire', { dissolved: true }),
      row('Q2', LR, 'Les Républicains'),
      row('Q3', UMP, 'Union pour un mouvement populaire', { left: true, dissolved: true }),
    ])
    expect(parties.get('Q1')).toEqual(['LR'])
    expect(parties.get('Q2')).toEqual(['LR'])
    expect(parties.get('Q3')).toEqual(['ex-LR'])
  })

  it('ignores an open membership of a renamed party next to another open one', () => {
    const parties = shownParties([
      row('Q1', UMP, 'Union pour un mouvement populaire', { dissolved: true }),
      row('Q1', 'Q12962', 'Debout la France'),
    ])
    expect(parties.get('Q1')).toEqual(['DLF'])
  })

  it('skips untranslated labels and replaces long dashes', () => {
    const parties = shownParties([
      row('Q1', 'Q10', 'Q10'),
      row('Q1', 'Q11', 'Écologistes \u2013 démocrates'),
    ])
    expect(parties.get('Q1')).toEqual(['Écologistes - démocrates'])
  })
})

describe('withParties', () => {
  it('appends the parties to the role', () => {
    expect(withParties('maire de Cannes', ['Libres', 'Nouvelle Énergie'])).toBe(
      'maire de Cannes (Libres, Nouvelle Énergie)',
    )
    expect(withParties('maire de Cannes', undefined)).toBe('maire de Cannes')
    expect(withParties('maire de Cannes', [])).toBe('maire de Cannes')
  })
})
