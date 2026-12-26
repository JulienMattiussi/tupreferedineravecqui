/** Addressed to the player, never about the guest: the humour comes from the pair itself */
export const REMARKS = [
  'Bon courage !',
  'Bonne chance !',
  'Bon appétit !',
  'Profite bien !',
  'Force à toi !',
  'Tiens-toi bien !',
  'Mets ta plus belle chemise.',
  'Évite les sujets qui fâchent.',
  'On veut un compte rendu.',
  'Garde ton téléphone dans la poche.',
  'Prévois un sujet de conversation.',
  'Souris, tu es peut-être filmé.',
]

/** A random remark, never the same twice in a row */
export function pickRemark(previous: string | null, random: () => number = Math.random): string {
  const choices = REMARKS.filter((remark) => remark !== previous)
  return choices[Math.floor(random() * choices.length)] ?? REMARKS[0]!
}
