import { pickRemark, REMARKS } from '@/lib/remarks.ts'

describe('pickRemark', () => {
  it('picks one of the remarks', () => {
    expect(REMARKS).toContain(pickRemark(null))
  })

  it('never repeats the previous remark', () => {
    const previous = REMARKS[0]!
    for (const value of [0, 0.5, 0.999])
      expect(pickRemark(previous, () => value)).not.toBe(previous)
  })
})
