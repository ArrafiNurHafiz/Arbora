import { expect, it } from 'vitest'
import { campus, initial } from './model'
import { frameAt, profile } from './geometry'
import { evaluate } from './score'
import { searchWithAlternatives } from './alternatives'

const frames = initial.observations.map((o) => frameAt(initial.date, o.time, profile(initial.year)))

it('finds the highest scoring legal one-tree substitution under each goal, without changing the original plan', () => {
  for (const goal of ['day', 'break'] as const) {
    const s = { ...initial, goal }
    const result = searchWithAlternatives(s, frames)
    expect(result.tested).toBe(8568)
    for (const lost of result.ids) {
      const replacement = result.alternatives[lost]!
      const kept = result.ids.filter((id) => id !== lost)
      const options = campus.candidates
        .filter((c) => !result.ids.includes(c.id))
        .map((c) => evaluate(s, frames, [...kept, c.id]))
      const top = Math.max(...options.map((o) => o.score!))
      const tie = options
        .filter((o) => o.score === top)
        .map((o) => o.ids.at(-1)!)
        .sort()[0]
      expect(replacement.tested).toBe(13)
      expect(replacement.ids).toEqual([...kept, tie].sort())
      expect(replacement.added).toBe(tie)
      expect(evaluate(s, frames, replacement.ids).score).toBeCloseTo(top, 10)
    }
    expect(s.manual).toEqual(['K1', 'K2', 'K3', 'K4', 'K5'])
  }
})
it('does not replace a locked tree or include a blocked location', () => {
  const s = { ...initial, locked: ['K3'], banned: ['J1', 'G2'] }
  const result = searchWithAlternatives(s, frames)
  expect(result.alternatives.K3).toBeUndefined()
  for (const id of result.ids.filter((id) => id !== 'K3')) {
    const alt = result.alternatives[id]!
    expect(alt.tested).toBe(11)
    expect(alt.ids).toContain('K3')
    expect(alt.ids).not.toContain('J1')
    expect(alt.ids).not.toContain('G2')
  }
})
it('offers no substitute when all remaining sites are excluded, or the base search fails', () => {
  const s = {
    ...initial,
    banned: campus.candidates.map((c) => c.id).filter((id) => !initial.manual.includes(id)),
  }
  expect(searchWithAlternatives(s, frames)).toMatchObject({ tested: 1, alternatives: {} })
  expect(searchWithAlternatives({ ...s, locked: ['K1', 'K2'], budget: 1 }, frames)).toMatchObject({
    tested: 0,
    error: 'constraints',
    alternatives: {},
  })
})
it('can replace the only seedling without requiring a kept tree', () => {
  const s = { ...initial, budget: 1, manual: ['J1'] }
  const r = searchWithAlternatives(s, frames)
  expect(r.alternatives[r.ids[0]]?.tested).toBe(17)
  expect(r.alternatives[r.ids[0]]?.added).not.toBe(r.ids[0])
})
